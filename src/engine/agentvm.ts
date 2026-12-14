/**
 * AgentVM — the Copilot customization stack, simulated config-file-first:
 * agents are .github/agents/*.md files, MCP servers live in mcp.json, hooks
 * in hooks.json, plugins in a catalog — exactly the real shapes. The player's
 * OWN authored agent cards (the Forge roster) install here and run missions.
 * Everything is deterministic and offline; (sim) lines name the real tools.
 */

import {
  FORGE_BASELINE_RUBRIC,
  agentToMarkdown,
  gradeCard,
  rosterManifest,
  type PlayerAgent,
} from "./agents";
import { phraseMatches } from "./fuzzy";
import { L, type OutLine, type ShellEnv, err, out, stripQuotes } from "./shell";

/** the canonical hook lifecycle events — the Fifteen Doors */
export const HOOK_EVENTS = [
  "sessionStart",
  "sessionEnd",
  "userPromptSubmit",
  "preToolUse",
  "postToolUse",
  "preEdit",
  "postEdit",
  "preCommit",
  "postCommit",
  "prePush",
  "postPush",
  "onError",
  "onRetry",
  "notification",
  "stop",
] as const;

export interface AgentRun {
  name: string;
  task: string;
  crisp: boolean;
}

export interface SimTask {
  id: number;
  text: string;
  executable: boolean;
  done: boolean;
}

export class AgentVM {
  /** the player's authored cards, injected per-encounter (the Forge roster) */
  roster: PlayerAgent[] = [];
  mcp: Record<string, { command: string; tested: boolean; ok: boolean }> = {};
  hooks: Array<{ event: string; command: string }> = [];
  firedLog: Array<{ event: string; guarded: boolean }> = [];
  plugins: Record<string, { installed: boolean; locked: boolean }> = {
    "contoso-review": { installed: false, locked: false },
    "spec-kit": { installed: false, locked: false },
    "yolo-deployer": { installed: false, locked: false },
  };
  agentRuns: AgentRun[] = [];
  relays: Array<{ from: string; to: string }> = [];
  lastLint: { file: string; ok: boolean } | null = null;
  lastEvalScore = 0;
  evalRan = false;
  tokenBudget: number | null = null;
  lastTokenTotal = 0;
  swarmOk = false;
  tasks: SimTask[] = [];
  gates: Record<string, string> = {};
  canvasOpened: string[] = [];

  /** write a roster card into the fs as the REAL file it represents */
  installPlayerAgent(card: PlayerAgent, env: ShellEnv): void {
    env.fs[`.github/agents/${card.id}.md`] = agentToMarkdown(card);
  }

  installRoster(env: ShellEnv): void {
    for (const c of this.roster) this.installPlayerAgent(c, env);
    if (this.roster.length) env.fs["AGENTS.md"] = rosterManifest(this.roster);
  }

  /** agents known here: roster cards + any .github/agents/*.md file */
  private knownAgents(env: ShellEnv): string[] {
    const fromFs = Object.keys(env.fs)
      .filter((p) => p.startsWith(".github/agents/") && p.endsWith(".md"))
      .map((p) => p.slice(".github/agents/".length, -3));
    return [...new Set([...this.roster.map((a) => a.id), ...fromFs])];
  }

  // ---------- dispatch ----------

