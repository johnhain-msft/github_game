/**
 * The Agent Forge: card grading + the real file formats, save migration
 * v4 -> v5 (hired agents become cards), and the deterministic overworld
 * companion — follow convergence, fetch legality (never behind a closed
 * gate), and bot-wander determinism unchanged by its presence.
 */

import { describe, expect, it } from "vitest";
import {
  FORGE_BASELINE_RUBRIC,
  agentToMarkdown,
  gradeCard,
  rosterManifest,
  slug,
  type PlayerAgent,
} from "../src/engine/agents";
import {
  createAgent,
  deployCompanion,
  migrateSave,
  newSave,
} from "../src/engine/progress";
import { createSim, step, type Sim } from "../src/engine/physics";
import { parseLevel } from "../src/engine/tilemap";
import {
  IDLE_INPUT,
  type InputSample,
  type LevelData,
  type StepEvent,
} from "../src/engine/types";

const card = (over: Partial<PlayerAgent> = {}): PlayerAgent => ({
  id: "doc-droid",
  name: "Doc Droid",
  description: "Collects coins along my route through town.",
  instructions: "Stay close. Grab what sparkles. Never touch the lessons.",
  tools: ["Save Point"],
  triggers: ["fight-start"],
  module: "fetch",
  createdISO: "2026-01-01",
  ...over,
});

describe("agent cards", () => {
  it("renders the real .github/agents file format", () => {
    const md = agentToMarkdown(card());
    expect(md).toContain("---\nname: Doc Droid");
    expect(md).toContain("description: Collects coins");
    expect(md).toContain("tools: [Save Point]");
    expect(md).toContain("triggers: [fight-start]");
    expect(md.endsWith("Never touch the lessons.")).toBe(true);
    expect(rosterManifest([card()])).toContain("**Doc Droid** (doc-droid)");
  });

  it("grades quality: a good card scores full, a lazy one gets actionable misses", () => {
    const good = gradeCard(card(), FORGE_BASELINE_RUBRIC);
    expect(good.score).toBe(good.max);
    const lazy = gradeCard(
      card({ description: "helper", instructions: "" }),
      FORGE_BASELINE_RUBRIC,
    );
    expect(lazy.score).toBeLessThan(lazy.max);
    expect(lazy.misses.map((m) => m.key)).toContain("scoped instructions");
  });

  it("slug normalizes names into file-safe ids", () => {
    expect(slug("Doc Droid!!")).toBe("doc-droid");
    expect(slug("  ")).toBe("agent");
  });

  it("createAgent gates on the ladder, caps the roster, rejects dup ids, frees follow+fetch", () => {
    const save = newSave();
    expect(createAgent(save, card())).toBeNull(); // forge locked: no macros
    save.macros = [
      { name: "Save Point", commands: ["git add .", "git commit -m x"] },
      { name: "Shipper", commands: ["git push", "gh release list"] },
    ];
    const made = createAgent(save, card());
    expect(made?.id).toBe("doc-droid");
    expect(save.modulesUnlocked).toEqual(["follow", "fetch"]);
    expect(createAgent(save, card())).toBeNull(); // dup id
    expect(deployCompanion(save, "doc-droid")).toBe(true);
    expect(save.companion.agentId).toBe("doc-droid");
    expect(deployCompanion(save, null)).toBe(true);
    expect(save.companion.agentId).toBeNull();
  });

  it("migration v4 -> v5 promotes agentHires to cards with identical combat shape", () => {
    const old = {
      v: 4,
      macros: [{ name: "Save Point", commands: ["git add ."] }],
      agentHires: ["Save Point"],
      flags: { ended: true },
    };
    const s = migrateSave(old);
    expect(s.agents).toHaveLength(1);
    expect(s.agents[0].tools).toEqual(["Save Point"]);
    expect(s.agents[0].triggers).toContain("fight-start");
    expect(s.agents[0].fromMacro).toBe("Save Point");
    expect(s.companion.agentId).toBeNull();
    expect(s.flags.ended_act1).toBe(true); // earlier migrations still apply
  });
});

// ---------------- companion physics ----------------

function lvl(map: string[], legend: LevelData["legend"] = {}): LevelData {
  return {
    id: "t",
    world: "t",
    name: "t",
    map,
    legend: { P: { kind: "spawn" }, ...legend },
  };
}

function runSteps(
  sim: Sim,
  n: number,
  input: Partial<InputSample> = {},
): StepEvent[] {
  const evs: StepEvent[] = [];
  for (let i = 0; i < n; i++)
    evs.push(...step(sim, { ...IDLE_INPUT, ...input }));
  return evs;
}

const FOLLOW = { name: "Pal", module: "follow" as const, palette: 0 };
const FETCH = { name: "Doc", module: "fetch" as const, palette: 1 };

describe("companion: follow", () => {
  it("trots after the player and converges through a corridor", () => {
    const sim = createSim(
      parseLevel(lvl(["##########", "#P.......#", "#........#", "##########"])),
      [],
      7,
      { companion: FOLLOW },
    );
    runSteps(sim, 240, { right: true });
    runSteps(sim, 240); // let it catch up while the player stands
    const d = Math.hypot(
      sim.companion!.pos.x - sim.player.pos.x,
      sim.companion!.pos.y - sim.player.pos.y,
    );
    expect(d).toBeLessThan(40);
  });

  it("emits no hurt events and never trips gates", () => {
    const sim = createSim(
      parseLevel(
        lvl(["##########", "#P..G....#", "#...b....#", "##########"], {
          G: { kind: "encounter", encounterId: "demo" },
          b: { kind: "bot", bot: "buggle", range: 2 },
        }),
      ),
      [],
      7,
      { companion: FOLLOW },
    );
    const evs = runSteps(sim, 400); // player idle; companion idles nearby among the bot
    expect(evs.filter((e) => e.type === "encounter")).toHaveLength(0);
    expect(evs.filter((e) => e.type === "hurt")).toHaveLength(0);
  });
});

describe("companion: fetch", () => {
  it("collects a reachable coin exactly once, for a companionCoin event", () => {
    const sim = createSim(
      parseLevel(
        lvl(["##########", "#P.....o.#", "#........#", "##########"], {
          o: { kind: "coin" },
        }),
      ),
      [],
      7,
      { companion: FETCH },
    );
    const evs = runSteps(sim, 600);
    const got = evs.filter((e) => e.type === "companionCoin");
    expect(got).toHaveLength(1);
    expect(sim.used.size).toBe(1);
  });

  it("CANNOT reach a coin sealed behind an uncleared gate", () => {
    const sim = createSim(
      parseLevel(
        lvl(["##########", "#P..G..o.#", "##########"], {
          G: { kind: "encounter", encounterId: "demo" },
          o: { kind: "coin" },
        }),
      ),
      [],
      7,
      { companion: FETCH },
    );
    const evs = runSteps(sim, 600);
    expect(evs.filter((e) => e.type === "companionCoin")).toHaveLength(0);
    expect(sim.used.size).toBe(0); // the lesson's treasure stays earned, not fetched
  });
});

describe("companion: determinism", () => {
  it("bots wander identically with and without a companion (RNG untouched)", () => {
    const data = lvl(
      [
        "############",
        "#P.........#",
        "#....b.....#",
        "#..........#",
        "############",
      ],
      { b: { kind: "bot", bot: "buggle", range: 3 } },
    );
    const a = createSim(parseLevel(data), [], 42);
    const b = createSim(parseLevel(data), [], 42, { companion: FOLLOW });
    runSteps(a, 500);
    runSteps(b, 500);
    expect(a.bots[0].pos).toEqual(b.bots[0].pos);
  });
});
