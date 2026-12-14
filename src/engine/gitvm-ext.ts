/**
 * GitVM extensions — the Foundry curriculum's git surface: clone + identity
 * config, tags, bisect (binary search as a duel), interactive rebase in a
 * "todo mode" (reword/squash), log --stat, and history scrubbing. Pure
 * delegate functions; GitVM owns the state and dispatches here.
 */

import type { Commit, GitVM } from "./gitvm";
import { L, type OutLine, type ShellEnv, err, out, stripQuotes } from "./shell";

export interface BisectState {
  good: string | null;
  bad: string | null;
  /** commit under test (checked out "(sim)" — the working tree is untouched) */
  current: string | null;
  /** marks made after the ends were set — the step budget IS the lesson */
  steps: number;
  found: string | null;
}

export interface RebaseTodo {
  /** commit the picks replay onto (null = history root) */
  base: string | null;
  branch: string;
  picks: { id: string; action: "pick" | "reword" | "squash"; msg: string }[];
}

export interface CloneSource {
  url: string;
  history: { msg: string; files: Record<string, string> }[];
}

/** Lesson-setup helper: the remote repository `git clone` will find. */
export function installCloneSource(
  git: GitVM,
  url: string,
  history: CloneSource["history"],
): void {
  git.cloneSource = { url, history };
}

// ---------- clone + config ----------

export function cmdClone(git: GitVM, args: string[], env: ShellEnv): OutLine[] {
  const url = args[0];
  if (!url) return [err("usage: git clone <url>")];
  if (git.initialized)
    return [
      err(
        "fatal: destination path already exists — you're already in a repository",
      ),
    ];
  const src = git.cloneSource;
  if (!src || src.url !== url)
    return [
      err(`fatal: repository '${url}' not found`),
      L(
        "hint",
        src
          ? `the work order names the repo: ${src.url}`
          : "no remote to clone in this encounter",
      ),
    ];
  git.initialized = true;
  git.headBranch = "main";
  let tip: string | null = null;
  let tree: Record<string, string> = {};
  for (const h of src.history) {
    tree = { ...tree, ...h.files };
    const c = git.newCommit(h.msg, tip ? [tip] : [], tree);
    tip = c.id;
  }
  if (tip) git.branches.main = tip;
  git.remote = { url, branches: { main: tip ?? "" }, tags: {} };
  git.upstream.main = true;
  for (const [p, c] of Object.entries(tree)) env.fs[p] = c;
  return [
    out(`Cloning into 'project'...`),
    out(`remote: Enumerating objects: ${src.history.length * 3}, done.`),
    L(
      "ok",
      `Receiving objects: 100% — ${src.history.length} commit(s), branch 'main' tracking 'origin/main'.`,
    ),
  ];
}

export function cmdConfig(git: GitVM, args: string[]): OutLine[] {
  if (args[0] === "--list" || args[0] === "-l") {
    const entries = Object.entries(git.config);
    if (!entries.length) return [out("(no configuration set)")];
    return entries.map(([k, v]) => out(`${k}=${v}`));
  }
  const key = args[0];
  const value = args.slice(1).map(stripQuotes).join(" ");
  if (!key || !value)
    return [
      err(
        'usage: git config user.name "Your Name" | git config user.email "you@host" | git config --list',
      ),
    ];
  if (!/^[a-z]+\.[a-zA-Z.]+$/.test(key))
    return [err(`error: key does not contain a section: ${key}`)];
  git.config[key] = value;
  return [];
}

// ---------- tags ----------

