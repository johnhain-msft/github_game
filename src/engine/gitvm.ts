/**
 * GitVM — a simulated git repository honest enough to teach with.
 * Mirrors real git syntax and output for: init, status, add, restore, commit, log,
 * diff, branch, switch/checkout (-b), merge (ff + 3-way + conflicts), remote, push, pull.
 * Anything simplified prints a dim "(sim)" note naming the real-world behavior.
 * The working tree IS the shell's fake filesystem (shared object).
 */

import { hashHex } from "./rng";
import { L, type OutLine, type ShellEnv, err, out } from "./shell";
import { nearest } from "./fuzzy";
import {
  cmdBisect,
  cmdClone,
  cmdConfig,
  cmdScrub,
  cmdTag,
  logStat,
  pushTags,
  rebaseAbort,
  rebaseContinue,
  rebaseInteractive,
  type BisectState,
  type CloneSource,
  type RebaseTodo,
} from "./gitvm-ext";

export interface Commit {
  id: string;
  parents: string[];
  msg: string;
  tree: Record<string, string>;
}

export class GitVM {
  initialized = false;
  commits: Record<string, Commit> = {};
  branches: Record<string, string> = {};
  /** current branch name; null means detached (not used by lessons) */
  headBranch: string | null = null;
  /** staged entries: path -> content at add time */
  index: Record<string, string> = {};
  remote: {
    url: string;
    branches: Record<string, string>;
    tags?: Record<string, string>;
  } | null = null;
  upstream: Record<string, boolean> = {};
  conflict: { path: string; from: string } | null = null;
  // Foundry-curriculum state (behavior lives in gitvm-ext.ts)
  tags: Record<string, { target: string; msg?: string }> = {};
  config: Record<string, string> = {};
  bisect: BisectState | null = null;
  rebaseTodo: RebaseTodo | null = null;
  cloneSource: CloneSource | null = null;
  private seq = 0;

  // ---------- helpers ----------

  headCommit(): Commit | null {
    if (!this.headBranch) return null;
    const id = this.branches[this.headBranch];
    return id ? this.commits[id] : null;
  }

  headTree(): Record<string, string> {
    return this.headCommit()?.tree ?? {};
  }

  private trackedPaths(): Set<string> {
    return new Set([
      ...Object.keys(this.headTree()),
      ...Object.keys(this.index),
    ]);
  }

  /** staged = index entries that differ from HEAD tree */
  stagedPaths(): string[] {
    const t = this.headTree();
    return Object.keys(this.index).filter((p) => this.index[p] !== t[p]);
  }

  /** unstaged = tracked paths whose fs content differs from index (or tree if unstaged) */
  unstagedPaths(fs: Record<string, string>): string[] {
    const t = this.headTree();
    const res: string[] = [];
    for (const p of this.trackedPaths()) {
      const base = this.index[p] ?? t[p];
      if (fs[p] !== undefined && fs[p] !== base) res.push(p);
      if (fs[p] === undefined) res.push(p); // deleted in working tree
    }
    return res;
  }

  untrackedPaths(fs: Record<string, string>): string[] {
    const tracked = this.trackedPaths();
    return Object.keys(fs).filter((p) => !tracked.has(p));
  }

  isAncestor(maybeAncestor: string, descendant: string): boolean {
    const stack = [descendant];
    const seen = new Set<string>();
    while (stack.length) {
      const id = stack.pop()!;
      if (id === maybeAncestor) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push(...(this.commits[id]?.parents ?? []));
    }
    return false;
  }

  private ancestors(id: string): Set<string> {
    const res = new Set<string>();
    const stack = [id];
    while (stack.length) {
      const c = stack.pop()!;
      if (res.has(c)) continue;
      res.add(c);
      stack.push(...(this.commits[c]?.parents ?? []));
    }
    return res;
  }

  private mergeBase(a: string, b: string): string | null {
    const an = this.ancestors(a);
    const stack = [b];
    const seen = new Set<string>();
    while (stack.length) {
      const id = stack.shift()!;
      if (an.has(id)) return id;
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push(...(this.commits[id]?.parents ?? []));
    }
    return null;
  }

  /** internal, shared with gitvm-ext */
  newCommit(
    msg: string,
    parents: string[],
    tree: Record<string, string>,
  ): Commit {
    const id = hashHex(`${msg}|${parents.join(",")}|${this.seq++}`);
    const c: Commit = { id, parents, msg, tree: { ...tree } };
    this.commits[id] = c;
    return c;
  }

