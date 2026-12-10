/**
 * Content registry — the single source of truth the game AND the validation
 * tests import. A validator that checks a mirrored list masks the exact bug it
 * exists to catch, so everything here is the real registry.
 */

import type { EncounterDef } from "../../engine/encounter";
import type { LevelData } from "../../engine/types";
import { parseLevel } from "../../engine/tilemap";
import { bfsPath } from "../../engine/physics";
import { COMMONS_ENCOUNTERS, COMMONS_LEVELS } from "./commons";
import { HUB_ENCOUNTERS, HUB_LEVELS } from "./hub";
import { OCTOTOWER_ENCOUNTERS, OCTOTOWER_LEVELS } from "./octotower";
import { VERSIONIA_ENCOUNTERS, VERSIONIA_LEVELS } from "./versionia";

export interface WorldMeta {
  id: string;
  name: string;
  badge: string;
  blurb: string;
  levels: string[];
  /** mastery needed (once each) to unlock this world's GUI panel */
  guiRequires: string[];
  /** GUI panel buttons: label -> command template typed into the terminal */
  guiButtons: [string, string][];
}

export const WORLDS: WorldMeta[] = [
  {
    id: "versionia",
    name: "Versionia",
    badge: "⌥",
    blurb: "The Git District — commits, branches, merges, remotes.",
    levels: ["v1", "v2", "v3", "v4", "v5"],
    guiRequires: [
      "git status",
      "git add",
      "git commit",
      "git switch",
      "git merge",
      "git push",
    ],
    guiButtons: [
      ["STATUS", "git status"],
      ["STAGE ALL", "git add ."],
      ["COMMIT", 'git commit -m ""'],
      ["BRANCH", "git switch -c "],
      ["MERGE", "git merge "],
      ["LOG", "git log --oneline"],
      ["PUSH", "git push"],
      ["PULL", "git pull"],
    ],
  },
  {
    id: "octotower",
    name: "Octo Tower",
    badge: "♜",
    blurb: "Admin Heights — repos, roles, protection, security posture.",
    levels: ["o1", "o2", "o3", "o4"],
    guiRequires: [
      "gh repo create",
      "gh collab add",
      "gh protect",
      "gh pr review",
      "gh pr merge",
    ],
    guiButtons: [
      ["NEW REPO", "gh repo create  --private"],
      ["VIEW", "gh repo view "],
      ["ADD COLLAB", "gh collab add  --role write -R "],
      ["PROTECT", "gh protect main --require-reviews 1 --block-force-push -R "],
      ["REVIEW", "gh pr review 1 --approve --as mona -R "],
      ["MERGE PR", "gh pr merge 1 -R "],
      ["AUDIT", "gh security audit -R "],
    ],
  },
  {
    id: "commons",
    name: "Copilot Commons",
    badge: "✦",
    blurb: "Pair with the machine — prompts, context, instructions, review.",
    levels: ["c1", "c2", "c3", "c4"],
    guiRequires: ["gh copilot explain", "prompt", "context add", "/tests"],
    guiButtons: [
      ["EXPLAIN", 'gh copilot explain ""'],
      ["SUGGEST", 'gh copilot suggest ""'],
      ["PROMPT", 'prompt ""'],
      ["CONTEXT", "context add "],
      ["INSTRUCT", 'instructions set ""'],
      ["/TESTS", "/tests "],
      ["/EXPLAIN", "/explain "],
    ],
  },
];

/** Locked world shown on the street — content lands later. */
export const COMING_SOON = {
  id: "actions",
  name: "Actions Foundry",
  blurb: "CI/CD pipelines, workflows, runners — COMING SOON.",
};

export const ALL_LEVELS: Record<string, LevelData> = Object.fromEntries(
  [
    ...HUB_LEVELS,
    ...VERSIONIA_LEVELS,
    ...OCTOTOWER_LEVELS,
    ...COMMONS_LEVELS,
  ].map((l) => [l.id, l]),
);

export const ALL_ENCOUNTERS: Record<string, EncounterDef> = Object.fromEntries(
  [
    ...HUB_ENCOUNTERS,
    ...VERSIONIA_ENCOUNTERS,
    ...OCTOTOWER_ENCOUNTERS,
    ...COMMONS_ENCOUNTERS,
  ].map((e) => [e.id, e]),
);

