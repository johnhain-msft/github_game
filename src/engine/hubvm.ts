/**
 * HubVM — a simulated GitHub (repos, collaborators, teams, branch protection,
 * issues, PRs, security settings) driven by a `gh`-style CLI. Where the real
 * operation lives in the web UI or `gh api`, the sim command works but prints a
 * dim "(sim)" line naming the real-world path — the simplification teaches too.
 */

import { L, type OutLine, type ShellEnv, err, out } from "./shell";
import { nearest } from "./fuzzy";
import {
  codeownerGate,
  issueComment,
  prDiff,
  prSuggest,
  rulesetCmd,
  type Ruleset,
} from "./hubvm-ext";

export type Role = "read" | "triage" | "write" | "maintain" | "admin";

export interface HubPR {
  n: number;
  title: string;
  head: string;
  base: string;
  author: string;
  approvals: string[];
  merged: boolean;
  closed: boolean;
  /** changed paths (seeded) — drives the CODEOWNERS gate */
  files?: string[];
  /** numbered diff lines (seeded) — the review minigame's battlefield */
  diff?: string[];
  suggestions?: Array<{ line: number; body: string }>;
}

export interface HubIssue {
  n: number;
  title: string;
  closed: boolean;
  author: string;
  comments?: string[];
}

export interface HubRepo {
  name: string;
  visibility: "private" | "public" | "internal";
  collaborators: Record<string, Role>;
  defaultBranch: string;
  protection: { requiredReviews: number; blockForcePush: boolean } | null;
  rulesets: Ruleset[];
  issues: HubIssue[];
  prs: HubPR[];
  secretScanning: boolean;
  pushProtection: boolean;
  dependabot: boolean;
  seq: number;
  /** template repo this one was generated from, if any */
  templateOf?: string;
}

export class HubVM {
  user = "dev";
  repos: Record<string, HubRepo> = {};
  teams: Record<
    string,
    { members: string[]; repoRoles: Record<string, Role> }
  > = {};

  mkRepo(name: string, visibility: HubRepo["visibility"] = "private"): HubRepo {
    const r: HubRepo = {
      name,
      visibility,
      collaborators: { [this.user]: "admin" },
      defaultBranch: "main",
      protection: null,
      rulesets: [],
      issues: [],
      prs: [],
      secretScanning: false,
      pushProtection: false,
      dependabot: false,
      seq: 0,
    };
    this.repos[name] = r;
    return r;
  }

  private repoArg(args: string[], flag = "-R"): HubRepo | OutLine[] {
    const i = args.indexOf(flag);
    const name = i !== -1 ? args[i + 1] : Object.keys(this.repos)[0];
    if (!name)
      return [
        err(
          "no repository — create one with 'gh repo create <name> --private'",
        ),
      ];
    const r = this.repos[name];
    if (!r)
      return [
        err(
          `GraphQL: Could not resolve to a Repository with the name '${name}'.`,
        ),
      ];
    return r;
  }

  private flagVal(args: string[], flag: string): string | undefined {
    const i = args.indexOf(flag);
    return i !== -1 ? args[i + 1] : undefined;
  }

  run(rawArgs: string[], env: ShellEnv): OutLine[] {
    // forgiving flag aliases: the real gh spellings work too
    const args = rawArgs.map((a) => {
      if (a === "--permission") return "--role";
      if (a === "--repo") return "-R";
      return a;
    });
    const [group, action] = args;
    switch (group) {
      case "repo":
        return this.repoCmd(action, args.slice(2));
      case "collab":
        return this.collabCmd(action, args.slice(2));
      case "team":
        return this.teamCmd(action, args.slice(2));
      case "protect":
        return this.protectCmd(args.slice(1));
      case "ruleset": {
        const r = this.repoArg(args.slice(2));
        if (Array.isArray(r)) return r;
        return rulesetCmd(this, r, action, args.slice(2));
      }
      case "issue":
        return this.issueCmd(action, args.slice(2), env);
      case "pr":
        return this.prCmd(action, args.slice(2), env);
      case "security":
        return this.securityCmd(action, args.slice(2));
      case "auth":
        return [out("✓ Logged in to github.local account dev (sim)")];
      default: {
        const groups = [
          "repo",
          "collab",
          "team",
          "protect",
          "ruleset",
          "issue",
          "pr",
          "security",
          "auth",
          "copilot",
        ];
        const guess = group ? nearest(group, groups) : null;
        if (guess)
          return [L("hint", `gh: '${group}' — did you mean 'gh ${guess}'?`)];
        return [
          err(
            `gh: unknown command '${group ?? ""}' — this simulation covers repo, collab, team, protect, ruleset, issue, pr, security`,
          ),
        ];
      }
    }
  }