  /** replace tracked files in the working tree with a commit's tree, keep untracked.
   *  prevTree is the tree we are LEAVING — its files must be removed too, or a
   *  file tracked only on the old branch would survive as an untracked stray. */
  /** internal, shared with gitvm-ext */
  checkoutTree(
    fs: Record<string, string>,
    tree: Record<string, string>,
    prevTree: Record<string, string> = this.headTree(),
  ): void {
    const drop = new Set([
      ...Object.keys(prevTree),
      ...Object.keys(this.index),
      ...Object.keys(tree),
    ]);
    for (const p of drop) delete fs[p];
    for (const [p, c] of Object.entries(tree)) fs[p] = c;
  }

  // ---------- command surface ----------

  run(args: string[], env: ShellEnv): OutLine[] {
    const sub = args[0];
    if (!sub) return [err("usage: git <command> — try 'git status'")];
    if (
      !this.initialized &&
      sub !== "init" &&
      sub !== "clone" &&
      sub !== "config"
    )
      return [
        err(
          "fatal: not a git repository (or any of the parent directories): .git",
        ),
      ];
    // an open rebase todo blocks everything except finishing it
    if (this.rebaseTodo && sub !== "rebase")
      return [
        err(
          "fatal: an interactive rebase is in progress — git rebase --continue (or --abort) first",
        ),
      ];
    switch (sub) {
      case "init":
        return this.cmdInit(env);
      case "status":
        return this.cmdStatus(env);
      case "add":
        return this.cmdAdd(args.slice(1), env);
      case "restore":
        return this.cmdRestore(args.slice(1), env);
      case "commit":
        return this.cmdCommit(args.slice(1));
      case "log":
        return this.cmdLog(args.slice(1));
      case "diff":
        return this.cmdDiff(env);
      case "branch":
        return this.cmdBranch(args.slice(1));
      case "switch":
        return this.cmdSwitch(args.slice(1), env);
      case "checkout":
        return this.cmdCheckout(args.slice(1), env);
      case "merge":
        return this.cmdMerge(args.slice(1), env);
      case "cherry-pick":
        return this.cmdCherryPick(args.slice(1), env);
      case "rebase":
        return this.cmdRebase(args.slice(1), env);
      case "remote":
        return this.cmdRemote(args.slice(1));
      case "push":
        return this.cmdPush(args.slice(1));
      case "pull":
        return this.cmdPull(env);
      case "clone":
        return cmdClone(this, args.slice(1), env);
      case "config":
        return cmdConfig(this, args.slice(1));
      case "tag":
        return cmdTag(this, args.slice(1));
      case "bisect":
        return cmdBisect(this, args.slice(1));
      case "scrub":
        return cmdScrub(this, args.slice(1), env);
      default: {
        const subs = [
          "init",
          "status",
          "add",
          "restore",
          "commit",
          "log",
          "diff",
          "branch",
          "switch",
          "checkout",
          "merge",
          "cherry-pick",
          "rebase",
          "remote",
          "push",
          "pull",
          "clone",
          "config",
          "tag",
          "bisect",
          "scrub",
        ];
        const guess = nearest(sub, subs);
        if (guess)
          return [L("hint", `git: '${sub}' — did you mean 'git ${guess}'?`)];
        return [
          err(
            `git: '${sub}' is not supported in this simulation — the lesson needs only what's taught here`,
          ),
        ];
      }
    }
  }

  private cmdInit(env: ShellEnv): OutLine[] {
    if (this.initialized)
      return [out(`Reinitialized existing Git repository in ${env.cwd}/.git/`)];
    this.initialized = true;
    this.headBranch = "main";
    return [out(`Initialized empty Git repository in ${env.cwd}/.git/`)];
  }

