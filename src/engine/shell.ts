/**
 * The in-game terminal shell: tokenizer, fake filesystem, builtins, and dispatch
 * to the simulated VMs (git / gh). Pure and headless — the UI renders OutLines.
 */

import type { GitVM } from "./gitvm";
import type { HubVM } from "./hubvm";
import type { CopilotVM } from "./copilotvm";
import type { ActionsVM } from "./actionsvm";
import type { EnterpriseVM } from "./entvm";
import type { AgentVM } from "./agentvm";
import { npmTest, todoReword, todoSquash } from "./gitvm-ext";
import { nearest } from "./fuzzy";

/** `gh` subcommand groups owned by the ActionsVM (the rest belong to HubVM) */
const ACTIONS_GROUPS = new Set(["workflow", "run", "env", "release", "pages"]);
/** `gh` subcommand groups owned by the EnterpriseVM */
const ENT_GROUPS = new Set([
  "api",
  "org",
  "webhook",
  "audit",
  "dormant",
  "policy",
  "seats",
  "budget",
  "attest",
  "ent",
  "app",
]);

export type OutKind = "out" | "err" | "ok" | "sim" | "hint" | "sys";
export interface OutLine {
  kind: OutKind;
  text: string;
}

export const L = (kind: OutKind, text: string): OutLine => ({ kind, text });
export const out = (t: string): OutLine => L("out", t);
export const err = (t: string): OutLine => L("err", t);

export interface ShellEnv {
  /** flat fake filesystem: path -> content (the git working tree shares this object) */
  fs: Record<string, string>;
  cwd: string;
  /** every command run in this env, for objectives that check read-only commands */
  history: string[];
  git?: GitVM;
  hub?: HubVM;
  copilot?: CopilotVM;
  actions?: ActionsVM;
  ent?: EnterpriseVM;
  agent?: AgentVM;
}

export function createEnv(cwd = "~/project"): ShellEnv {
  return { fs: {}, cwd, history: [] };
}

/**
 * The single source of command words. The did-you-mean layer suggests from
 * SHELL_COMMANDS; the terminal's live-AI mode routes a first word to the shell
 * only if KNOWN_COMMANDS has it — a dispatch word missing here is silently
 * eaten as AI chat, so every new VM command MUST be registered.
 */
export const SHELL_COMMANDS = [
  "git",
  "gh",
  "ls",
  "cat",
  "echo",
  "touch",
  "rm",
  "pwd",
  "help",
  "hint",
  "clear",
  "prompt",
  "context",
  "instructions",
  "npm",
  "diagnose",
  "reword",
  "squash",
  "accuse",
  "sh",
  "agent",
  "mcp",
  "hook",
  "swarm",
  "eval",
  "tokens",
  "plugin",
  "gate",
  "task",
  "canvas",
] as const;

/** slash-commands and easter eggs — valid input, never suggested for typos */
const EXTRA_COMMANDS = [
  "/tests",
  "/explain",
  "/fix",
  "vim",
  "vi",
  "emacs",
  "nano",
  "sl",
  "sudo",
  "xyzzy",
] as const;

export const KNOWN_COMMANDS: ReadonlySet<string> = new Set([
  ...SHELL_COMMANDS,
  ...EXTRA_COMMANDS,
]);

/** Tokenize respecting double and single quotes. */
export function tokenize(raw: string): string[] {
  const toks: string[] = [];
  let cur = "";
  let quote: '"' | "'" | null = null;
  for (const ch of raw.trim()) {
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur) {
        toks.push(cur);
        cur = "";
      }
    } else {
      cur += ch;
    }
  }
  if (cur) toks.push(cur);
  return toks;
}

function lsLines(env: ShellEnv, prefix?: string): OutLine[] {
  let names = Object.keys(env.fs).sort();
  if (prefix) {
    const dir = prefix.endsWith("/") ? prefix : prefix + "/";
    names = names.filter((n) => n === prefix || n.startsWith(dir));
    if (!names.length) return [err(`ls: ${prefix}: No such file or directory`)];
  }
  if (!names.length) return [out("(empty directory)")];
  return [out(names.join("  "))];
}

