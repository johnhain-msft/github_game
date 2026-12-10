import { describe, expect, it } from "vitest";
import { DT, createSim, step, type Sim } from "../src/engine/physics";
import { parseLevel } from "../src/engine/tilemap";
import {
  IDLE_INPUT,
  type InputSample,
  type LevelData,
  type StepEvent,
} from "../src/engine/types";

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

const press = (over: Partial<InputSample>): InputSample => ({
  ...IDLE_INPUT,
  ...over,
});

describe("platformer physics", () => {
  it("falls onto solid ground and lands", () => {
    const sim = createSim(
      parseLevel(lvl(["..........", "..P.......", "..........", "##########"])),
    );
    const evs = runSteps(sim, 60);
    expect(sim.player.onGround).toBe(true);
    expect(evs.some((e) => e.type === "land")).toBe(true);
    expect(sim.player.pos.y).toBe(48); // feet settle on top of row 3 (y = 3*16)
  });

  it("walks right and is stopped by walls", () => {
    const sim = createSim(
      parseLevel(lvl(["..........", "P....#....", "######...."])),
    );
    runSteps(sim, 150, { right: true });
    expect(sim.player.pos.x).toBeLessThan(5 * 16); // wall at tile 5
    expect(sim.player.pos.x).toBeGreaterThan(4 * 16 - 8);
  });

  it("jumps over a one-tile wall with buffer+coyote assists", () => {
    const sim = createSim(
      parseLevel(lvl(["..........", "..........", "P...#.....", "##########"])),
    );
    runSteps(sim, 30); // settle
    const evs: StepEvent[] = [];
    for (let i = 0; i < 240; i++) {
      const jumpNow = i === 10;
      evs.push(
        ...step(
          sim,
          press({ right: true, jump: i >= 10 && i < 30, jumpPressed: jumpNow }),
        ),
      );
    }
    expect(evs.some((e) => e.type === "jump")).toBe(true);
    expect(sim.player.pos.x).toBeGreaterThan(6 * 16);
  });

  it("variable jump: early release jumps lower than held", () => {
    const mk = () =>
      createSim(
        parseLevel(
          lvl([
            "..........",
            "..........",
            "..........",
            "P.........",
            "##########",
          ]),
        ),
      );
    const heightWith = (holdSteps: number) => {
      const sim = mk();
      runSteps(sim, 30);
      let minY = sim.player.pos.y;
      for (let i = 0; i < 60; i++) {
        step(sim, press({ jump: i < holdSteps, jumpPressed: i === 0 }));
        minY = Math.min(minY, sim.player.pos.y);
      }
      return sim.level.spawn.y - minY;
    };
    expect(heightWith(30)).toBeGreaterThan(heightWith(3) + 8);
  });

  it("one-way platforms catch from above and drop through with down", () => {
    const sim = createSim(
      parseLevel(lvl(["P.....", "......", "======", "......", "######"])),
    );
    runSteps(sim, 60);
    expect(Math.round(sim.player.pos.y)).toBe(32); // on the one-way
    runSteps(sim, 30, { down: true });
    expect(sim.player.pos.y).toBeGreaterThan(40); // fell through to the floor
  });

  it("hazards hurt once (i-frames) and respawn at last checkpoint", () => {
    const sim = createSim(
      parseLevel(
        lvl(["P..c......", "##.^^.####", "..........", "##########"], {
          c: { kind: "checkpoint" },
        }),
      ),
    );
    runSteps(sim, 40); // land, maybe grab checkpoint
    const evs = runSteps(sim, 200, { right: true });
    const hurts = evs.filter((e) => e.type === "hurt");
    expect(hurts.length).toBeGreaterThanOrEqual(1);
    expect(evs.some((e) => e.type === "checkpoint")).toBe(true);
  });

  it("bots patrol, hurt on side contact, and pop when stomped from above", () => {
    // side contact: bot patrols into the stationary player
    const data = lvl(["P.b.......", "##########"], {
      b: { kind: "bot", bot: "buggle", range: 3 },
    });
    const sim = createSim(parseLevel(data));
    const evs = runSteps(sim, 300);
    expect(evs.some((e) => e.type === "hurt" && e.cause === "bot")).toBe(true);
    // stomp: player spawns directly above the bot and simply falls on it
    const drop = lvl(["P.........", "..........", "..........", "b.........", "##########"], {
      b: { kind: "bot", bot: "buggle", range: 0 },
    });
    const sim2 = createSim(parseLevel(drop));
    const evs2 = runSteps(sim2, 120);
    expect(evs2.some((e) => e.type === "stomp")).toBe(true);
    expect(sim2.bots[0].alive).toBe(false);
  });

  it("coins collect once; exit fires; encounter gates trigger with their id", () => {
    const data = lvl(["P..o..e..X", "##########"], {
      o: { kind: "coin" },
      e: { kind: "encounter", encounterId: "demo" },
      X: { kind: "exit" },
    });
    const sim = createSim(parseLevel(data));
    const evs = runSteps(sim, 400, { right: true });
    expect(evs.filter((e) => e.type === "coin").length).toBe(1);
    expect(
      evs.some((e) => e.type === "encounter" && e.encounterId === "demo"),
    ).toBe(true);
    expect(evs.some((e) => e.type === "exit")).toBe(true);
    // cleared gates don't retrigger
    const sim2 = createSim(parseLevel(data), [
      sim.level.entities.find((e) => e.spec.kind === "encounter")!.index,
    ]);
    const evs2 = runSteps(sim2, 400, { right: true });
    expect(evs2.some((e) => e.type === "encounter")).toBe(false);
  });

  it("encounter gates cannot be jumped over (full-column trigger)", () => {
    const data = lvl(["..........", "..........", "..........", "P..e......", "##########"], {
      e: { kind: "encounter", encounterId: "demo" },
    });
    const sim = createSim(parseLevel(data));
    runSteps(sim, 30); // settle
    const evs: StepEvent[] = [];
    for (let i = 0; i < 300; i++) {
      // jump constantly while running right — the old exploit
      evs.push(
        ...step(sim, press({ right: true, jump: i % 30 < 12, jumpPressed: i % 30 === 0 })),
      );
    }
    expect(evs.some((e) => e.type === "encounter")).toBe(true);
    // cleared gates stay passable even mid-air
    const sim2 = createSim(parseLevel(data), [
      sim.level.entities.find((e) => e.spec.kind === "encounter")!.index,
    ]);
    const evs2 = runSteps(sim2, 400, { right: true });
    expect(evs2.some((e) => e.type === "encounter")).toBe(false);
  });

  it("falling off the map hurts and respawns rather than soft-locking", () => {
    const sim = createSim(
      parseLevel(lvl(["P....", "##...", ".....", "....."])),
    );
    const evs = runSteps(sim, 400, { right: true });
    expect(evs.some((e) => e.type === "hurt")).toBe(true);
    expect(sim.player.pos.y).toBeLessThan(4 * 16);
  });

  it("step time advances deterministically", () => {
    const sim = createSim(parseLevel(lvl(["P...", "####"])));
    runSteps(sim, 120);
    expect(sim.time).toBeCloseTo(120 * DT, 5);
  });
});
