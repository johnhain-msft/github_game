/**
 * ActionsVM — a simulated GitHub Actions honest enough to teach with:
 * workflows parsed loosely from `.github/workflows/*` files in the fake fs,
 * runs with per-step logs, manual dispatch, environments with required
 * reviewers, releases (reading GitVM tags), Pages, and IssueOps deployments.
 * Where the sim simplifies, a dim "(sim)" line names the real behavior.
 */

import type { GitVM } from "./gitvm";
import { L, type OutLine, type ShellEnv, err, out, stripQuotes } from "./shell";

export interface WorkflowStep {
  name: string;
  run: string;
}

export interface WorkflowDef {
  name: string;
  file: string;
  on: string[];
  steps: WorkflowStep[];
}

export interface RunStep {
  name: string;
  ok: boolean;
  log: string[];
}

export interface WorkflowRun {
  id: number;
  workflow: string;
  trigger: string;
  status: "success" | "failure" | "waiting";
  steps: RunStep[];
  /** set for deploy runs awaiting an environment reviewer */
  environment?: string;
}

export interface EnvironmentDef {
  name: string;
  reviewers: string[];
}

export interface Deployment {
  runId: number;
  environment: string;
  status: "waiting" | "deployed";
}

export interface Release {
  tag: string;
  notes: string;
}

/** a substring of a step's `run` line that makes it fail, with its error log */
export interface Breakage {
  pattern: string;
  log: string[];
}

export class ActionsVM {
  runs: WorkflowRun[] = [];
  environments: Record<string, EnvironmentDef> = {};
  deployments: Deployment[] = [];
  releases: Release[] = [];
  pages: { enabled: boolean; branch: string } | null = null;
  /** last `diagnose <step>` verdict — the log-reading minigame's answer slot */
  diagnosed: string | null = null;
  /** the step name a seeded failure actually blames */
  faultyStep: string | null = null;
  breakages: Breakage[] = [];
  private seq = 0;

  /** lesson-setup: commands whose `run` line contains `pattern` fail with `log` */
  breakOn(pattern: string, log: string[]): void {
    this.breakages.push({ pattern, log });
  }

  // ---------- workflow parsing (loose, teaching-grade) ----------