export function cmdTag(git: GitVM, args: string[]): OutLine[] {
  if (!args.length) {
    const names = Object.keys(git.tags).sort();
    return names.length ? names.map((n) => out(n)) : [out("(no tags yet)")];
  }
  if (args[0] === "-d") {
    const n = args[1];
    if (!n || !git.tags[n]) return [err(`error: tag '${n ?? "?"}' not found.`)];
    delete git.tags[n];
    return [out(`Deleted tag '${n}'`)];
  }
  const annotated = args[0] === "-a";
  const name = annotated ? args[1] : args[0];
  if (!name)
    return [err('usage: git tag <name> | git tag -a <name> -m "message"')];
  const head = git.headCommit();
  if (!head)
    return [err("fatal: failed to resolve 'HEAD' — make a commit first")];
  if (git.tags[name]) return [err(`fatal: tag '${name}' already exists`)];
  if (annotated) {
    const mi = args.indexOf("-m");
    const msg = mi !== -1 ? args[mi + 1] : undefined;
    if (!msg)
      return [
        err(
          'an annotated tag needs its message: git tag -a <name> -m "why this point matters"',
        ),
      ];
    git.tags[name] = { target: head.id, msg };
    return [
      L("ok", `tag '${name}' → ${head.id} (annotated: "${msg}")`),
      L(
        "sim",
        "(sim) annotated tags store author, date and message — releases want annotated",
      ),
    ];
  }
  git.tags[name] = { target: head.id };
  return [L("ok", `tag '${name}' → ${head.id} (lightweight: just a pointer)`)];
}

/** `git push --tags` — called from GitVM.cmdPush when the flag is present */
export function pushTags(git: GitVM): OutLine[] {
  if (!git.remote)
    return [
      err(
        "fatal: No configured push destination. — add one with 'git remote add origin <url>'",
      ),
    ];
  const names = Object.keys(git.tags);
  if (!names.length) return [out("Everything up-to-date (no tags to push)")];
  git.remote.tags ??= {};
  const fresh = names.filter((n) => !git.remote!.tags![n]);
  for (const n of names) git.remote.tags[n] = git.tags[n].target;
  return [
    out(`To ${git.remote.url}`),
    ...fresh.map((n) => L("ok", ` * [new tag]         ${n} -> ${n}`)),
    ...(fresh.length ? [] : [out("Everything up-to-date")]),
  ];
}

// ---------- bisect ----------

/** first-parent chain from a branch tip, oldest → newest */
function linearHistory(git: GitVM): Commit[] {
  const chain: Commit[] = [];
  let cur: Commit | null | undefined = git.headCommit();
  while (cur) {
    chain.unshift(cur);
    cur = cur.parents.length ? git.commits[cur.parents[0]] : undefined;
  }
  return chain;
}

function resolveRev(git: GitVM, rev: string | undefined): Commit | null {
  if (!rev || rev === "HEAD") return git.headCommit();
  if (git.tags[rev]) return git.commits[git.tags[rev].target] ?? null;
  return git.findCommit(rev);
}

/** candidates strictly between good and bad on the first-parent chain */
function between(git: GitVM, good: string, bad: string): Commit[] {
  const chain = linearHistory(git);
  const gi = chain.findIndex((c) => c.id === good);
  const bi = chain.findIndex((c) => c.id === bad);
  if (gi === -1 || bi === -1 || gi >= bi) return [];
  return chain.slice(gi + 1, bi);
}

function narrow(git: GitVM): OutLine[] {
  const b = git.bisect!;
  if (!b.good || !b.bad) {
    return [out(`status: waiting for both a good and a bad commit`)];
  }
  const cand = between(git, b.good, b.bad);
  if (!cand.length) {
    b.found = b.bad;
    b.current = null;
    const culprit = git.commits[b.bad];
    return [
      L("ok", `${culprit.id} is the first bad commit`),
      out(`    ${culprit.msg}`),
      L(
        "sim",
        `(sim) found in ${b.steps} mark(s) — binary search: each test halves the suspects`,
      ),
    ];
  }
  const mid = cand[Math.floor(cand.length / 2)];
  b.current = mid.id;
  const stepsLeft = Math.ceil(Math.log2(cand.length + 1));
  return [
    out(
      `Bisecting: ${cand.length} revision(s) left to test after this (roughly ${stepsLeft} step(s))`,
    ),
    L(
      "sim",
      `(sim) checked out ${mid.id} for testing — "${mid.msg}". Run the tests, then mark it: git bisect good|bad`,
    ),
  ];
}