  private cmdStatus(env: ShellEnv): OutLine[] {
    const lines: OutLine[] = [out(`On branch ${this.headBranch ?? "main"}`)];
    if (!this.headCommit()) lines.push(out("No commits yet"), out(""));
    if (this.conflict) {
      lines.push(
        out("You have unmerged paths."),
        out('  (fix conflicts and run "git add <file>", then "git commit")'),
        out(""),
        out("Unmerged paths:"),
        out(`\tboth modified:   ${this.conflict.path}`),
        out(""),
      );
    }
    const staged = this.stagedPaths();
    const unstaged = this.unstagedPaths(env.fs).filter(
      (p) => p !== this.conflict?.path,
    );
    const untracked = this.untrackedPaths(env.fs);
    if (staged.length) {
      lines.push(
        out("Changes to be committed:"),
        out('  (use "git restore --staged <file>..." to unstage)'),
      );
      for (const p of staged)
        lines.push(
          L(
            "ok",
            `\t${this.headTree()[p] === undefined ? "new file" : "modified"}:   ${p}`,
          ),
        );
      lines.push(out(""));
    }
    if (unstaged.length) {
      lines.push(
        out("Changes not staged for commit:"),
        out('  (use "git add <file>..." to update what will be committed)'),
      );
      for (const p of unstaged) lines.push(err(`\tmodified:   ${p}`));
      lines.push(out(""));
    }
    if (untracked.length) {
      lines.push(
        out("Untracked files:"),
        out('  (use "git add <file>..." to include in what will be committed)'),
      );
      for (const p of untracked) lines.push(err(`\t${p}`));
      lines.push(out(""));
    }
    if (
      !staged.length &&
      !unstaged.length &&
      !untracked.length &&
      !this.conflict
    )
      lines.push(
        out(
          this.headCommit()
            ? "nothing to commit, working tree clean"
            : 'nothing to commit (create or copy files and use "git add" to track)',
        ),
      );
    return lines;
  }

  private cmdAdd(args: string[], env: ShellEnv): OutLine[] {
    if (!args.length)
      return [
        err(
          "Nothing specified, nothing added. — try 'git add <file>' or 'git add .'",
        ),
      ];
    const paths =
      args[0] === "." || args[0] === "-A"
        ? [...new Set([...Object.keys(env.fs), ...this.unstagedPaths(env.fs)])]
        : args;
    for (const p of paths) {
      if (env.fs[p] === undefined)
        return [err(`fatal: pathspec '${p}' did not match any files`)];
      if (this.conflict?.path === p && /<{7}/.test(env.fs[p]))
        return [
          err(
            `error: '${p}' still has conflict markers — edit the file to resolve them first`,
          ),
        ];
      this.index[p] = env.fs[p];
      if (this.conflict?.path === p) this.conflict = null;
    }
    return [];
  }

  private cmdRestore(args: string[], env: ShellEnv): OutLine[] {
    if (args[0] === "--staged") {
      const p = args[1];
      if (!p) return [err("usage: git restore --staged <file>")];
      delete this.index[p];
      return [];
    }
    const p = args[0];
    if (!p) return [err("usage: git restore <file>")];
    const base = this.index[p] ?? this.headTree()[p];
    if (base === undefined)
      return [
        err(`error: pathspec '${p}' did not match any file(s) known to git`),
      ];
    env.fs[p] = base;
    return [];
  }

  private cmdCommit(args: string[]): OutLine[] {
    const mi = args.indexOf("-m");
    if (mi === -1 || !args[mi + 1])
      return [
        err('error: no commit message — use: git commit -m "your message"'),
      ];
    const msg = args[mi + 1];
    if (this.conflict)
      return [
        err(
          `error: Committing is not possible because you have unmerged files (${this.conflict.path}).`,
        ),
      ];
    const pendingMerge = this.pendingMergeFrom;
    const staged = this.stagedPaths();
    if (!staged.length && !pendingMerge)
      return [
        err('nothing to commit — stage changes first with "git add <file>"'),
      ];
    const head = this.headCommit();
    const tree = { ...this.headTree(), ...this.index };
    const parents = head ? [head.id] : [];
    if (pendingMerge) parents.push(pendingMerge);
    const c = this.newCommit(msg, parents, tree);
    this.branches[this.headBranch!] = c.id;
    this.index = {};
    this.pendingMergeFrom = null;
    const root = parents.length === 0 ? " (root-commit)" : "";
    return [
      L("ok", `[${this.headBranch}${root} ${c.id}] ${msg}`),
      out(` ${staged.length || 1} file(s) changed`),
    ];
  }

  /** set while a conflicted merge awaits its concluding commit */
  pendingMergeFrom: string | null = null;