  agentCmd(args: string[], env: ShellEnv): OutLine[] {
    const action = args[0];
    switch (action) {
      case "list": {
        const names = this.knownAgents(env);
        return names.length
          ? names.map((n) => {
              const card = this.roster.find((a) => a.id === n);
              return out(
                `${n}\t${card ? `(your card) ${card.description.slice(0, 40)}` : "(repo file)"}`,
              );
            })
          : [
              out(
                "no agents — author one at the Forge, or add .github/agents/<id>.md",
              ),
            ];
      }
      case "lint": {
        const file = args[1];
        if (!file) return [err("usage: agent lint <.github/agents/file.md>")];
        const content = env.fs[file];
        if (content === undefined)
          return [err(`agent lint: ${file}: no such file`)];
        const problems: string[] = [];
        if (!/^---\n/.test(content))
          problems.push("missing frontmatter (--- block)");
        if (!/name:\s*\S/.test(content))
          problems.push("frontmatter needs a name:");
        if (!/description:\s*\S/.test(content))
          problems.push("frontmatter needs a description: (WHEN to use it)");
        const body = content.split("---").slice(2).join("---").trim();
        if (!body) problems.push("empty body — the instructions ARE the agent");
        if (/TODO/.test(content))
          problems.push(
            "TODO placeholders remain — an agent can't run on intentions",
          );
        this.lastLint = { file, ok: !problems.length };
        if (!problems.length)
          return [
            L("ok", `✓ ${file} — valid agent card: frontmatter + scoped body`),
          ];
        return [
          err(`✗ ${file} — ${problems.length} problem(s):`),
          ...problems.map((p) => err(`  · ${p}`)),
        ];
      }
      case "create": {
        const name = args[1];
        if (!name) return [err('usage: agent create <id> --tools "a,b"')];
        const ti = args.indexOf("--tools");
        const tools = ti !== -1 ? stripQuotes(args[ti + 1] ?? "") : "";
        env.fs[`.github/agents/${name}.md`] =
          `---\nname: ${name}\ndescription: TODO — say WHEN to use this agent\n${tools ? `tools: [${tools}]\n` : ""}---\n\nTODO — scoped instructions.`;
        return [
          L("ok", `✓ scaffolded .github/agents/${name}.md`),
          L(
            "sim",
            "(sim) a scaffold isn't an agent yet — edit the TODOs, then agent lint it",
          ),
        ];
      }
      case "run": {
        const name = args[1];
        const task = stripQuotes(args.slice(2).join(" "));
        if (!name || !task) return [err('usage: agent run <id> "<task>"')];
        const known = this.knownAgents(env);
        if (!known.includes(name))
          return [
            err(
              `agent run: no agent '${name}' — agent list to see who's on staff`,
            ),
          ];
        const card = this.roster.find((a) => a.id === name);
        const crisp = card
          ? gradeCard(card, FORGE_BASELINE_RUBRIC).misses.length === 0
          : !(env.fs[`.github/agents/${name}.md`] ?? "").includes("TODO");
        this.agentRuns.push({ name, task, crisp });
        const lines: OutLine[] = [
          L("sim", `[${name}] accepted: "${task}"`),
          crisp
            ? L(
                "ok",
                `[${name}] plan → act → report: done. (a clear description makes a clear worker)`,
              )
            : L(
                "hint",
                `[${name}] …wanders. Its card is vague, so its work is vague. Sharpen the description.`,
              ),
        ];
        // the coding-agent pattern: a task naming an issue produces a PR
        const issueMatch = /issue\s*#?(\d+)/i.exec(task);
        if (issueMatch && env.hub) {
          const repo = Object.values(env.hub.repos)[0];
          const issue = repo?.issues.find(
            (i) => i.n === parseInt(issueMatch[1], 10),
          );
          if (repo && issue) {
            const n = ++repo.seq;
            repo.prs.push({
              n,
              title: `fix: ${issue.title} (by ${name})`,
              head: `agent/${name}-${n}`,
              base: "main",
              author: name,
              approvals: [],
              merged: false,
              closed: false,
              files: ["src/fix.js"],
              diff: [
                "+ // automated fix",
                "+ guard(input)",
                "+ return safe(input)",
              ],
            });
            lines.push(
              L(
                "ok",
                `[${name}] opened PR #${n} for issue #${issue.n} — review it like any human's work`,
              ),
            );
          }
        }
        // handoff relay: "hand off to X" wakes a handoff-listening teammate.
        // Roster cards must OPT IN via the handoff trigger; repo-file agents
        // are always-on services and accept any handoff.
        const relayMatch = /hand(?:\s*off)?\s+to\s+(\S+)/i.exec(task);
        if (relayMatch) {
          const fileListener =
            env.fs[`.github/agents/${relayMatch[1]}.md`] !== undefined &&
            !this.roster.some((a) => a.id === relayMatch[1]);
          const target = fileListener
            ? { id: relayMatch[1] }
            : this.roster.find(
                (a) => a.id === relayMatch[1] && a.triggers.includes("handoff"),
              );
          if (target) {
            this.relays.push({ from: name, to: target.id });
            lines.push(
              L(
                "ok",
                `[${name}] → [${target.id}] task handed off — the relay holds`,
              ),
            );
          } else {
            lines.push(
              L(
                "hint",
                `[${name}] shouted into the void — no agent named '${relayMatch[1]}' listens for handoff`,
              ),
            );
          }
        }
        return lines;
      }
      default:
        return [
          err(
            'agent: list | lint <file> | create <id> --tools "…" | run <id> "<task>"',
          ),
        ];
    }
  }