export function cmdBisect(git: GitVM, args: string[]): OutLine[] {
  const sub = args[0];
  switch (sub) {
    case "start": {
      if (!git.headCommit()) return [err("fatal: no commits to bisect")];
      git.bisect = {
        good: null,
        bad: null,
        current: null,
        steps: 0,
        found: null,
      };
      return [
        out("status: waiting for both good and bad commits"),
        L(
          "sim",
          "(sim) mark the ends: git bisect bad (it's broken NOW) and git bisect good <known-good-rev>",
        ),
      ];
    }
    case "bad":
    case "good": {
      const b = git.bisect;
      if (!b) return [err("fatal: no bisect in progress — git bisect start")];
      if (b.found)
        return [err("bisect finished — git bisect reset to go home")];
      const marking = b.good === null || b.bad === null;
      const target = args[1]
        ? resolveRev(git, args[1])
        : marking
          ? sub === "bad"
            ? git.headCommit()
            : null
          : b.current
            ? git.commits[b.current]
            : null;
      if (!target)
        return [
          err(
            sub === "good" && marking && !args[1]
              ? "which commit was good? name it: git bisect good <rev> (a tag works)"
              : `fatal: bad revision '${args[1] ?? ""}'`,
          ),
        ];
      if (!marking) b.steps++;
      if (sub === "bad") b.bad = target.id;
      else b.good = target.id;
      return narrow(git);
    }
    case "reset": {
      if (!git.bisect) return [err("We are not bisecting.")];
      git.bisect = null;
      return [
        out(`Previous HEAD position was (sim) — back to ${git.headBranch}`),
      ];
    }
    default:
      return [err("usage: git bisect start | bad [rev] | good <rev> | reset")];
  }
}

/** `npm test` — the bisect probe. Tests the bisect-current tree, or HEAD. */
export function npmTest(git: GitVM, env: ShellEnv): OutLine[] {
  if (!git.initialized)
    return [err("npm ERR! no project here (git init first)")];
  const tree = git.bisect?.current
    ? git.commits[git.bisect.current].tree
    : { ...git.headTree(), ...env.fs };
  const buggy = Object.entries(tree).find(([, c]) => c.includes("// BUG"));
  if (buggy)
    return [
      out("> project@1.0.0 test"),
      out(`✗ FAIL  ${buggy[0]} — expected 3 crates on the manifest, got 0`),
      L(
        "sim",
        "(sim) tests run against the checked-out code. This commit has the regression.",
      ),
    ];
  return [out("> project@1.0.0 test"), L("ok", "✓ PASS  all 14 tests green")];
}

// ---------- interactive rebase (todo mode) ----------

function todoLines(todo: RebaseTodo): OutLine[] {
  const lines: OutLine[] = [out("— REBASE TODO —")];
  todo.picks.forEach((p, i) => {
    lines.push(out(`  ${i + 1}. ${p.action.padEnd(6)} ${p.id}  ${p.msg}`));
  });
  lines.push(
    L(
      "sim",
      '(sim) edit the plan: reword <n> "new message" · squash <n> (folds into the line above)',
    ),
    L("sim", "(sim) then: git rebase --continue   (or git rebase --abort)"),
  );
  return lines;
}

export function rebaseInteractive(git: GitVM, args: string[]): OutLine[] {
  const m = /^HEAD~(\d+)$/.exec(args[0] ?? "");
  if (!m)
    return [
      err(
        "usage: git rebase -i HEAD~<n>  (how many commits to put on the table)",
      ),
    ];
  const n = parseInt(m[1], 10);
  const chain = linearHistory(git);
  if (n < 1 || n > chain.length)
    return [
      err(
        `fatal: invalid upstream 'HEAD~${m[1]}' — only ${chain.length} commit(s) exist`,
      ),
    ];
  const picks = chain.slice(chain.length - n);
  const baseIdx = chain.length - n - 1;
  git.rebaseTodo = {
    base: baseIdx >= 0 ? chain[baseIdx].id : null,
    branch: git.headBranch!,
    picks: picks.map((c) => ({
      id: c.id,
      action: "pick" as const,
      msg: c.msg,
    })),
  };
  return todoLines(git.rebaseTodo);
}

export function todoReword(git: GitVM, args: string[]): OutLine[] {
  const todo = git.rebaseTodo;
  if (!todo)
    return [
      err(
        "reword: no interactive rebase in progress — git rebase -i HEAD~<n> first",
      ),
    ];
  const n = parseInt(args[0], 10);
  const msg = args.slice(1).map(stripQuotes).join(" ");
  if (!n || n < 1 || n > todo.picks.length || !msg)
    return [err(`usage: reword <1-${todo.picks.length}> "new message"`)];
  todo.picks[n - 1].action = "reword";
  todo.picks[n - 1].msg = msg;
  return todoLines(todo);
}