  private repoCmd(action: string, args: string[]): OutLine[] {
    switch (action) {
      case "create": {
        const name = args[0];
        if (!name)
          return [
            err(
              "usage: gh repo create <name> --private|--public [--template <src>]",
            ),
          ];
        if (this.repos[name])
          return [err(`Name already exists on this account: ${name}`)];
        const vis = args.includes("--public")
          ? "public"
          : args.includes("--private")
            ? "private"
            : null;
        if (!vis)
          return [
            err(
              "flag required: --private or --public — decide who can see it before it exists",
            ),
          ];
        const template = this.flagVal(args, "--template");
        const repo = this.mkRepo(name, vis);
        if (template) {
          repo.templateOf = template;
          return [
            L(
              "ok",
              `✓ Created repository ${this.user}/${name} from template ${template} (${vis})`,
            ),
            L(
              "sim",
              "(sim) template repos stamp out the starter files, CODEOWNERS, workflows — standards travel with the template",
            ),
          ];
        }
        return [
          L(
            "ok",
            `✓ Created repository ${this.user}/${name} on github.local (${vis})`,
          ),
        ];
      }
      case "list":
        return Object.values(this.repos).map((r) =>
          out(
            `${this.user}/${r.name}\t${r.visibility}\t${r.protection ? "protected:" + r.defaultBranch : ""}`,
          ),
        );
      case "view": {
        const r = this.repos[args[0]];
        if (!r) return [err(`no repository '${args[0] ?? ""}'`)];
        return [
          out(`${this.user}/${r.name} (${r.visibility})`),
          out(`default branch: ${r.defaultBranch}`),
          out(
            `collaborators: ${Object.entries(r.collaborators)
              .map(([u, ro]) => `${u}(${ro})`)
              .join(", ")}`,
          ),
          out(
            `branch protection: ${r.protection ? `${r.defaultBranch} — ${r.protection.requiredReviews} review(s) required${r.protection.blockForcePush ? ", force-push blocked" : ""}` : "none"}`,
          ),
          out(
            `secret scanning: ${r.secretScanning ? "ON" : "off"}   dependabot: ${r.dependabot ? "ON" : "off"}`,
          ),
        ];
      }
      case "edit": {
        const r = this.repos[args[0]];
        if (!r) return [err(`no repository '${args[0] ?? ""}'`)];
        const vis = this.flagVal(args, "--visibility");
        if (vis === "private" || vis === "public" || vis === "internal") {
          r.visibility = vis;
          return [
            L(
              "ok",
              `✓ Edited repository ${this.user}/${r.name} — visibility: ${vis}`,
            ),
          ];
        }
        return [
          err(
            "usage: gh repo edit <name> --visibility private|public|internal",
          ),
        ];
      }
      default:
        return [err("gh repo: create | list | view | edit")];
    }
  }

  private collabCmd(action: string, args: string[]): OutLine[] {
    const r = this.repoArg(args);
    if (Array.isArray(r)) return r;
    switch (action) {
      case "add": {
        const user = args[0];
        const role = (this.flagVal(args, "--role") ?? "write") as Role;
        if (!user)
          return [
            err(
              "usage: gh collab add <user> --role read|triage|write|maintain|admin -R <repo>",
            ),
          ];
        if (!["read", "triage", "write", "maintain", "admin"].includes(role))
          return [
            err(
              `invalid role '${role}' — read, triage, write, maintain, admin`,
            ),
          ];
        r.collaborators[user] = role;
        return [
          L("ok", `✓ Invited ${user} to ${this.user}/${r.name} as ${role}`),
          L(
            "sim",
            "(sim) real world: Settings → Collaborators and teams → Add people (they must accept the invite)",
          ),
        ];
      }
      case "remove": {
        const user = args[0];
        if (!user || !r.collaborators[user])
          return [err(`'${user ?? ""}' is not a collaborator on ${r.name}`)];
        delete r.collaborators[user];
        return [L("ok", `✓ Removed ${user} from ${this.user}/${r.name}`)];
      }
      case "list":
        return Object.entries(r.collaborators).map(([u, ro]) =>
          out(`${u}\t${ro}`),
        );
      default:
        return [err("gh collab: add | remove | list")];
    }
  }