  private cmdLog(args: string[]): OutLine[] {
    if (args.includes("--stat")) return logStat(this);
    const branchArg = args.find((a) => !a.startsWith("-") && this.branches[a]);
    const head = branchArg
      ? this.commits[this.branches[branchArg]]
      : this.headCommit();
    if (!head)
      return [
        err("fatal: your current branch 'main' does not have any commits yet"),
      ];
    const oneline = args.includes("--oneline");
    const lines: OutLine[] = [];
    let cur: Commit | undefined = head;
    const deco = (id: string) => {
      const names = Object.entries(this.branches)
        .filter(([, cid]) => cid === id)
        .map(([n]) => (n === this.headBranch ? `HEAD -> ${n}` : n));
      return names.length ? ` (${names.join(", ")})` : "";
    };
    while (cur) {
      if (oneline) lines.push(out(`${cur.id}${deco(cur.id)} ${cur.msg}`));
      else
        lines.push(
          L("ok", `commit ${cur.id}${deco(cur.id)}`),
          out(`    ${cur.msg}`),
          out(""),
        );
      cur = cur.parents.length ? this.commits[cur.parents[0]] : undefined;
    }
    return lines;
  }

  private cmdDiff(env: ShellEnv): OutLine[] {
    const changed = this.unstagedPaths(env.fs);
    if (!changed.length) return [out("(no unstaged changes)")];
    const lines: OutLine[] = [];
    for (const p of changed) {
      const before = (this.index[p] ?? this.headTree()[p] ?? "").split("\n");
      const after = (env.fs[p] ?? "").split("\n");
      lines.push(out(`diff --git a/${p} b/${p}`));
      for (const l of before) if (!after.includes(l)) lines.push(err(`- ${l}`));
      for (const l of after)
        if (!before.includes(l)) lines.push(L("ok", `+ ${l}`));
    }
    return lines;
  }

  private cmdBranch(args: string[]): OutLine[] {
    if (!args.length) {
      const names = Object.keys(this.branches);
      if (!names.length)
        return [out("(no branches yet — make your first commit)")];
      return names
        .sort()
        .map((n) => out(n === this.headBranch ? `* ${n}` : `  ${n}`));
    }
    if (args[0] === "-d" || args[0] === "-D") {
      const n = args[1];
      if (!n || !this.branches[n])
        return [err(`error: branch '${n ?? "?"}' not found.`)];
      if (n === this.headBranch)
        return [err(`error: cannot delete branch '${n}' — you are on it`)];
      delete this.branches[n];
      return [out(`Deleted branch ${n}.`)];
    }
    const name = args[0];
    const head = this.headCommit();
    if (!head)
      return [
        err("fatal: not a valid object name: 'main' — make a commit first"),
      ];
    if (this.branches[name])
      return [err(`fatal: a branch named '${name}' already exists`)];
    this.branches[name] = head.id;
    return [];
  }

  private switchTo(name: string, create: boolean, env: ShellEnv): OutLine[] {
    if (create) {
      const mk = this.cmdBranch([name]);
      if (mk.some((l) => l.kind === "err")) return mk;
    }
    if (!this.branches[name])
      return [
        err(
          `fatal: invalid reference: ${name} — create it with -c (switch) or -b (checkout)`,
        ),
      ];
    if (name === this.headBranch) return [out(`Already on '${name}'`)];
    if (this.conflict)
      return [err("error: you need to resolve your current merge first")];
    if (this.unstagedPaths(env.fs).length || this.stagedPaths().length)
      return [
        err("error: Your local changes would be overwritten by checkout."),
        L(
          "sim",
          "(sim) commit your changes first — this simulation has no stash",
        ),
      ];
    const departing = this.headTree();
    this.headBranch = name;
    this.checkoutTree(env.fs, this.headTree(), departing);
    return [
      L("ok", `Switched to ${create ? "a new branch" : "branch"} '${name}'`),
    ];
  }

  private cmdSwitch(args: string[], env: ShellEnv): OutLine[] {
    if (args[0] === "-c") return this.switchTo(args[1], true, env);
    if (!args[0])
      return [err("usage: git switch <branch> | git switch -c <new-branch>")];
    return this.switchTo(args[0], false, env);
  }