  workflows(env: ShellEnv): WorkflowDef[] {
    const defs: WorkflowDef[] = [];
    for (const [path, content] of Object.entries(env.fs)) {
      if (!path.startsWith(".github/workflows/")) continue;
      const lines = content.split("\n");
      const name =
        lines
          .find((l) => l.trim().startsWith("name:"))
          ?.split(":")[1]
          ?.trim() ??
        path
          .split("/")
          .pop()!
          .replace(/\.ya?ml$/, "");
      const onLine = lines.find((l) => l.trim().startsWith("on:"));
      const on = onLine
        ? onLine
            .slice(onLine.indexOf(":") + 1)
            .replace(/[[\]]/g, "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      const steps: WorkflowStep[] = [];
      for (const l of lines) {
        const m = /-\s*run:\s*(.+)$/.exec(l.trim());
        if (m)
          steps.push({
            name: steps.length ? `step ${steps.length + 1}` : "setup",
            run: m[1].trim(),
          });
        const nm = /-\s*name:\s*(.+)$/.exec(l.trim());
        if (nm) steps.push({ name: nm[1].trim(), run: "" });
      }
      // merge "name" rows with the run that follows them
      const merged: WorkflowStep[] = [];
      for (const s of steps) {
        const last = merged[merged.length - 1];
        if (s.run === "") merged.push({ name: s.name, run: "" });
        else if (last && last.run === "") last.run = s.run;
        else merged.push(s);
      }
      defs.push({ name, file: path, on, steps: merged.filter((s) => s.run) });
    }
    return defs;
  }

  /** simulate a workflow: every step passes unless a breakage pattern matches.
   *  `sh <script>` steps resolve the script's CONTENT from the fs — fixing the
   *  script file fixes the pipeline, exactly like real CI. */
  simulate(wf: WorkflowDef, trigger: string, env: ShellEnv): WorkflowRun {
    const steps: RunStep[] = [];
    let failed = false;
    for (const s of wf.steps) {
      if (failed) {
        steps.push({
          name: s.name,
          ok: false,
          log: ["(skipped — previous step failed)"],
        });
        continue;
      }
      const sh = /^sh\s+(\S+)/.exec(s.run);
      const effective = sh
        ? (env.fs[sh[1]] ?? `sh: ${sh[1]}: not found`)
        : s.run;
      const broken = this.breakages.find(
        (b) => effective.includes(b.pattern) || effective.includes("not found"),
      );
      if (broken) {
        failed = true;
        this.faultyStep = s.name;
        steps.push({
          name: s.name,
          ok: false,
          log: [`$ ${s.run}`, ...broken.log],
        });
      } else {
        steps.push({ name: s.name, ok: true, log: [`$ ${s.run}`, "✓ ok"] });
      }
    }
    const run: WorkflowRun = {
      id: ++this.seq,
      workflow: wf.name,
      trigger,
      status: failed ? "failure" : "success",
      steps,
    };
    this.runs.push(run);
    return run;
  }

  /** lesson-setup: a pre-existing run, e.g. the famous failed #42 */
  seedRun(run: Omit<WorkflowRun, "id"> & { id?: number }): WorkflowRun {
    const id = run.id ?? ++this.seq;
    this.seq = Math.max(this.seq, id);
    const r = { ...run, id };
    this.runs.push(r);
    const bad = r.steps.find((s) => !s.ok);
    if (bad) this.faultyStep = bad.name;
    return r;
  }

  /** IssueOps: an issue comment body arrived (called by HubVM) */
  issueCommand(body: string): OutLine[] {
    const m = /^\/deploy\s+(\S+)/.exec(body.trim());
    if (!m) return [];
    const envName = m[1];
    const e = this.environments[envName];
    if (!e)
      return [
        err(
          `deploy bot: environment '${envName}' does not exist — gh env create ${envName}`,
        ),
      ];
    const needsReview = e.reviewers.length > 0;
    const run: WorkflowRun = {
      id: ++this.seq,
      workflow: "deploy",
      trigger: "issue_comment",
      status: needsReview ? "waiting" : "success",
      environment: envName,
      steps: [
        {
          name: "deploy",
          ok: !needsReview,
          log: needsReview
            ? [
                `waiting: environment '${envName}' requires review by ${e.reviewers.join(", ")}`,
              ]
            : [`✓ deployed to ${envName}`],
        },
      ],
    };
    this.runs.push(run);
    this.deployments.push({
      runId: run.id,
      environment: envName,
      status: needsReview ? "waiting" : "deployed",
    });
    return [
      L(
        "ok",
        `🤖 deploy bot: run #${run.id} started for environment '${envName}'`,
      ),
      needsReview
        ? L(
            "sim",
            `(sim) protected environment — a listed reviewer must approve: gh run approve ${run.id}`,
          )
        : L("ok", `✓ deployed to ${envName}`),
    ];
  }

  // ---------- command surface ----------

  run(args: string[], env: ShellEnv): OutLine[] {
    const [group, action] = args;
    switch (group) {
      case "workflow":
        return this.workflowCmd(action, args.slice(2), env);
      case "run":
        return this.runCmd(action, args.slice(2), env);
      case "env":
        return this.envCmd(action, args.slice(2));
      case "release":
        return this.releaseCmd(action, args.slice(2), env);
      case "pages":
        return this.pagesCmd(action, args.slice(2));
      default:
        return [err(`gh ${group}: workflow | run | env | release | pages`)];
    }
  }

  /** `diagnose <step>` — name the failing step after reading the logs */
  diagnose(args: string[]): OutLine[] {
    const name = args.join(" ").trim();
    if (!name)
      return [err("usage: diagnose <failing step name> — read the logs first")];
    if (!this.faultyStep)
      return [err("diagnose: no failing run on record — nothing to blame")];
    this.diagnosed = name;
    if (name.toLowerCase() === this.faultyStep.toLowerCase())
      return [
        L("ok", `✓ correct — '${this.faultyStep}' is where the pipeline died`),
        L(
          "sim",
          "(sim) reading the FIRST failure matters: later steps only failed because this one did",
        ),
      ];
    return [
      err(
        `diagnose: '${name}' isn't where it broke — read the ✗ step's log again (gh run view <id> --log-failed)`,
      ),
    ];
  }

  private workflowCmd(
    action: string,
    args: string[],
    env: ShellEnv,
  ): OutLine[] {
    const defs = this.workflows(env);
    switch (action) {
      case "list":
        return defs.length
          ? defs.map((w) =>
              out(`${w.name}\t${w.file}\ton: ${w.on.join(", ") || "(never)"}`),
            )
          : [out("no workflows — add a file under .github/workflows/")];
      case "view": {
        const w = defs.find((d) => d.name === args[0]);
        if (!w)
          return [err(`could not find any workflows named ${args[0] ?? "?"}`)];
        return [
          out(`${w.name} (${w.file})`),
          out(`on: ${w.on.join(", ") || "(never)"}`),
          ...w.steps.map((s) => out(`  - ${s.name}: ${s.run}`)),
        ];
      }
      case "run": {
        const w = defs.find((d) => d.name === args[0]);
        if (!w)
          return [err(`could not find any workflows named ${args[0] ?? "?"}`)];
        if (!w.on.includes("workflow_dispatch"))
          return [
            err(
              `X ${w.name} cannot be triggered by hand — its 'on:' list has no workflow_dispatch`,
            ),
            L(
              "sim",
              "(sim) manual runs need `on: [workflow_dispatch]` in the workflow file",
            ),
          ];
        const run = this.simulate(w, "workflow_dispatch", env);
        return [
          L("ok", `✓ Created run #${run.id} for workflow '${w.name}'`),
          run.status === "success"
            ? L("ok", `✓ run #${run.id}: success`)
            : err(
                `X run #${run.id}: failure — read it: gh run view ${run.id} --log-failed`,
              ),
        ];
      }
      default:
        return [err("gh workflow: list | view <name> | run <name>")];
    }
  }

  private runCmd(action: string, args: string[], env: ShellEnv): OutLine[] {
    switch (action) {
      case "list":
        return this.runs.length
          ? this.runs.map((r) =>
              out(
                `#${r.id}\t${r.status === "success" ? "✓" : r.status === "failure" ? "✗" : "…"} ${r.status}\t${r.workflow}\t(${r.trigger})`,
              ),
            )
          : [out("no runs yet")];
      case "view": {
        const r = this.runs.find((x) => x.id === parseInt(args[0], 10));
        if (!r) return [err(`run ${args[0] ?? "?"} not found`)];
        const logMode = args.includes("--log") || args.includes("--log-failed");
        const lines: OutLine[] = [
          out(
            `run #${r.id} — ${r.workflow} (${r.trigger}): ${r.status.toUpperCase()}`,
          ),
        ];
        for (const s of r.steps) {
          if (args.includes("--log-failed") && s.ok) continue;
          lines.push(s.ok ? L("ok", `  ✓ ${s.name}`) : err(`  ✗ ${s.name}`));
          if (logMode) for (const l of s.log) lines.push(out(`      ${l}`));
        }
        if (!logMode && r.status === "failure")
          lines.push(
            L("sim", "(sim) add --log-failed to read WHY the ✗ step died"),
          );
        return lines;
      }
      case "rerun": {
        const r = this.runs.find((x) => x.id === parseInt(args[0], 10));
        if (!r) return [err(`run ${args[0] ?? "?"} not found`)];
        const w = this.workflows(env).find((d) => d.name === r.workflow);
        if (!w) return [err(`workflow '${r.workflow}' no longer exists`)];
        const rerun = this.simulate(w, "rerun", env);
        return [
          out(`rerunning #${r.id} as #${rerun.id}…`),
          rerun.status === "success"
            ? L("ok", `✓ run #${rerun.id}: success — the fix holds`)
            : err(
                `X run #${rerun.id}: still failing — the workflow file still has the problem`,
              ),
        ];
      }
      case "approve": {
        const r = this.runs.find((x) => x.id === parseInt(args[0], 10));
        if (!r) return [err(`run ${args[0] ?? "?"} not found`)];
        if (r.status !== "waiting")
          return [err(`run #${r.id} is not waiting for approval`)];
        r.status = "success";
        r.steps.forEach((s) => {
          s.ok = true;
          s.log = [`✓ approved — deployed to ${r.environment}`];
        });
        const d = this.deployments.find((x) => x.runId === r.id);
        if (d) d.status = "deployed";
        return [
          L("ok", `✓ approved — run #${r.id} deployed to '${r.environment}'`),
          L(
            "sim",
            "(sim) required reviewers are the human gate between a comment and production",
          ),
        ];
      }
      default:
        return [
          err(
            "gh run: list | view <id> [--log|--log-failed] | rerun <id> | approve <id>",
          ),
        ];
    }
  }

  private envCmd(action: string, args: string[]): OutLine[] {
    switch (action) {
      case "create": {
        const name = args[0];
        if (!name) return [err("usage: gh env create <name>")];
        if (this.environments[name])
          return [err(`environment '${name}' already exists`)];
        this.environments[name] = { name, reviewers: [] };
        return [L("ok", `✓ Created environment '${name}'`)];
      }
      case "protect": {
        const name = args[0];
        const e = this.environments[name];
        if (!e)
          return [
            err(
              `environment '${name ?? "?"}' not found — gh env create ${name ?? "<name>"}`,
            ),
          ];
        const ri = args.indexOf("--reviewers");
        const reviewers =
          ri !== -1 && args[ri + 1]
            ? args[ri + 1].split(",").map((s) => s.trim())
            : [];
        if (!reviewers.length)
          return [
            err(
              "usage: gh env protect <name> --reviewers <user[,user]> — a gate no one guards is a doorway",
            ),
          ];
        e.reviewers = reviewers;
        return [
          L(
            "ok",
            `✓ environment '${name}' now requires review by: ${reviewers.join(", ")}`,
          ),
          L(
            "sim",
            "(sim) real world: Settings → Environments → Required reviewers",
          ),
        ];
      }
      case "list":
        return Object.values(this.environments).length
          ? Object.values(this.environments).map((e) =>
              out(
                `${e.name}\treviewers: ${e.reviewers.join(", ") || "(none — unprotected)"}`,
              ),
            )
          : [out("no environments")];
      default:
        return [
          err(
            "gh env: create <name> | protect <name> --reviewers <users> | list",
          ),
        ];
    }
  }

  private releaseCmd(action: string, args: string[], env: ShellEnv): OutLine[] {
    const git: GitVM | undefined = env.git;
    switch (action) {
      case "create": {
        const tag = args[0];
        if (!tag)
          return [err('usage: gh release create <tag> --notes "what changed"')];
        if (!git?.tags[tag])
          return [
            err(`release failed: tag '${tag}' does not exist`),
            L(
              "sim",
              "(sim) a release is a tag with a story — make the tag first: git tag -a " +
                tag +
                ' -m "…"',
            ),
          ];
        if (this.releases.some((r) => r.tag === tag))
          return [err(`a release for '${tag}' already exists`)];
        const ni = args.indexOf("--notes");
        const notes = ni !== -1 ? stripQuotes(args[ni + 1] ?? "") : "";
        if (!notes)
          return [
            err(
              "release notes are the point: gh release create " +
                tag +
                ' --notes "what shipped and why it matters"',
            ),
          ];
        this.releases.push({ tag, notes });
        return [
          L("ok", `✓ Release ${tag} published — "${notes}"`),
          L(
            "sim",
            "(sim) real world: gh release create uploads assets too, and Releases feed changelogs",
          ),
        ];
      }
      case "list":
        return this.releases.length
          ? this.releases.map((r) => out(`${r.tag}\t${r.notes}`))
          : [out("no releases")];
      default:
        return [err('gh release: create <tag> --notes "…" | list')];
    }
  }

  private pagesCmd(action: string, args: string[]): OutLine[] {
    if (action === "enable") {
      const bi = args.indexOf("--branch");
      const branch = bi !== -1 ? args[bi + 1] : undefined;
      if (!branch) return [err("usage: gh pages enable --branch <branch>")];
      this.pages = { enabled: true, branch };
      return [
        L("ok", `✓ GitHub Pages enabled — publishing branch '${branch}'`),
        L(
          "sim",
          "(sim) real world: Settings → Pages → Deploy from a branch. Your site goes live at <user>.github.io",
        ),
      ];
    }
    if (action === "status")
      return [
        out(
          this.pages?.enabled
            ? `Pages: LIVE (branch ${this.pages.branch})`
            : "Pages: off",
        ),
      ];
    return [err("gh pages: enable --branch <branch> | status")];
  }
}