export function runShell(env: ShellEnv, raw: string): OutLine[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  env.history.push(trimmed);

  // echo redirection: echo "text" > file / >> file
  const redir = trimmed.match(/^echo\s+(.*?)\s*(>>?)\s*(\S+)$/);
  if (redir) {
    const content = stripQuotes(redir[1]);
    const path = redir[3];
    env.fs[path] =
      redir[2] === ">>"
        ? (env.fs[path] ?? "") + (env.fs[path] ? "\n" : "") + content
        : content;
    return [];
  }

  const toks = tokenize(trimmed);
  const cmd = toks[0].toLowerCase();
  const rest = toks.slice(1);

  // easter eggs: never errors (no attack fuel), always a small reward for curiosity
  const egg = easterEgg(trimmed.toLowerCase(), cmd, rest);
  if (egg) return egg;

  switch (cmd) {
    case "ls":
      return lsLines(env, rest[0]);
    case "pwd":
      return [out(env.cwd)];
    case "cat": {
      if (!rest[0]) return [err("cat: missing file name")];
      const c = env.fs[rest[0]];
      return c === undefined
        ? [err(`cat: ${rest[0]}: No such file or directory`)]
        : c.split("\n").map(out);
    }
    case "touch": {
      if (!rest[0]) return [err("touch: missing file name")];
      if (env.fs[rest[0]] === undefined) env.fs[rest[0]] = "";
      return [];
    }
    case "rm": {
      if (!rest[0]) return [err("rm: missing file name")];
      if (env.fs[rest[0]] === undefined)
        return [err(`rm: ${rest[0]}: No such file`)];
      delete env.fs[rest[0]];
      return [];
    }
    case "echo":
      return [out(rest.map(stripQuotes).join(" "))];
    case "help":
      return [
        L(
          "sys",
          'shell: ls, cat <f>, echo "text" > <f>, touch <f>, rm <f>, pwd, clear',
        ),
        L("sys", "game:  hint (nudge on the current objective), help"),
        L(
          "sys",
          "tools: git …, gh …  — the real commands you are here to learn",
        ),
      ];
    case "git":
      if (!env.git) return [err("git: not available in this encounter")];
      return env.git.run(rest, env);
    case "gh":
      if (rest[0] === "copilot" && env.copilot)
        return env.copilot.run(rest.slice(1), env);
      // Actions/Enterprise groups route to their VMs; the rest is HubVM turf
      if (ACTIONS_GROUPS.has(rest[0]) && env.actions)
        return env.actions.run(rest, env);
      if (ENT_GROUPS.has(rest[0]) && env.ent) return env.ent.run(rest, env);
      if (!env.hub) return [err("gh: not available in this encounter")];
      return env.hub.run(rest, env);
    case "npm": {
      if (rest[0] !== "test")
        return [
          L(
            "sim",
            "(sim) only `npm test` matters in a fight — the rest is setup noise",
          ),
        ];
      if (!env.git) return [err("npm: no project here")];
      return npmTest(env.git, env);
    }
    case "diagnose":
      if (!env.actions)
        return [err("diagnose: not available in this encounter")];
      return env.actions.diagnose(rest);
    case "reword":
      if (!env.git) return [err("reword: not available in this encounter")];
      return todoReword(env.git, rest);
    case "squash":
      if (!env.git) return [err("squash: not available in this encounter")];
      return todoSquash(env.git, rest);
    case "accuse":
      if (!env.ent) return [err("accuse: not available in this encounter")];
      return env.ent.accuse(rest);
    case "agent":
      if (!env.agent) return [err("agent: not available in this encounter")];
      return env.agent.agentCmd(rest, env);
    case "mcp":
      if (!env.agent) return [err("mcp: not available in this encounter")];
      return env.agent.mcpCmd(rest, env);
    case "hook":
      if (!env.agent) return [err("hook: not available in this encounter")];
      return env.agent.hookCmd(rest, env);
    case "swarm":
      if (!env.agent) return [err("swarm: not available in this encounter")];
      return env.agent.swarmCmd(rest, env);
    case "eval":
      if (!env.agent) return [err("eval: not available in this encounter")];
      return env.agent.evalCmd(rest, env);
    case "tokens":
      if (!env.agent) return [err("tokens: not available in this encounter")];
      return env.agent.tokensCmd(rest, env);
    case "plugin":
      if (!env.agent) return [err("plugin: not available in this encounter")];
      return env.agent.pluginCmd(rest, env);
    case "gate":
      if (!env.agent) return [err("gate: not available in this encounter")];
      return env.agent.gateCmd(rest, env);
    case "task":
      if (!env.agent) return [err("task: not available in this encounter")];
      return env.agent.taskCmd(rest, env);
    case "canvas":
      if (!env.agent) return [err("canvas: not available in this encounter")];
      return env.agent.canvasCmd(rest, env);
    case "sh": {
      // run a script file: each non-comment line goes back through the shell
      const file = rest[0];
      if (!file) return [err("usage: sh <script-file>")];
      const content = env.fs[file];
      if (content === undefined) return [err(`sh: ${file}: No such file`)];
      const lines: OutLine[] = [L("sim", `(sim) running ${file} —`)];
      for (const line of content.split("\n")) {
        const t = line.trim();
        if (!t || t.startsWith("#")) continue;
        if (t.startsWith("sh ")) {
          lines.push(err("sh: no nested scripts in this simulation"));
          continue;
        }
        lines.push(out(`  $ ${t}`));
        lines.push(...runShell(env, t));
      }
      return lines;
    }
    case "prompt":
    case "context":
    case "instructions":
    case "/tests":
    case "/explain":
    case "/fix":
      if (!env.copilot) return [err(`${cmd}: not available in this encounter`)];
      return env.copilot.run(toks, env);
    default: {
      // typos are met with a suggestion, not a punishment — the enemy never
      // profits from a misspelling (hint lines don't feed the error streak)
      const guess = nearest(cmd, [...SHELL_COMMANDS]);
      if (guess)
        return [
          L("hint", `'${cmd}' isn't a command — did you mean '${guess}'?`),
        ];
      return [err(`${cmd}: command not found — try 'help'`)];
    }
  }
}

