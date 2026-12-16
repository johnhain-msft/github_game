/**
 * Content registry — the single source of truth the game AND the validation
 * tests import. A validator that checks a mirrored list masks the exact bug it
 * exists to catch, so everything here is the real registry.
 */

import type { EncounterDef } from "../../engine/encounter";
import type { LevelData } from "../../engine/types";
import { parseLevel } from "../../engine/tilemap";
import { bfsPath } from "../../engine/physics";
import { ACADEMY_ENCOUNTERS, ACADEMY_LEVELS } from "./academy";
import { CITADEL_ENCOUNTERS, CITADEL_LEVELS } from "./citadel";
import { COMMONS_ENCOUNTERS, COMMONS_LEVELS } from "./commons";
import { FOUNDRY_ENCOUNTERS, FOUNDRY_LEVELS } from "./foundry";
import { HUB_ENCOUNTERS, HUB_LEVELS } from "./hub";
import { OCTOTOWER_ENCOUNTERS, OCTOTOWER_LEVELS } from "./octotower";
import { SPIRE_ENCOUNTERS, SPIRE_LEVELS } from "./spire";
import { VERSIONIA_ENCOUNTERS, VERSIONIA_LEVELS } from "./versionia";

export interface WorldMeta {
  id: string;
  name: string;
  badge: string;
  blurb: string;
  levels: string[];
  /** story act this district belongs to (default 1); endings fire per act */
  act?: number;
  /** this district's encounters converse with the live Copilot — offline it is mist-sealed */
  aiGraded?: boolean;
  /** optional bonus levels, unlocked by clearing the district (not required for the clear) */
  vaults?: string[];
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
    aiGraded: true,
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
  {
    id: "foundry",
    name: "The Foundry",
    badge: "⚙",
    blurb:
      "The shipping district — tags, history surgery, pipelines, gated deploys.",
    act: 2,
    levels: ["f1", "f2", "f3", "f4", "f5", "f6"],
    guiRequires: [
      "git tag",
      "git bisect",
      "git rebase -i",
      "gh run view",
      "gh release create",
      "gh workflow run",
    ],
    guiButtons: [
      ["TAG", 'git tag -a  -m ""'],
      ["BISECT", "git bisect start"],
      ["TODO", "git rebase -i HEAD~3"],
      ["RUNS", "gh run list"],
      ["LOGS", "gh run view  --log-failed"],
      ["RELEASE", 'gh release create  --notes ""'],
      ["DEPLOY", 'gh issue comment 1 --body "/deploy staging" -R '],
    ],
  },
  {
    id: "spire",
    name: "The Spire",
    badge: "♖",
    blurb:
      "Enterprise floors — identity, policy, audit, seats, governance at altitude.",
    act: 2,
    levels: ["s1", "s2", "s3", "s4", "s5", "s6"],
    vaults: ["s7"],
    guiRequires: [
      "gh webhook create",
      "gh policy set",
      "gh audit search",
      "gh dormant list",
      "gh seats assign",
      "gh ruleset create",
    ],
    guiButtons: [
      ["WEBHOOK", "gh webhook create  --url  --events "],
      ["TEST", "gh webhook test 1"],
      ["POLICY", "gh policy set  "],
      ["AUDIT", "gh audit search action:"],
      ["DORMANT", "gh dormant list"],
      ["SEATS", "gh seats list"],
      ["API", "gh api /orgs/coop/members"],
    ],
  },
  {
    id: "academy",
    name: "Agent Academy",
    badge: "❂",
    blurb:
      "The Commons' graduate school — instructions, skills, agents, MCP, hooks.",
    act: 3,
    aiGraded: true,
    levels: ["a1", "a2", "a3", "a4", "a5"],
    vaults: ["a6", "a7"],
    guiRequires: [
      "agent lint",
      "agent run",
      "mcp add",
      "hook add",
      "plugin install",
    ],
    guiButtons: [
      ["AGENTS", "agent list"],
      ["LINT", "agent lint .github/agents/"],
      ["RUN", 'agent run  ""'],
      ["MCP", "mcp list"],
      ["HOOKS", "hook list"],
      ["PLUGINS", "plugin list"],
    ],
  },
  {
    id: "citadel",
    name: "Nullware Citadel",
    badge: "♆",
    blurb:
      "The Syndicate's tower — orchestration, specs, gates, evals. The endgame.",
    act: 3,
    aiGraded: true,
    levels: ["n1", "n2", "n3", "n4", "n5"],
    vaults: ["n6"],
    guiRequires: [
      "swarm run",
      "gate set",
      "eval run",
      "task done",
      "tokens report",
    ],
    guiButtons: [
      ["SWARM", "swarm run plan.txt"],
      ["GATES", "gate list"],
      ["EVAL", "eval run roster"],
      ["TASKS", "task list"],
      ["TOKENS", "tokens report"],
      ["CANVAS", "canvas open sdlc-workbench"],
    ],
  },
];

export interface ComingSoon {
  id: string;
  name: string;
  blurb: string;
  /** dialogue shown when the player tries the door */
  story: string[];
}

/** Locked worlds shown on the street — every district has shipped. */
export const COMING_SOON: ComingSoon[] = [];

export const ALL_LEVELS: Record<string, LevelData> = Object.fromEntries(
  [
    ...HUB_LEVELS,
    ...VERSIONIA_LEVELS,
    ...OCTOTOWER_LEVELS,
    ...COMMONS_LEVELS,
    ...FOUNDRY_LEVELS,
    ...SPIRE_LEVELS,
    ...ACADEMY_LEVELS,
    ...CITADEL_LEVELS,
  ].map((l) => [l.id, l]),
);

