/**
 * CopilotVM — teaches working *with* an AI assistant: prompt crafting (scored by a
 * rubric with actionable feedback), context management, custom instructions, and
 * slash commands. Responses are canned and marked (sim) — the lesson is the input
 * side: what you give the tool determines what you get back.
 */

import { L, type OutLine, type ShellEnv, err, out, stripQuotes } from "./shell";
import { phraseMatches } from "./fuzzy";

export interface RubricItem {
  key: string;
  /** case-insensitive substrings, any of which satisfies the item */
  any: string[];
  /** feedback shown when missing */
  why: string;
}

export interface Rubric {
  items: RubricItem[];
  /** how many items must hit */
  need: number;
  /** files that must be in context before the prompt counts */
  needContext?: string[];
  /** instructions must be set and mention one of these */
  needInstructions?: string[];
}

export class CopilotVM {
  contextFiles: string[] = [];
  instructions = "";
  rubric: Rubric | null = null;
  lastScore = 0;
  lastHits: string[] = [];
  bestScore = 0;
  promptPassed = false;
  /** how many prompt duels have been won (setRubric opens the next one) */
  duelsWon = 0;
  usedSlash: Record<string, number> = {};
  explained: string[] = [];
  suggested: string[] = [];

  setRubric(r: Rubric): void {
    this.rubric = r;
    this.lastScore = 0;
    this.bestScore = 0;
    this.promptPassed = false;
  }

  run(args: string[], env: ShellEnv): OutLine[] {
    const cmd = args[0];
    switch (cmd) {
      case "explain": {
        const target = stripQuotes(args.slice(1).join(" "));
        if (!target) return [err('usage: gh copilot explain "<command>"')];
        this.explained.push(target);
        return [L("sim", "(sim) Copilot explains:"), out(explainFor(target))];
      }
      case "suggest": {
        const task = stripQuotes(args.slice(1).join(" "));
        if (!task)
          return [err('usage: gh copilot suggest "<what you want to do>"')];
        this.suggested.push(task);
        return [
          L("sim", "(sim) Copilot suggests:"),
          L("ok", `  $ ${suggestFor(task)}`),
          out(
            "  (a suggestion is a draft, not an order — read it before you run it)",
          ),
        ];
      }
      case "prompt":
        return this.scorePrompt(stripQuotes(args.slice(1).join(" ")));
      case "context":
        return this.contextCmd(args.slice(1), env);
      case "instructions":
        return this.instructionsCmd(args.slice(1));
      case "/tests":
      case "/explain":
      case "/fix": {
        this.usedSlash[cmd] = (this.usedSlash[cmd] ?? 0) + 1;
        const target = args[1] ?? this.contextFiles[0];
        if (!target)
          return [
            err(
              `${cmd}: give it a file (${cmd} <file>) or add one to context first`,
            ),
          ];
        if (!this.contextFiles.includes(target) && env.fs[target] === undefined)
          return [
            err(`${cmd}: '${target}' is not in context and not a file here`),
          ];
        return [
          L("sim", `(sim) Copilot ${cmd} on ${target}:`),
          out(slashFor(cmd, target)),
        ];
      }
      default:
        return [
          err(
            'copilot sim: prompt "...", context add|list, instructions set "...", /tests /explain /fix, gh copilot explain|suggest',
          ),
        ];
    }
  }

  private contextCmd(args: string[], env: ShellEnv): OutLine[] {
    if (args[0] === "add") {
      const f = args[1];
      if (!f) return [err("usage: context add <file>")];
      if (env.fs[f] === undefined)
        return [err(`context: '${f}' — no such file (ls to see what's here)`)];
      if (!this.contextFiles.includes(f)) this.contextFiles.push(f);
      return [
        L(
          "ok",
          `✓ ${f} added to Copilot's context (${this.contextFiles.length} file(s))`,
        ),
      ];
    }
    if (args[0] === "clear") {
      this.contextFiles = [];
      return [out("context cleared")];
    }
    return this.contextFiles.length
      ? [out("in context: " + this.contextFiles.join(", "))]
      : [out("context is empty — Copilot only knows what you show it")];
  }

