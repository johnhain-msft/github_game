/**
 * HubVM extensions — the Foundry's GitHub surface: repository rulesets (with
 * CODEOWNERS enforcement read from the fake fs), PR diffs + line suggestions
 * (the review minigame), issue comments (IssueOps trigger), and template
 * repos. Pure delegate functions; HubVM owns the state and dispatches here.
 */

import type { HubPR, HubRepo, HubVM } from "./hubvm";
import { L, type OutLine, type ShellEnv, err, out, stripQuotes } from "./shell";

export interface RulesetBypass {
  actor: string;
  reason: string;
  days: number;
}

export interface Ruleset {
  branch: string;
  requiredReviews: number;
  requireCodeowners: boolean;
  blockForcePush: boolean;
  /** time-boxed exceptions: named actor, written reason, expiry in days */
  bypass: RulesetBypass[];
}

function flagVal(args: string[], flag: string): string | undefined {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : undefined;
}

// ---------- rulesets ----------

export function rulesetCmd(
  hub: HubVM,
  r: HubRepo,
  action: string,
  args: string[],
): OutLine[] {
  switch (action) {
    case "create": {
      const branch = args[0];
      if (!branch || branch.startsWith("-"))
        return [
          err(
            "usage: gh ruleset create <branch> --require-reviews <n> [--require-codeowners] [--block-force-push] -R <repo>",
          ),
        ];
      if (branch !== r.defaultBranch)
        return [
          err(
            `branch '${branch}' not found (default branch is '${r.defaultBranch}')`,
          ),
        ];
      const reviews = parseInt(flagVal(args, "--require-reviews") ?? "", 10);
      if (!(reviews >= 1))
        return [
          err(
            "--require-reviews <n> is required (at least 1) — a ruleset that requires nothing rules nothing",
          ),
        ];
      const rs: Ruleset = {
        branch,
        requiredReviews: reviews,
        requireCodeowners: args.includes("--require-codeowners"),
        blockForcePush: args.includes("--block-force-push"),
        bypass: [],
      };
      r.rulesets = r.rulesets.filter((x) => x.branch !== branch);
      r.rulesets.push(rs);
      // rulesets supersede classic protection; mirror so merge gating sees one truth
      r.protection = {
        requiredReviews: reviews,
        blockForcePush: rs.blockForcePush,
      };
      return [
        L(
          "ok",
          `✓ Ruleset on ${r.name}:${branch} — ${reviews} review(s)${rs.requireCodeowners ? " + code-owner approval" : ""}${rs.blockForcePush ? ", force pushes blocked" : ""}`,
        ),
        L(
          "sim",
          "(sim) real world: Settings → Rules → Rulesets. Rulesets layer, apply to branch patterns, and show WHY a push was blocked",
        ),
      ];
    }
    case "list":
      return r.rulesets.length
        ? r.rulesets.flatMap((x) => [
            out(
              `${x.branch}\treviews:${x.requiredReviews}${x.requireCodeowners ? "\tcodeowners" : ""}${x.blockForcePush ? "\tno-force-push" : ""}`,
            ),
            ...x.bypass.map((b) =>
              out(
                `  bypass: ${b.actor} — "${b.reason}" — expires in ${b.days}d`,
              ),
            ),
          ])
        : [out("no rulesets")];
    case "bypass": {
      const branch = args[0];
      const actor = args[1];
      if (!branch || !actor || branch.startsWith("-") || actor.startsWith("-"))
        return [
          err(
            'usage: gh ruleset bypass <branch> <actor> --reason "<why>" --until <days> -R <repo>',
          ),
        ];
      const rs = r.rulesets.find((x) => x.branch === branch);
      if (!rs)
        return [
          err(
            `no ruleset on '${branch}' — create the rule before the exception`,
          ),
        ];
      const reason = stripQuotes(flagVal(args, "--reason") ?? "");
      const days = parseInt(flagVal(args, "--until") ?? "", 10);
      if (!reason)
        return [
          err(
            "--reason is required — an exception without a written rationale is just a hole",
          ),
        ];
      if (!(days >= 1))
        return [
          err("--until <days> is required — open-ended bypasses never close"),
        ];
      rs.bypass = rs.bypass.filter((b) => b.actor !== actor);
      rs.bypass.push({ actor, reason, days });
      return [
        L(
          "ok",
          `✓ bypass on ${r.name}:${rs.branch} — ${actor}, "${reason}", expires in ${days}d`,
        ),
        L(
          "sim",
          "(sim) real world: rulesets name bypass actors (roles, teams, apps). Time-box every exception, write the reason down, and put the bypass list on a review cadence",
        ),
      ];
    }
    default:
      return [
        err(
          'gh ruleset: create <branch> --require-reviews <n> [--require-codeowners] [--block-force-push] | list | bypass <branch> <actor> --reason "<why>" --until <days>',
        ),
      ];
  }
}

