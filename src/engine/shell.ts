/**
 * The in-game terminal shell: tokenizer, fake filesystem, builtins, and dispatch
 * to the simulated VMs (git / gh). Pure and headless — the UI renders OutLines.
 */

import type { GitVM } from "./gitvm";
import type { HubVM } from "./hubvm";
import type { CopilotVM } from "./copilotvm";
import { nearest } from "./fuzzy";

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
}

export function createEnv(cwd = "~/project"): ShellEnv {
  return { fs: {}, cwd, history: [] };
}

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

function lsLines(env: ShellEnv): OutLine[] {
  const names = Object.keys(env.fs).sort();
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

  switch (cmd) {
    case "ls":
      return lsLines(env);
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
      if (!env.hub) return [err("gh: not available in this encounter")];
      return env.hub.run(rest, env);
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
      const known = ["git", "gh", "ls", "cat", "echo", "touch", "rm", "pwd", "help", "hint", "clear", "prompt", "context", "instructions"];
      const guess = nearest(cmd, known);
      if (guess) return [L("hint", `'${cmd}' isn't a command — did you mean '${guess}'?`)];
      return [err(`${cmd}: command not found — try 'help'`)];
    }
  }
}

export function stripQuotes(s: string): string {
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  )
    return s.slice(1, -1);
  return s;
}