  private cmdCheckout(args: string[], env: ShellEnv): OutLine[] {
    if (args[0] === "-b") return this.switchTo(args[1], true, env);
    if (args[0] === "--ours" || args[0] === "--theirs") {
      const p = args[args.length - 1];
      if (!this.conflict || this.conflict.path !== p)
        return [err(`error: path '${p}' is not conflicted`)];
      const from = this.commits[this.conflict.from].tree[p] ?? "";
      const ours = this.headTree()[p] ?? "";
      env.fs[p] = args[0] === "--ours" ? ours : from;
      return [
        L(
          "sim",
          `(sim) took the ${args[0] === "--ours" ? "current-branch" : "incoming"} version — run 'git add ${p}' to mark resolved`,
        ),
      ];
    }
    if (!args[0])
      return [
        err("usage: git checkout <branch> | git checkout -b <new-branch>"),
      ];
    return this.switchTo(args[0], false, env);
  }

  private cmdMerge(args: string[], env: ShellEnv): OutLine[] {
    if (args[0] === "--abort") {
      if (!this.conflict && !this.pendingMergeFrom)
        return [err("fatal: There is no merge to abort")];
      this.conflict = null;
      this.pendingMergeFrom = null;
      this.index = {};
      this.checkoutTree(env.fs, this.headTree());
      return [out("Merge aborted — back to where you were.")];
    }
    const name = args[0];
    if (!name || !this.branches[name])
      return [err(`merge: ${name ?? "?"} - not something we can merge`)];
    if (this.conflict)
      return [err("error: resolve your current conflict first")];
    const ours = this.headCommit()!;
    const theirsId = this.branches[name];
    const theirs = this.commits[theirsId];
    if (this.isAncestor(theirsId, ours.id)) return [out("Already up to date.")];
    if (this.isAncestor(ours.id, theirsId)) {
      this.branches[this.headBranch!] = theirsId;
      this.checkoutTree(env.fs, theirs.tree, ours.tree);
      return [out(`Updating ${ours.id}..${theirsId}`), L("ok", "Fast-forward")];
    }
    // three-way
    const baseId = this.mergeBase(ours.id, theirsId);
    const base = baseId ? this.commits[baseId].tree : {};
    const tree: Record<string, string> = { ...ours.tree };
    const lines: OutLine[] = [];
    for (const p of new Set([
      ...Object.keys(ours.tree),
      ...Object.keys(theirs.tree),
    ])) {
      const o = ours.tree[p];
      const t = theirs.tree[p];
      const b = base[p];
      if (o === t || t === undefined || t === b) continue;
      if (o === undefined || o === b) {
        tree[p] = t;
        continue;
      }
      // both changed differently -> conflict
      env.fs[p] = `<<<<<<< HEAD\n${o}\n=======\n${t}\n>>>>>>> ${name}`;
      this.conflict = { path: p, from: theirsId };
      this.pendingMergeFrom = theirsId;
      return [
        out(`Auto-merging ${p}`),
        err(`CONFLICT (content): Merge conflict in ${p}`),
        err(
          "Automatic merge failed; fix conflicts and then commit the result.",
        ),
      ];
    }
    const c = this.newCommit(
      `Merge branch '${name}'`,
      [ours.id, theirsId],
      tree,
    );
    this.branches[this.headBranch!] = c.id;
    this.checkoutTree(env.fs, tree, ours.tree);
    lines.push(
      out(`Merge made by the 'ort' strategy.`),
      L("ok", `[${this.headBranch} ${c.id}] Merge branch '${name}'`),
    );
    return lines;
  }

  /** files a commit changed relative to its first parent (shared with gitvm-ext) */
  diffOf(c: Commit): Record<string, string> {
    const parent = c.parents.length ? this.commits[c.parents[0]].tree : {};
    const out: Record<string, string> = {};
    for (const [path, content] of Object.entries(c.tree))
      if (parent[path] !== content) out[path] = content;
    return out;
  }

  /** resolve a revision: a branch name (its tip) or a commit-id prefix */
  findCommit(rev: string): Commit | null {
    if (this.branches[rev]) return this.commits[this.branches[rev]];
    if (this.tags[rev]) return this.commits[this.tags[rev].target] ?? null;
    const hits = Object.values(this.commits).filter((c) =>
      c.id.startsWith(rev),
    );
    return hits.length === 1 ? hits[0] : null;
  }