// ---------- CODEOWNERS ----------

/** parse .github/CODEOWNERS from the fake fs: "<path-prefix> @owner [@owner…]" */
export function codeowners(
  env: ShellEnv,
): Array<{ prefix: string; owners: string[] }> {
  const content = env.fs[".github/CODEOWNERS"] ?? env.fs["CODEOWNERS"] ?? "";
  const rules: Array<{ prefix: string; owners: string[] }> = [];
  for (const line of content.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const [prefix, ...owners] = t.split(/\s+/);
    const names = owners
      .filter((o) => o.startsWith("@"))
      .map((o) => o.slice(1));
    if (prefix && names.length) rules.push({ prefix, owners: names });
  }
  return rules;
}

/** owners required for a PR's changed files (empty = no owner gate applies) */
export function ownersFor(env: ShellEnv, files: string[]): string[] {
  const rules = codeowners(env);
  const required = new Set<string>();
  for (const f of files)
    for (const rule of rules)
      if (f.startsWith(rule.prefix) || rule.prefix === "*")
        rule.owners.forEach((o) => required.add(o));
  return [...required];
}

/**
 * The code-owner merge gate. Returns block lines, or null when mergeable.
 * Called by HubVM's pr merge when a ruleset demands code-owner approval.
 */
export function codeownerGate(
  env: ShellEnv,
  r: HubRepo,
  pr: HubPR,
): OutLine[] | null {
  const rs = r.rulesets.find(
    (x) => x.branch === pr.base && x.requireCodeowners,
  );
  if (!rs) return null;
  const owners = ownersFor(env, pr.files ?? []);
  if (!owners.length) return null;
  const ok = pr.approvals.some((a) => owners.includes(a));
  if (ok) return null;
  return [
    err(
      `X Pull request #${pr.n} is not mergeable: ruleset on '${pr.base}' requires approval from a code owner of the changed paths (${owners.map((o) => "@" + o).join(", ")}).`,
    ),
    out(
      `   The push bounces off the ruleset. Get the right eyes on it: gh pr review ${pr.n} --approve --as ${owners[0]}`,
    ),
  ];
}

// ---------- PR diff + suggestions (the review minigame) ----------

export function prDiff(r: HubRepo, args: string[]): OutLine[] {
  const n = parseInt(args[0], 10);
  const pr = r.prs.find((x) => x.n === n);
  if (!pr) return [err(`pull request #${args[0] ?? "?"} not found`)];
  if (!pr.diff?.length) return [out(`#${n} has no diff on file`)];
  return [
    out(`diff for #${n}: ${pr.title} (${pr.head} → ${pr.base})`),
    ...pr.diff.map((l, i) => {
      const num = String(i + 1).padStart(3);
      return l.startsWith("+")
        ? L("ok", `${num} ${l}`)
        : l.startsWith("-")
          ? err(`${num} ${l}`)
          : out(`${num} ${l}`);
    }),
  ];
}

export function prSuggest(r: HubRepo, args: string[]): OutLine[] {
  const n = parseInt(args[0], 10);
  const pr = r.prs.find((x) => x.n === n);
  if (!pr) return [err(`pull request #${args[0] ?? "?"} not found`)];
  const line = parseInt(flagVal(args, "--line") ?? "", 10);
  const body = stripQuotes(flagVal(args, "--body") ?? "");
  if (!line || !body)
    return [
      err(
        'usage: gh pr suggest <n> --line <num> --body "better code or a pointed question"',
      ),
    ];
  if (!pr.diff || line < 1 || line > pr.diff.length)
    return [
      err(`line ${line} is outside #${n}'s diff (1-${pr.diff?.length ?? 0})`),
    ];
  pr.suggestions ??= [];
  pr.suggestions.push({ line, body });
  return [
    L("ok", `✓ suggestion pinned to line ${line}: "${body}"`),
    L(
      "sim",
      "(sim) real world: a suggestion block in a review comment — the author can commit it with one click",
    ),
  ];
}

// ---------- issue comments (IssueOps) ----------

export function issueComment(
  r: HubRepo,
  args: string[],
  env: ShellEnv,
): OutLine[] {
  const n = parseInt(args[0], 10);
  const issue = r.issues.find((x) => x.n === n);
  if (!issue) return [err(`issue #${args[0] ?? "?"} not found`)];
  const body = stripQuotes(flagVal(args, "--body") ?? "");
  if (!body) return [err('usage: gh issue comment <n> --body "…" -R <repo>')];
  issue.comments ??= [];
  issue.comments.push(body);
  const lines: OutLine[] = [L("ok", `✓ commented on #${n}: ${body}`)];
  // IssueOps: slash-commands in comments wake the deploy bot
  if (env.actions && body.trim().startsWith("/"))
    lines.push(...env.actions.issueCommand(body));
  return lines;
}