  private teamCmd(action: string, args: string[]): OutLine[] {
    switch (action) {
      case "create": {
        const name = args[0];
        if (!name) return [err("usage: gh team create <name>")];
        if (this.teams[name]) return [err(`team '${name}' already exists`)];
        this.teams[name] = { members: [], repoRoles: {} };
        return [
          L("ok", `✓ Created team @org/${name}`),
          L("sim", "(sim) real world: Organization → Teams → New team"),
        ];
      }
      case "add": {
        const [name, user] = args;
        const t = this.teams[name];
        if (!t || !user) return [err("usage: gh team add <team> <user>")];
        if (!t.members.includes(user)) t.members.push(user);
        return [L("ok", `✓ Added ${user} to @org/${name}`)];
      }
      case "grant": {
        const [name, repo] = args;
        const role = (this.flagVal(args, "--role") ?? "write") as Role;
        const t = this.teams[name];
        if (!t || !this.repos[repo])
          return [err("usage: gh team grant <team> <repo> --role <role>")];
        t.repoRoles[repo] = role;
        for (const m of t.members) this.repos[repo].collaborators[m] = role;
        return [
          L("ok", `✓ Granted @org/${name} ${role} on ${this.user}/${repo}`),
          L(
            "sim",
            "(sim) teams scale better than per-person invites — one grant covers every member",
          ),
        ];
      }
      case "list":
        return Object.entries(this.teams).map(([n, t]) =>
          out(`@org/${n}\tmembers: ${t.members.join(", ") || "(none)"}`),
        );
      default:
        return [err("gh team: create | add | grant | list")];
    }
  }

  private protectCmd(args: string[]): OutLine[] {
    const r = this.repoArg(args);
    if (Array.isArray(r)) return r;
    const branch = args[0];
    if (!branch || branch === "-R")
      return [
        err(
          "usage: gh protect <branch> --require-reviews <n> [--block-force-push] -R <repo>",
        ),
      ];
    if (branch !== r.defaultBranch)
      return [
        err(
          `branch '${branch}' not found (default branch is '${r.defaultBranch}')`,
        ),
      ];
    const reviews = parseInt(this.flagVal(args, "--require-reviews") ?? "", 10);
    if (!(reviews >= 1))
      return [
        err(
          "--require-reviews <n> is required (at least 1) — protection that requires nothing protects nothing",
        ),
      ];
    r.protection = {
      requiredReviews: reviews,
      blockForcePush: args.includes("--block-force-push"),
    };
    return [
      L(
        "ok",
        `✓ Protected ${r.name}:${branch} — ${reviews} approving review(s) required${r.protection.blockForcePush ? ", force pushes blocked" : ""}`,
      ),
      L(
        "sim",
        "(sim) real world: Settings → Branches → Add branch ruleset (or `gh api .../branches/main/protection`)",
      ),
    ];
  }

  private issueCmd(action: string, args: string[], env: ShellEnv): OutLine[] {
    const r = this.repoArg(args);
    if (Array.isArray(r)) return r;
    switch (action) {
      case "comment":
        return issueComment(r, args, env);
      case "create": {
        const title = this.flagVal(args, "--title");
        if (!title)
          return [err('usage: gh issue create --title "..." -R <repo>')];
        const n = ++r.seq;
        r.issues.push({ n, title, closed: false, author: this.user });
        return [L("ok", `✓ Created issue #${n}: ${title}`)];
      }
      case "list":
        return r.issues.length
          ? r.issues.map((i) =>
              out(`#${i.n}\t${i.closed ? "CLOSED" : "OPEN"}\t${i.title}`),
            )
          : [out("no issues")];
      case "close": {
        const n = parseInt(args[0], 10);
        const i = r.issues.find((x) => x.n === n);
        if (!i) return [err(`issue #${args[0] ?? "?"} not found`)];
        i.closed = true;
        return [L("ok", `✓ Closed issue #${n}`)];
      }
      default:
        return [err("gh issue: create | list | close | comment")];
    }
  }