export const ALL_ENCOUNTERS: Record<string, EncounterDef> = Object.fromEntries(
  [
    ...HUB_ENCOUNTERS,
    ...VERSIONIA_ENCOUNTERS,
    ...OCTOTOWER_ENCOUNTERS,
    ...COMMONS_ENCOUNTERS,
    ...FOUNDRY_ENCOUNTERS,
    ...SPIRE_ENCOUNTERS,
    ...ACADEMY_ENCOUNTERS,
    ...CITADEL_ENCOUNTERS,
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
  "forge",
  "agentforge",
  ...COMING_SOON.map((c) => c.id),
  ...WORLDS.map((w) => w.id),
];

export function worldOf(id: string): WorldMeta | undefined {
  return WORLDS.find((w) => w.id === id);
}

/** districts belonging to a story act (worlds default to act 1) */
export function actWorlds(act: number): WorldMeta[] {
  return WORLDS.filter((w) => (w.act ?? 1) === act);
}

/** true when every core level of every district in the act has a trophy */
export function actComplete(
  trophies: Record<string, unknown>,
  act: number,
): boolean {
  const worlds = actWorlds(act);
  return (
    worlds.length > 0 && worlds.every((w) => w.levels.every((l) => trophies[l]))
  );
}

/**
 * Content-graph validation, used by tests and callable from a debug console.
 * Returns a list of problems; empty = valid.
 */
export function validateContent(): string[] {
  const problems: string[] = [];
  for (const w of WORLDS) {
    for (const lid of [...w.levels, ...(w.vaults ?? [])])
      if (!ALL_LEVELS[lid])
        problems.push(`world ${w.id}: missing level ${lid}`);
    // the GUI unlock must be earnable: every required mastery is credited somewhere in this world
    const credited = new Set(
      Object.values(ALL_ENCOUNTERS)
        .filter((e) => e.world === w.id)
        .flatMap((e) => e.objectives.flatMap((o) => o.credit ?? [])),
    );
    for (const req of w.guiRequires)
      if (!credited.has(req))
        problems.push(
          `world ${w.id}: guiRequires '${req}' is never credited by any objective`,
        );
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
    if (!exits.length && !doors.length)
      problems.push(`level ${level.id}: no exit or door`);
    for (const e of parsed.entities) {
      if (e.spec.kind === "encounter" && !ALL_ENCOUNTERS[e.spec.encounterId])
        problems.push(
          `level ${level.id}: unknown encounter '${e.spec.encounterId}'`,
        );
      if (e.spec.kind === "bot" && !BOT_KINDS.includes(e.spec.bot))
        problems.push(`level ${level.id}: unknown bot kind '${e.spec.bot}'`);
      if (
        e.spec.kind === "bot" &&
        e.spec.fight &&
        !ALL_ENCOUNTERS[e.spec.fight]
      )
        problems.push(
          `level ${level.id}: bot skirmish '${e.spec.fight}' unknown`,
        );
      if (e.spec.kind === "door" && !DOOR_TARGETS.includes(e.spec.target))
        problems.push(
          `level ${level.id}: unknown door target '${e.spec.target}'`,
        );
      // every entity must be reachable from spawn once all lessons are cleared
      if (e.spec.kind !== "bot") {
        const reach = bfsPath(
          parsed,
          parsed.spawn,
          (tx, ty) => tx === e.tx && ty === e.ty,
          true,
        );
        if (!reach)
          problems.push(
            `level ${level.id}: ${e.spec.kind} at ${e.tx},${e.ty} unreachable`,
          );
      }
    }
    // soft-lock proof: with gates open, the way out exists
    const ends = [
      ...exits,
      ...doors.filter((d) => !(d.spec as { locked?: boolean }).locked),
    ];
    if (ends.length) {
      const out = bfsPath(
        parsed,
        parsed.spawn,
        (tx, ty) => ends.some((e) => e.tx === tx && e.ty === ty),
        true,
      );
      if (!out)
        problems.push(`level ${level.id}: no path from spawn to any exit/door`);
    }
    // lessons-unskippable proof: in a level with encounters, closed gates must seal the exit
    if (
      parsed.entities.some((e) => e.spec.kind === "encounter") &&
      exits.length
    ) {
      const sneak = bfsPath(
        parsed,
        parsed.spawn,
        (tx, ty) => exits.some((e) => e.tx === tx && e.ty === ty),
        false,
      );
      if (sneak)
        problems.push(
          `level ${level.id}: exit reachable WITHOUT clearing the gates — lessons skippable`,
        );
    }
  }
  for (const enc of Object.values(ALL_ENCOUNTERS)) {
    if (!enc.objectives.length)
      problems.push(`encounter ${enc.id}: no objectives`);
    if (!enc.solution.length)
      problems.push(`encounter ${enc.id}: no solution script`);
    for (const o of enc.objectives) {
      if (!o.hints.length)
        problems.push(`encounter ${enc.id}/${o.id}: no hints`);
      if (o.xp <= 0) problems.push(`encounter ${enc.id}/${o.id}: no xp`);
      // a typo'd credit silently orphans a mastery counter — every credit must
      // be a command the canonical solution actually runs
      for (const c of o.credit ?? [])
        if (!enc.solution.some((s) => s.startsWith(c)))
          problems.push(
            `encounter ${enc.id}/${o.id}: credit '${c}' matches no solution line`,
          );
    }
    // "placed" = reachable in play: behind a gate char OR carried by a
    // wandering skirmisher bot (fight id)
    const placed = Object.values(ALL_LEVELS).some((l) =>
      Object.values(l.legend).some(
        (s) =>
          (s.kind === "encounter" && s.encounterId === enc.id) ||
          (s.kind === "bot" && s.fight === enc.id),
      ),
    );
    if (!placed) problems.push(`encounter ${enc.id}: not placed in any level`);
  }
  return problems;
}