  private cmdCherryPick(args: string[], env: ShellEnv): OutLine[] {
    const ref = args[0];
    if (!ref)
      return [
        err("usage: git cherry-pick <commit-id>  (ids from git log --oneline)"),
      ];
    const pick = this.findCommit(ref);
    if (!pick) return [err(`fatal: bad revision '${ref}'`)];
    const head = this.headCommit();
    if (!head)
      return [
        err("fatal: cherry-pick needs a commit to build on — make one first"),
      ];
    if (this.isAncestor(pick.id, head.id))
      return [err(`error: commit ${pick.id} is already part of this history`)];
    const diff = this.diffOf(pick);
    if (Object.keys(diff).every((path) => head.tree[path] === diff[path]))
      return [
        err(
          "The previous cherry-pick is now empty - these changes are already here.",
        ),
      ];
    for (const path of Object.keys(diff))
      if (
        head.tree[path] !== undefined &&
        head.tree[path] !==
          (this.commits[pick.parents[0]]?.tree[path] ?? undefined) &&
        head.tree[path] !== diff[path]
      )
        return [
          err(`error: could not apply ${pick.id}… ${pick.msg}`),
          L(
            "sim",
            "(sim) this cherry-pick would conflict — in real git you'd resolve markers like a merge; pick a commit that doesn't collide",
          ),
        ];
    const c = this.newCommit(pick.msg, [head.id], { ...head.tree, ...diff });
    this.branches[this.headBranch!] = c.id;
    this.checkoutTree(env.fs, c.tree, head.tree);
    return [
      L("ok", `[${this.headBranch} ${c.id}] ${pick.msg}`),
      out(
        ` 1 commit copied onto ${this.headBranch} (original ${pick.id} is untouched)`,
      ),
    ];
  }

  private cmdRebase(args: string[], env: ShellEnv): OutLine[] {
    if (args[0] === "-i") return rebaseInteractive(this, args.slice(1));
    if (args[0] === "--continue") return rebaseContinue(this, env);
    if (args[0] === "--abort") return rebaseAbort(this);
    if (this.rebaseTodo)
      return [
        err(
          "fatal: an interactive rebase is in progress — git rebase --continue (or --abort)",
        ),
      ];
    const ontoName = args[0];
    if (!ontoName || !this.branches[ontoName])
      return [err(`fatal: invalid upstream '${ontoName ?? ""}'`)];
    if (this.conflict)
      return [err("error: resolve your current conflict first")];
    const branch = this.headBranch!;
    if (ontoName === branch)
      return [err(`fatal: cannot rebase '${branch}' onto itself`)];
    const headId = this.branches[branch];
    const ontoId = this.branches[ontoName];
    if (this.isAncestor(headId, ontoId)) {
      // nothing unique here: fast-forward
      this.branches[branch] = ontoId;
      this.checkoutTree(env.fs, this.commits[ontoId].tree);
      return [out(`Fast-forwarded ${branch} to ${ontoName}.`)];
    }
    if (this.isAncestor(ontoId, headId))
      return [out("Current branch is already up to date.")];
    // commits unique to this branch since the merge base, oldest first
    const unique: Commit[] = [];
    let cur: Commit | undefined = this.commits[headId];
    while (cur && !this.isAncestor(cur.id, ontoId)) {
      unique.unshift(cur);
      cur = cur.parents.length ? this.commits[cur.parents[0]] : undefined;
    }
    let tipId = ontoId;
    const lines: OutLine[] = [
      out(`First, rewinding head to replay your work on top of ${ontoName}...`),
    ];
    for (const c of unique) {
      const diff = this.diffOf(c);
      const baseTree = this.commits[tipId].tree;
      for (const path of Object.keys(diff))
        if (
          baseTree[path] !== undefined &&
          this.commits[c.parents[0]]?.tree[path] !== baseTree[path] &&
          baseTree[path] !== diff[path]
        )
          return [
            err(`error: could not apply ${c.id}… ${c.msg}`),
            L(
              "sim",
              "(sim) this rebase would conflict — real git pauses for you to resolve each commit; this simulation rebases non-colliding work",
            ),
          ];
      const replayed = this.newCommit(c.msg, [tipId], { ...baseTree, ...diff });
      lines.push(out(`Applying: ${c.msg}`));
      tipId = replayed.id;
    }
    const oldTree = this.commits[headId].tree;
    this.branches[branch] = tipId;
    this.checkoutTree(env.fs, this.commits[tipId].tree, oldTree);
    lines.push(
      L("ok", `Successfully rebased and updated refs/heads/${branch}.`),
    );
    lines.push(
      L(
        "sim",
        "(sim) note: the old commits still exist — rebase copies, it doesn't move. Never rebase commits others already pulled.",
      ),
    );
    return lines;
  }