/** bot sprite kinds the renderer knows — door targets the UI knows */
export const BOT_KINDS = [
  "buggle",
  "glitch",
  "camby",
  "golemite",
  "mistbot",
  "slopling",
];
export const DOOR_TARGETS = [
  "home",
  "street",
  "trophies",
  "bench",
  "actions",
  ...WORLDS.map((w) => w.id),
];

export function worldOf(id: string): WorldMeta | undefined {
  return WORLDS.find((w) => w.id === id);
}

/**
 * Content-graph validation, used by tests and callable from a debug console.
 * Returns a list of problems; empty = valid.
 */
export function validateContent(): string[] {
  const problems: string[] = [];
  for (const w of WORLDS) {
    for (const lid of w.levels) if (!ALL_LEVELS[lid]) problems.push(`world ${w.id}: missing level ${lid}`);
  }
  for (const level of Object.values(ALL_LEVELS)) {
    let parsed;
    try {
      parsed = parseLevel(level);
    } catch (e) {
      problems.push(`level ${level.id}: ${(e as Error).message}`);
      continue;
    }
    const exits = parsed.entities.filter((e) => e.spec.kind === "exit");
    const doors = parsed.entities.filter((e) => e.spec.kind === "door");
    if (!exits.length && !doors.length) problems.push(`level ${level.id}: no exit or door`);
    for (const e of parsed.entities) {
      if (e.spec.kind === "encounter" && !ALL_ENCOUNTERS[e.spec.encounterId])
        problems.push(`level ${level.id}: unknown encounter '${e.spec.encounterId}'`);
      if (e.spec.kind === "bot" && !BOT_KINDS.includes(e.spec.bot))
        problems.push(`level ${level.id}: unknown bot kind '${e.spec.bot}'`);
      if (e.spec.kind === "door" && !DOOR_TARGETS.includes(e.spec.target))
        problems.push(`level ${level.id}: unknown door target '${e.spec.target}'`);
      // every entity must be reachable from spawn once all lessons are cleared
      if (e.spec.kind !== "bot") {
        const reach = bfsPath(parsed, parsed.spawn, (tx, ty) => tx === e.tx && ty === e.ty, true);
        if (!reach) problems.push(`level ${level.id}: ${e.spec.kind} at ${e.tx},${e.ty} unreachable`);
      }
    }
    // soft-lock proof: with gates open, the way out exists
    const ends = [...exits, ...doors.filter((d) => !(d.spec as { locked?: boolean }).locked)];
    if (ends.length) {
      const out = bfsPath(parsed, parsed.spawn, (tx, ty) => ends.some((e) => e.tx === tx && e.ty === ty), true);
      if (!out) problems.push(`level ${level.id}: no path from spawn to any exit/door`);
    }
    // lessons-unskippable proof: in a level with encounters, closed gates must seal the exit
    if (parsed.entities.some((e) => e.spec.kind === "encounter") && exits.length) {
      const sneak = bfsPath(parsed, parsed.spawn, (tx, ty) => exits.some((e) => e.tx === tx && e.ty === ty), false);
      if (sneak) problems.push(`level ${level.id}: exit reachable WITHOUT clearing the gates — lessons skippable`);
    }
  }
  for (const enc of Object.values(ALL_ENCOUNTERS)) {
    if (!enc.objectives.length) problems.push(`encounter ${enc.id}: no objectives`);
    if (!enc.solution.length) problems.push(`encounter ${enc.id}: no solution script`);
    for (const o of enc.objectives) {
      if (!o.hints.length) problems.push(`encounter ${enc.id}/${o.id}: no hints`);
      if (o.xp <= 0) problems.push(`encounter ${enc.id}/${o.id}: no xp`);
    }
    const placed = Object.values(ALL_LEVELS).some((l) =>
      Object.values(l.legend).some((s) => s.kind === "encounter" && s.encounterId === enc.id),
    );
    if (!placed) problems.push(`encounter ${enc.id}: not placed in any level`);
  }
  return problems;
}