  private instructionsCmd(args: string[]): OutLine[] {
    if (args[0] === "set") {
      const text = stripQuotes(args.slice(1).join(" "));
      if (!text)
        return [
          err(
            'usage: instructions set "always use TypeScript; prefer small functions"',
          ),
        ];
      this.instructions = text;
      return [
        L(
          "ok",
          "✓ custom instructions saved — they now ride along with every prompt",
        ),
      ];
    }
    return [
      out(
        this.instructions
          ? `instructions: ${this.instructions}`
          : "no custom instructions set",
      ),
    ];
  }

  private scorePrompt(text: string): OutLine[] {
    if (!text) return [err('usage: prompt "<your prompt to the AI>"')];
    const r = this.rubric;
    if (!r)
      return [L("sim", "(sim) no active prompt duel here — explore the level")];
    const lines: OutLine[] = [];
    if (r.needContext?.length) {
      const missing = r.needContext.filter(
        (f) => !this.contextFiles.includes(f),
      );
      if (missing.length)
        return [
          err(`the AI shrugs — it can't see ${missing.join(", ")}.`),
          L("hint", `add the file(s) first: context add ${missing[0]}`),
        ];
    }
    if (r.needInstructions?.length) {
      const insOk = r.needInstructions.some((k) =>
        this.instructions.toLowerCase().includes(k.toLowerCase()),
      );
      if (!insOk)
        return [
          err(
            "the AI keeps ignoring house style — set custom instructions first.",
          ),
          L(
            "hint",
            'instructions set "..." (mention the team conventions the sign described)',
          ),
        ];
    }
    const hits: string[] = [];
    const misses: RubricItem[] = [];
    for (const item of r.items) {
      // lenient: substrings, typos within edit distance 1, loose punctuation
      if (item.any.some((a) => phraseMatches(text, a))) hits.push(item.key);
      else misses.push(item);
    }
    this.lastScore = hits.length;
    this.lastHits = hits;
    this.bestScore = Math.max(this.bestScore, hits.length);
    lines.push(
      out(
        `prompt strength: ${hits.length}/${r.need} ${"▰".repeat(hits.length)}${"▱".repeat(Math.max(0, r.need - hits.length))}`,
      ),
    );
    if (hits.length >= r.need) {
      if (!this.promptPassed) this.duelsWon++;
      this.promptPassed = true;
      lines.push(
        L(
          "ok",
          "the AI locks on — crisp, grounded answer incoming. Direct hit!",
        ),
      );
    } else {
      for (const m of misses.slice(0, 2))
        lines.push(L("hint", `missing ${m.key}: ${m.why}`));
      lines.push(out("refine it and prompt again — iteration is the skill."));
    }
    return lines;
  }
}

function explainFor(target: string): string {
  const t = target.toLowerCase();
  if (t.includes("rebase"))
    return "  git rebase replays your commits on top of another branch — same changes, straighter history.";
  if (t.includes("cherry-pick"))
    return "  git cherry-pick copies one existing commit onto your current branch.";
  if (t.includes("push"))
    return "  git push uploads your local commits to the remote so others can see them.";
  if (t.includes("merge"))
    return "  git merge combines another branch's history into your current branch.";
  if (t.includes("fork"))
    return "  a fork is your own copy of someone else's repository, for proposing changes via PRs.";
  return "  it runs the thing you asked about — try a more specific command for a sharper answer.";
}

function suggestFor(task: string): string {
  const t = task.toLowerCase();
  if (t.includes("undo") && t.includes("commit")) return "git revert HEAD";
  if (t.includes("branch")) return "git switch -c feature/my-change";
  if (t.includes("stage") || t.includes("add")) return "git add .";
  if (t.includes("history") || t.includes("log")) return "git log --oneline";
  return "git status";
}

function slashFor(cmd: string, target: string): string {
  if (cmd === "/tests")
    return `  generated ${target.replace(/\.\w+$/, "")}.test — 4 cases incl. the empty-input edge. Review before trusting.`;
  if (cmd === "/fix")
    return `  proposed a fix for the off-by-one in ${target} — diff shown for review, not auto-applied.`;
  return `  ${target}: walks the file top-down and explains each block in plain language.`;
}