/** hidden delights for the curious — every classic gets an answer, never an error */
function easterEgg(
  lower: string,
  cmd: string,
  rest: string[],
): OutLine[] | null {
  if (cmd === "vim" || cmd === "vi")
    return [
      L("sys", "(vim opens. somewhere, a distant scream.)"),
      L(
        "sys",
        "(just kidding — no vim in here. for the record, :q! was the way out. it always was.)",
      ),
    ];
  if (cmd === "emacs")
    return [
      L(
        "sys",
        "(emacs begins loading… still loading… your enemies grow old and wise. try a smaller editor.)",
      ),
    ];
  if (cmd === "nano")
    return [
      L("sys", "(nano: humble. dependable. always there for you. respect.)"),
    ];
  if (cmd === "sl")
    return [
      out("      ====        ________"),
      out("  _D _|  |_______/        \\__I_I_____=="),
      out("   |(_)---  |   H\\________/ |   |   =|___ ___|"),
      L("sys", "(you meant 'ls'. the tiny train forgives you.)"),
    ];
  if (cmd === "sudo") {
    if (rest.join(" ").toLowerCase().includes("make me a sandwich"))
      return [out("okay.")];
    return [
      L("sys", "sudo: you have no power here. judgment, not privileges."),
    ];
  }
  if (cmd === "xyzzy")
    return [
      L(
        "sys",
        "(nothing happens. somewhere, a cave adventurer nods in respect.)",
      ),
    ];
  if (lower.startsWith("git blame"))
    return [
      out('9e4f1a2 (you, 3 weeks ago)  "TODO: temporary fix, do not ship"'),
      L(
        "sim",
        "(sim) git blame shows who last touched each line. it is always you. that is the lesson.",
      ),
    ];
  if (lower === "gh octocat")
    return [
      L("sys", "(the Octocat appears, winks eight times, and vanishes.)"),
    ];
  return null;
}

export function stripQuotes(s: string): string {
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  )
    return s.slice(1, -1);
  return s;
}