  mcpCmd(args: string[], env: ShellEnv): OutLine[] {
    const action = args[0];
    switch (action) {
      case "add": {
        const name = args[1];
        const ci = args.indexOf("--command");
        const command = ci !== -1 ? stripQuotes(args[ci + 1] ?? "") : "";
        if (!name || !command)
          return [err('usage: mcp add <name> --command "npx -y <server>"')];
        this.mcp[name] = { command, tested: false, ok: false };
        env.fs["mcp.json"] = JSON.stringify(
          Object.fromEntries(
            Object.entries(this.mcp).map(([k, v]) => [
              k,
              { command: v.command },
            ]),
          ),
        );
        return [
          L("ok", `✓ MCP server '${name}' added to mcp.json`),
          L(
            "sim",
            "(sim) MCP = a USB port for tools: the server declares tools, the agent discovers them",
          ),
        ];
      }
      case "list":
        return Object.keys(this.mcp).length
          ? Object.entries(this.mcp).map(([k, v]) =>
              out(
                `${k}\t${v.command}\t${v.tested ? (v.ok ? "✓ tested" : "✗ failing") : "(untested)"}`,
              ),
            )
          : [
              out(
                'no MCP servers — mcp add <name> --command "npx -y <server>"',
              ),
            ];
      case "test": {
        const s = this.mcp[args[1]];
        if (!s) return [err(`mcp test: no server '${args[1] ?? ""}'`)];
        s.tested = true;
        s.ok = /^(npx|node|uvx)\s/.test(s.command);
        return s.ok
          ? [
              L(
                "ok",
                `✓ '${args[1]}' answered the handshake — tools discovered`,
              ),
              L(
                "sim",
                "(sim) a tested server is a dependable tool belt; an untested one is a rumor",
              ),
            ]
          : [
              err(
                `✗ '${args[1]}' failed: '${s.command}' isn't a runnable server command (npx/node/uvx …)`,
              ),
            ];
      }
      default:
        return [err('mcp: add <name> --command "…" | list | test <name>')];
    }
  }

  hookCmd(args: string[], env: ShellEnv): OutLine[] {
    const action = args[0];
    switch (action) {
      case "add": {
        const event = args[1];
        const command = stripQuotes(args.slice(2).join(" "));
        if (!event || !command)
          return [err('usage: hook add <event> "<command>"')];
        if (!HOOK_EVENTS.includes(event as (typeof HOOK_EVENTS)[number]))
          return [
            err(`hook add: '${event}' is not a lifecycle event`),
            L("hint", `the fifteen doors: ${HOOK_EVENTS.join(", ")}`),
          ];
        this.hooks.push({ event, command });
        env.fs["hooks.json"] = JSON.stringify(this.hooks);
        return [
          L("ok", `✓ hook on ${event}: "${command}" — that door is guarded`),
        ];
      }
      case "list":
        return this.hooks.length
          ? this.hooks.map((h) => out(`${h.event}\t→ ${h.command}`))
          : [
              out(
                `no hooks — fifteen doors, all unguarded (${HOOK_EVENTS.length} events)`,
              ),
            ];
      case "fire": {
        const event = args[1];
        if (
          !event ||
          !HOOK_EVENTS.includes(event as (typeof HOOK_EVENTS)[number])
        )
          return [err(`usage: hook fire <event> — one of the fifteen`)];
        const guard = this.hooks.find((h) => h.event === event);
        this.firedLog.push({ event, guarded: !!guard });
        return guard
          ? [
              L(
                "ok",
                `⚡ ${event} fired → hook ran: "${guard.command}" — CAUGHT at the door`,
              ),
            ]
          : [
              L(
                "hint",
                `⚡ ${event} fired → …sailed straight through. Nobody was guarding that door.`,
              ),
            ];
      }
      default:
        return [err('hook: add <event> "<cmd>" | list | fire <event>')];
    }
  }