  private prCmd(action: string, args: string[], env: ShellEnv): OutLine[] {
    const r = this.repoArg(args);
    if (Array.isArray(r)) return r;
    switch (action) {
      case "diff":
        return prDiff(r, args);
      case "suggest":
        return prSuggest(r, args);
      case "create": {
        const title = this.flagVal(args, "--title");
        const head = this.flagVal(args, "--head");
        const base = this.flagVal(args, "--base") ?? r.defaultBranch;
        if (!title || !head)
          return [
            err(
              'usage: gh pr create --title "..." --head <branch> [--base main] -R <repo>',
            ),
          ];
        const n = ++r.seq;
        r.prs.push({
          n,
          title,
          head,
          base,
          author: this.user,
          approvals: [],
          merged: false,
          closed: false,
        });
        return [
          L("ok", `✓ Created pull request #${n}: ${title} (${head} → ${base})`),
        ];
      }
      case "list":
        return r.prs.length
          ? r.prs.map((p) =>
              out(
                `#${p.n}\t${p.merged ? "MERGED" : p.closed ? "CLOSED" : "OPEN"}\t${p.title}\t${p.head}→${p.base}\tapprovals: ${p.approvals.length}`,
              ),
            )
          : [out("no pull requests")];
      case "review": {
        const n = parseInt(args[0], 10);
        const p = r.prs.find((x) => x.n === n);
        if (!p) return [err(`pull request #${args[0] ?? "?"} not found`)];
        if (!args.includes("--approve"))
          return [
            err(
              "this lesson reviews with: gh pr review <n> --approve [--as <user>]",
            ),
          ];
        const as = this.flagVal(args, "--as") ?? this.user;
        if (as === p.author)
          return [
            err(
              `error: ${as} authored #${n} — authors cannot approve their own pull request`,
            ),
          ];
        if (!p.approvals.includes(as)) p.approvals.push(as);
        return [L("ok", `✓ ${as} approved pull request #${n}`)];
      }
      case "merge": {
        const n = parseInt(args[0], 10);
        const p = r.prs.find((x) => x.n === n);
        if (!p) return [err(`pull request #${args[0] ?? "?"} not found`)];
        if (p.merged) return [err(`#${n} is already merged`)];
        const prot = r.protection;
        if (
          prot &&
          p.base === r.defaultBranch &&
          p.approvals.length < prot.requiredReviews
        )
          return [
            err(
              `X Pull request #${n} is not mergeable: branch protection on '${p.base}' requires ${prot.requiredReviews} approving review(s) (has ${p.approvals.length}).`,
            ),
            out(
              "   Get a review first: gh pr review <n> --approve --as <teammate>",
            ),
          ];
        const ownerBlock = codeownerGate(env, r, p);
        if (ownerBlock) return ownerBlock;
        p.merged = true;
        return [L("ok", `✓ Merged pull request #${n} (${p.head} → ${p.base})`)];
      }
      default:
        return [err("gh pr: create | list | review | merge")];
    }
  }

  private securityCmd(action: string, args: string[]): OutLine[] {
    const r = this.repoArg(args);
    if (Array.isArray(r)) return r;
    switch (action) {
      case "enable": {
        const feature = args[0];
        if (feature === "secret-scanning") {
          r.secretScanning = true;
          return [
            L("ok", `✓ Secret scanning enabled on ${this.user}/${r.name}`),
            L(
              "sim",
              "(sim) real world: Settings → Code security — scans pushes for leaked tokens and can block them",
            ),
          ];
        }
        if (feature === "dependabot") {
          r.dependabot = true;
          return [
            L("ok", `✓ Dependabot alerts enabled on ${this.user}/${r.name}`),
            L(
              "sim",
              "(sim) real world: Settings → Code security — alerts and update PRs for vulnerable dependencies",
            ),
          ];
        }
        if (feature === "push-protection") {
          if (!r.secretScanning)
            return [
              err(
                "push protection rides on secret scanning — enable secret-scanning first",
              ),
            ];
          r.pushProtection = true;
          return [
            L(
              "ok",
              `✓ Push protection enabled on ${this.user}/${r.name} — pushes carrying secrets BOUNCE before they land`,
            ),
            L(
              "sim",
              "(sim) scanning finds leaks after the fact; push protection stops them at the door. You want both",
            ),
          ];
        }
        return [
          err(
            "usage: gh security enable secret-scanning|push-protection|dependabot -R <repo>",
          ),
        ];
      }
      case "audit":
        return [
          out(`security posture for ${this.user}/${r.name}:`),
          r.visibility === "private"
            ? L("ok", "  ✓ repository is private")
            : err("  ✗ repository is PUBLIC — is that intended?"),
          r.protection
            ? L(
                "ok",
                `  ✓ ${r.defaultBranch} is protected (${r.protection.requiredReviews} review(s))`,
              )
            : err(`  ✗ ${r.defaultBranch} is unprotected`),
          r.secretScanning
            ? L("ok", "  ✓ secret scanning on")
            : err("  ✗ secret scanning off"),
          r.dependabot
            ? L("ok", "  ✓ dependabot on")
            : err("  ✗ dependabot off"),
        ];
      default:
        return [err("gh security: enable | audit")];
    }
  }
}