  private cmdRemote(args: string[]): OutLine[] {
    if (args[0] === "add") {
      const [, name, url] = args;
      if (name !== "origin" || !url)
        return [err("usage: git remote add origin <url>")];
      if (this.remote) return [err("error: remote origin already exists.")];
      this.remote = { url, branches: {} };
      return [];
    }
    if (args[0] === "-v" || !args.length) {
      if (!this.remote) return [out("(no remotes configured)")];
      return [
        out(`origin\t${this.remote.url} (fetch)`),
        out(`origin\t${this.remote.url} (push)`),
      ];
    }
    return [err("git remote: only 'add' and '-v' are needed here")];
  }

  private cmdPush(args: string[]): OutLine[] {
    if (args.includes("--tags")) return pushTags(this);
    if (!this.remote)
      return [
        err(
          "fatal: No configured push destination. — add one with 'git remote add origin <url>'",
        ),
      ];
    const setUpstream = args.includes("-u");
    const branch = this.headBranch!;
    const local = this.branches[branch];
    if (!local) return [err("error: nothing to push — make a commit first")];
    if (!setUpstream && !this.upstream[branch])
      return [
        err(`fatal: The current branch ${branch} has no upstream branch.`),
        out(`    git push -u origin ${branch}`),
      ];
    const remoteTip = this.remote.branches[branch];
    if (remoteTip && !this.isAncestor(remoteTip, local))
      return [
        err(" ! [rejected]        main -> main (non-fast-forward)"),
        err(
          "hint: Updates were rejected because the remote contains work you do not have locally.",
        ),
        out(
          "hint: Integrate the remote changes (e.g. 'git pull') before pushing again.",
        ),
      ];
    const isNew = !remoteTip;
    this.remote.branches[branch] = local;
    if (setUpstream) this.upstream[branch] = true;
    const lines = [out(`To ${this.remote.url}`)];
    lines.push(
      L(
        "ok",
        isNew
          ? ` * [new branch]      ${branch} -> ${branch}`
          : `   ${remoteTip}..${local}  ${branch} -> ${branch}`,
      ),
    );
    if (setUpstream)
      lines.push(out(`branch '${branch}' set up to track 'origin/${branch}'.`));
    return lines;
  }

  private cmdPull(env: ShellEnv): OutLine[] {
    if (!this.remote)
      return [
        err(
          "fatal: no remote configured — 'git remote add origin <url>' first",
        ),
      ];
    const branch = this.headBranch!;
    const remoteTip = this.remote.branches[branch];
    if (!remoteTip) return [err(`fatal: couldn't find remote ref ${branch}`)];
    const local = this.branches[branch];
    if (!local || this.isAncestor(local, remoteTip)) {
      if (local === remoteTip) return [out("Already up to date.")];
      const old = local ? this.commits[local].tree : {};
      this.branches[branch] = remoteTip;
      this.checkoutTree(env.fs, this.commits[remoteTip].tree, old);
      return [
        out(`Updating ${local ?? "(none)"}..${remoteTip}`),
        L("ok", "Fast-forward"),
      ];
    }
    if (this.isAncestor(remoteTip, local)) return [out("Already up to date.")];
    // diverged: reuse merge machinery by making a temp branch name
    this.branches["origin/" + branch] = remoteTip;
    const res = this.cmdMerge(["origin/" + branch], env);
    delete this.branches["origin/" + branch];
    return res;
  }

  /** Lesson-setup helper: a teammate pushes a commit to the remote. */
  teammatePush(
    branch: string,
    msg: string,
    files: Record<string, string>,
  ): void {
    if (!this.remote)
      this.remote = { url: "github.local:dev/project.git", branches: {} };
    const tipId = this.remote.branches[branch];
    const baseTree = tipId ? this.commits[tipId].tree : this.headTree();
    const c = this.newCommit(
      msg,
      tipId ? [tipId] : this.branches[branch] ? [this.branches[branch]] : [],
      {
        ...baseTree,
        ...files,
      },
    );
    this.remote.branches[branch] = c.id;
  }
}