  swarmCmd(args: string[], env: ShellEnv): OutLine[] {
    if (args[0] !== "run")
      return [
        err("swarm: run <plan-file>"),
        L(
          "sim",
          '(sim) plan lines: "<agent> -> <file-it-writes>" — one writer per file, ever',
        ),
      ];
    const file = args[1];
    const content = file ? env.fs[file] : undefined;
    if (content === undefined)
      return [err(`swarm run: ${file ?? "<plan>"}: no such file`)];
    const assignments: Array<{ agent: string; writes: string }> = [];
    for (const line of content.split("\n")) {
      const m = /^(\S+)\s*->\s*(\S+)$/.exec(line.trim());
      if (m) assignments.push({ agent: m[1], writes: m[2] });
    }
    if (assignments.length < 2)
      return [
        err(
          "swarm run: a swarm of one is a worker — plan at least two '<agent> -> <file>' lines",
        ),
      ];
    const seen = new Map<string, string>();
    const issues: string[] = [];
    for (const a of assignments) {
      const prior = seen.get(a.writes);
      if (prior && prior !== a.agent)
        issues.push(
          `${prior} and ${a.agent} both write ${a.writes} — they WILL collide`,
        );
      seen.set(a.writes, a.agent);
    }
    const lines: OutLine[] = [
      L("sim", `(sim) swarm: ${assignments.length} panes open —`),
    ];
    for (const a of assignments)
      lines.push(
        out(
          `  ┌─[${a.agent}]─ writing ${a.writes} … ${issues.some((i) => i.includes(a.agent)) ? "⚠" : "done ✓"}`,
        ),
      );
    if (issues.length) {
      this.swarmOk = false;
      return [
        ...lines,
        ...issues.map((i) => err(`✗ ${i}`)),
        L("hint", "give every file exactly ONE writer, then run it again"),
      ];
    }
    this.swarmOk = true;
    lines.push(
      L(
        "ok",
        "✓ swarm complete: fan-out, no collisions, clean join. THAT's orchestration.",
      ),
    );
    return lines;
  }

  evalCmd(args: string[], _env: ShellEnv): OutLine[] {
    if (args[0] !== "run") return [err("eval: run roster")];
    if (args[1] !== "roster")
      return [err("eval run roster — this arena grades YOUR agents")];
    if (this.roster.length < 2)
      return [
        err(
          `eval run: need at least 2 authored agents (you have ${this.roster.length}) — the Forge awaits`,
        ),
      ];
    this.evalRan = true;
    const lines: OutLine[] = [
      out(`BENCHMARK — grading ${this.roster.length} agent card(s):`),
    ];
    let total = 0;
    for (const a of this.roster) {
      const g = gradeCard(a, FORGE_BASELINE_RUBRIC);
      const pct = Math.round((g.score / Math.max(1, g.max)) * 100);
      total += pct;
      lines.push(
        pct >= 80
          ? L(
              "ok",
              `  ✓ ${a.name}: ${pct}% — ${g.misses[0]?.why ?? "clean card"}`,
            )
          : err(`  ✗ ${a.name}: ${pct}% — ${g.misses[0]?.why ?? "needs work"}`),
      );
    }
    // overlap penalty: two agents claiming the same job confuse every router
    for (let i = 0; i < this.roster.length; i++)
      for (let j = i + 1; j < this.roster.length; j++) {
        const a = this.roster[i];
        const b = this.roster[j];
        const overlap = a.description
          .toLowerCase()
          .split(/\s+/)
          .filter(
            (w) => w.length > 4 && phraseMatches(b.description, w),
          ).length;
        if (overlap >= 3) {
          total -= 30;
          lines.push(
            err(
              `  ✗ ${a.name} and ${b.name} describe the SAME job — a router can't choose between them`,
            ),
          );
        }
      }
    this.lastEvalScore = Math.max(0, Math.round(total / this.roster.length));
    lines.push(
      this.lastEvalScore >= 80
        ? L(
            "ok",
            `BENCHMARK SCORE: ${this.lastEvalScore}/100 — a roster worth shipping`,
          )
        : L(
            "hint",
            `BENCHMARK SCORE: ${this.lastEvalScore}/100 — edit the weak cards and run it again`,
          ),
    );
    return lines;
  }

  tokensCmd(args: string[], env: ShellEnv): OutLine[] {
    if (args[0] !== "report") return [err("tokens: report")];
    const files = env.copilot?.contextFiles ?? [];
    const lines: OutLine[] = [out("CONTEXT LEDGER:")];
    let total = 0;
    for (const f of files) {
      const t = Math.ceil((env.fs[f]?.length ?? 0) / 4);
      total += t;
      lines.push(out(`  ${f.padEnd(20)} ~${t} tokens`));
    }
    this.lastTokenTotal = total;
    if (!files.length) lines.push(out("  (context is empty)"));
    if (this.tokenBudget !== null)
      lines.push(
        total <= this.tokenBudget
          ? L(
              "ok",
              `  total ~${total} / budget ${this.tokenBudget} — lean and grounded`,
            )
          : err(
              `  total ~${total} / budget ${this.tokenBudget} — the model is eating filler instead of signal`,
            ),
      );
    else lines.push(out(`  total ~${total} tokens`));
    return lines;
  }