export function todoSquash(git: GitVM, args: string[]): OutLine[] {
  const todo = git.rebaseTodo;
  if (!todo)
    return [
      err(
        "squash: no interactive rebase in progress — git rebase -i HEAD~<n> first",
      ),
    ];
  const n = parseInt(args[0], 10);
  if (!n || n < 1 || n > todo.picks.length)
    return [err(`usage: squash <1-${todo.picks.length}>`)];
  if (n === 1)
    return [
      err(
        "error: cannot squash the first commit — there is nothing above it to fold into",
      ),
    ];
  todo.picks[n - 1].action = "squash";
  return todoLines(todo);
}

export function rebaseContinue(git: GitVM, env: ShellEnv): OutLine[] {
  const todo = git.rebaseTodo;
  if (!todo) return [err("fatal: no rebase in progress?")];
  const oldTree = git.headTree();
  // group picks: a squash folds its diff into the commit above it
  const groups: { msg: string; diff: Record<string, string> }[] = [];
  for (const p of todo.picks) {
    const c = git.commits[p.id];
    const diff = git.diffOf(c);
    if (p.action === "squash" && groups.length) {
      Object.assign(groups[groups.length - 1].diff, diff);
    } else {
      groups.push({ msg: p.msg, diff: { ...diff } });
    }
  }
  let tree = todo.base ? { ...git.commits[todo.base].tree } : {};
  let tip = todo.base;
  const lines: OutLine[] = [];
  for (const g of groups) {
    tree = { ...tree, ...g.diff };
    const c = git.newCommit(g.msg, tip ? [tip] : [], tree);
    lines.push(out(`Applied: ${g.msg}`));
    tip = c.id;
  }
  if (tip) git.branches[todo.branch] = tip;
  git.rebaseTodo = null;
  git.checkoutTree(env.fs, tree, oldTree);
  lines.push(
    L(
      "ok",
      `Successfully rebased ${todo.branch} — ${todo.picks.length} commit(s) became ${groups.length}.`,
    ),
    L(
      "sim",
      "(sim) rewriting history makes NEW commits — never rebase work others already pulled",
    ),
  );
  return lines;
}

export function rebaseAbort(git: GitVM): OutLine[] {
  if (!git.rebaseTodo) return [err("fatal: no rebase in progress?")];
  git.rebaseTodo = null;
  return [out("Rebase aborted — the plan is torn up, history unchanged.")];
}

// ---------- history hygiene ----------

/** log --stat — per-commit changed files with sizes; the Tangle's magnifying glass */
export function logStat(git: GitVM): OutLine[] {
  const head = git.headCommit();
  if (!head)
    return [err("fatal: your current branch does not have any commits yet")];
  const lines: OutLine[] = [];
  let cur: Commit | undefined = head;
  while (cur) {
    lines.push(L("ok", `commit ${cur.id}  ${cur.msg}`));
    const diff = git.diffOf(cur);
    for (const [p, c] of Object.entries(diff))
      lines.push(out(`    ${p} | ${c.length} bytes`));
    lines.push(out(""));
    cur = cur.parents.length ? git.commits[cur.parents[0]] : undefined;
  }
  return lines;
}

/** scrub <path> — remove a file from ALL history (filter-repo, simulated) */
export function cmdScrub(git: GitVM, args: string[], env: ShellEnv): OutLine[] {
  const p = args[0];
  if (!p)
    return [err("usage: git scrub <path> — rewrite history without this file")];
  const had = Object.values(git.commits).some((c) => c.tree[p] !== undefined);
  if (!had) return [err(`git scrub: '${p}' appears nowhere in history`)];
  for (const c of Object.values(git.commits)) delete c.tree[p];
  delete git.index[p];
  delete env.fs[p];
  return [
    L("ok", `✓ '${p}' scrubbed from every commit in history`),
    L(
      "sim",
      "(sim) real world: git filter-repo (never plain filter-branch) — then force-push and ROTATE any leaked secret; history rewrites don't un-leak it",
    ),
  ];
}
