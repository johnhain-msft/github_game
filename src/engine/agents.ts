/**
 * Player-authored agent & skill cards — the Agent Forge's data model.
 * Cards mirror the REAL GitHub Copilot customization formats
 * (.github/agents/<id>.md frontmatter + body, skill files, AGENTS.md), so
 * building one in-game teaches the file you'd write at work. Pure: no DOM,
 * no save mutations (those live in progress.ts).
 */

import type { RubricItem } from "./copilotvm";
import { phraseMatches } from "./fuzzy";

export type ModuleId =
  "follow" | "fetch" | "scout" | "greet" | "patrol" | "tidy";

/** overworld behavior modules a deployed agent can run — deterministic, offline */
export const MODULES: Record<
  ModuleId,
  { name: string; desc: string; shipped: boolean }
> = {
  follow: {
    name: "Follow",
    desc: "trots at your heel through town",
    shipped: true,
  },
  fetch: {
    name: "Fetch",
    desc: "collects nearby coins it can reach (coins only — never your lessons)",
    shipped: true,
  },
  scout: {
    name: "Scout",
    desc: "runs ahead to your quest beacon and pings it",
    shipped: true,
  },
  greet: {
    name: "Greet",
    desc: "says hello to townsfolk as you pass",
    shipped: true,
  },
  patrol: {
    name: "Patrol",
    desc: "sweeps an area and warns of Syndicate bots",
    shipped: true,
  },
  tidy: {
    name: "Tidy",
    desc: "dusts your room's decor, sparkling with pride",
    shipped: true,
  },
};

export type TriggerId = "fight-start" | "handoff" | "on-pr";

export const TRIGGERS: Record<TriggerId, string> = {
  "fight-start": "runs its tools at the start of every fight",
  handoff: "waits for another agent to hand it a task",
  "on-pr": "wakes when a pull request opens",
};

/** Mirrors a real .github/agents/<id>.md: frontmatter + instruction body. */
export interface PlayerAgent {
  id: string;
  name: string;
  /** WHEN should this agent be picked — the real format's `description` */
  description: string;
  /** the markdown body: scoped instructions */
  instructions: string;
  /** names of the player's crafted skills / forged macros it may run */
  tools: string[];
  triggers: TriggerId[];
  /** equipped overworld behavior (null = lab/combat-only agent) */
  module: ModuleId | null;
  /** companion chassis color (index into the jacket palette) */
  palette?: number;
  /** provenance when promoted from a macro */
  fromMacro?: string;
  createdISO: string;
}

/** Mirrors a real skill file: frontmatter description + prompt body. */
export interface PlayerSkillCard {
  id: string;
  name: string;
  description: string;
  prompt: string;
  commands: string[];
}

export function slug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32) || "agent"
  );
}

// ---------- the real file formats (shown live in the Forge) ----------

export function agentToMarkdown(a: PlayerAgent): string {
  return [
    "---",
    `name: ${a.name}`,
    `description: ${a.description}`,
    ...(a.tools.length ? [`tools: [${a.tools.join(", ")}]`] : []),
    ...(a.triggers.length ? [`triggers: [${a.triggers.join(", ")}]`] : []),
    "---",
    "",
    a.instructions,
  ].join("\n");
}

export function skillToMarkdown(s: PlayerSkillCard): string {
  return [
    "---",
    `name: ${s.name}`,
    `description: ${s.description}`,
    "---",
    "",
    s.prompt,
    ...(s.commands.length ? ["", "```", ...s.commands, "```"] : []),
  ].join("\n");
}

/** AGENTS.md — the roster manifest (one line per agent, like the real file) */
export function rosterManifest(agents: PlayerAgent[]): string {
  return [
    "# AGENTS.md",
    "",
    ...agents.map((a) => `- **${a.name}** (${a.id}) — ${a.description}`),
  ].join("\n");
}

// ---------- offline quality grading ----------

export interface CardRubric {
  fields: Array<{
    field: "name" | "description" | "instructions";
    items: RubricItem[];
  }>;
  /** "clear description" — a when-to-use needs at least this many words */
  minDescriptionWords?: number;
  /** "scoped instructions" — not a novel */
  maxInstructionWords?: number;
  requireTool?: boolean;
  requireTrigger?: TriggerId;
}

export interface CardGrade {
  score: number;
  max: number;
  misses: Array<{ key: string; why: string }>;
}

const words = (s: string): number =>
  s.trim().split(/\s+/).filter(Boolean).length;

export function gradeCard(a: PlayerAgent, r: CardRubric): CardGrade {
  let score = 0;
  let max = 0;
  const misses: CardGrade["misses"] = [];
  for (const f of r.fields) {
    const text = a[f.field];
    for (const item of f.items) {
      max++;
      if (item.any.some((x) => phraseMatches(text, x))) score++;
      else misses.push({ key: item.key, why: item.why });
    }
  }
  if (r.minDescriptionWords) {
    max++;
    if (words(a.description) >= r.minDescriptionWords) score++;
    else
      misses.push({
        key: "clear description",
        why: `say WHEN to use it — at least ${r.minDescriptionWords} words`,
      });
  }
  if (r.maxInstructionWords) {
    max++;
    const n = words(a.instructions);
    if (n > 0 && n <= r.maxInstructionWords) score++;
    else
      misses.push({
        key: "scoped instructions",
        why:
          n === 0
            ? "the body is empty — what should it DO?"
            : `keep it scoped: under ${r.maxInstructionWords} words. One job, done well`,
      });
  }
  if (r.requireTool) {
    max++;
    if (a.tools.length) score++;
    else
      misses.push({
        key: "a tool",
        why: "an agent with no tools can only watch — grant it a skill or macro",
      });
  }
  if (r.requireTrigger) {
    max++;
    if (a.triggers.includes(r.requireTrigger)) score++;
    else
      misses.push({
        key: `trigger: ${r.requireTrigger}`,
        why: `it needs the '${r.requireTrigger}' trigger to wake at the right moment`,
      });
  }
  return { score, max, misses };
}

/** The Forge's live quality meter — what every decent agent card has. */
export const FORGE_BASELINE_RUBRIC: CardRubric = {
  fields: [
    {
      field: "description",
      items: [
        {
          key: "one job",
          any: [
            "when",
            "use this",
            "runs",
            "handles",
            "reviews",
            "collects",
            "watches",
            "fixes",
            "scouts",
            "greets",
            "fetches",
            "guards",
            "deploys",
            "tests",
            "commits",
          ],
          why: "describe the JOB: 'Reviews staged changes…', 'Collects coins…' — verbs, not vibes",
        },
      ],
    },
  ],
  minDescriptionWords: 4,
  maxInstructionWords: 80,
};