  pluginCmd(args: string[], _env: ShellEnv): OutLine[] {
    const action = args[0];
    switch (action) {
      case "list":
        return Object.entries(this.plugins).map(([k, v]) =>
          out(
            `${k}\t${v.installed ? "installed" : "available"}${v.locked ? "\t🔒 version-locked" : ""}`,
          ),
        );
      case "install": {
        const p = this.plugins[args[1]];
        if (!p) return [err(`no plugin '${args[1] ?? ""}' in the catalog`)];
        if (args[1] === "yolo-deployer")
          return [
            err("✗ refused: 'yolo-deployer' is not on the org's allow-list"),
            L(
              "sim",
              "(sim) a locked-down marketplace isn't bureaucracy — it's the reason prod is still up",
            ),
          ];
        p.installed = true;
        return [L("ok", `✓ installed plugin '${args[1]}'`)];
      }
      case "lock": {
        const p = this.plugins[args[1]];
        if (!p?.installed)
          return [err(`plugin lock: '${args[1] ?? ""}' isn't installed`)];
        p.locked = true;
        return [
          L(
            "ok",
            `✓ '${args[1]}' locked to its reviewed version — upgrades go through review now`,
          ),
        ];
      }
      default:
        return [err("plugin: list | install <name> | lock <name>")];
    }
  }

  gateCmd(args: string[], _env: ShellEnv): OutLine[] {
    const action = args[0];
    if (action === "set") {
      const stage = args[1];
      const rule = stripQuotes(args.slice(2).join(" "));
      const STAGES = ["spec", "build", "review", "ship"];
      if (!stage || !rule)
        return [
          err('usage: gate set <spec|build|review|ship> "<what must be true>"'),
        ];
      if (!STAGES.includes(stage))
        return [
          err(`gate set: the SDLC here has four stages: ${STAGES.join(" → ")}`),
        ];
      this.gates[stage] = rule;
      return [L("ok", `✓ gate on ${stage}: "${rule}"`)];
    }
    if (action === "list") {
      const STAGES = ["spec", "build", "review", "ship"];
      return STAGES.map((s) =>
        this.gates[s]
          ? L("ok", `  ${s.padEnd(7)} ✓ "${this.gates[s]}"`)
          : err(`  ${s.padEnd(7)} ✗ ungated`),
      );
    }
    return [err('gate: set <stage> "<rule>" | list')];
  }

  taskCmd(args: string[], _env: ShellEnv): OutLine[] {
    const action = args[0];
    if (action === "list")
      return this.tasks.length
        ? this.tasks.map((t) =>
            t.done
              ? L("ok", `  [✓] #${t.id} ${t.text}`)
              : t.executable
                ? out(`  [ ] #${t.id} ${t.text} (executable)`)
                : L(
                    "hint",
                    `  [~] #${t.id} ${t.text} (noise — no action possible)`,
                  ),
          )
        : [out("no tasks")];
    if (action === "done") {
      const t = this.tasks.find((x) => x.id === parseInt(args[1], 10));
      if (!t) return [err(`task done: no task #${args[1] ?? "?"}`)];
      if (!t.executable)
        return [
          err(
            `✗ #${t.id} isn't executable — it's a notification cosplaying as work. Archive it in your heart.`,
          ),
        ];
      t.done = true;
      return [L("ok", `✓ #${t.id} done — that one was REAL work`)];
    }
    return [err("task: list | done <id>")];
  }

  canvasCmd(args: string[], _env: ShellEnv): OutLine[] {
    if (args[0] !== "open")
      return [err("canvas: open <name> — try canvas open sdlc-workbench")];
    const name = args[1];
    if (name !== "sdlc-workbench")
      return [
        err(
          `canvas open: no canvas '${name ?? ""}' — the workbench is 'sdlc-workbench'`,
        ),
      ];
    this.canvasOpened.push(name);
    return [
      L("sim", "(sim) ┌─ SDLC WORKBENCH ───────────────────────────┐"),
      out(
        "      │ specs: 2 ready   gates: " +
          Object.keys(this.gates).length +
          "/4 set          │",
      ),
      out(
        `      │ agents: ${this.roster.length} on roster   evals: ${this.evalRan ? "run ✓" : "pending"}        │`,
      ),
      out(
        "      │ tasks: " +
          this.tasks.filter((t) => t.done).length +
          "/" +
          this.tasks.length +
          " done                           │",
      ),
      L("sim", "      └─ one pane of glass over the whole practice ─┘"),
    ];
  }
}
