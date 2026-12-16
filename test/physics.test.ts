import { describe, expect, it } from "vitest";
import {
  DT,
  bfsPath,
  clearGate,
  createSim,
  killBot,
  retreatFromBot,
  step,
  type Sim,
} from "../src/engine/physics";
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

describe("top-down movement", () => {
  it("walks in all four directions and is stopped by walls", () => {
    const sim = createSim(
      parseLevel(lvl(["#######", "#.....#", "#..P..#", "#.....#", "#######"])),
    );
    const start = { ...sim.player.pos };
    runSteps(sim, 30, { right: true });
    expect(sim.player.pos.x).toBeGreaterThan(start.x);
    runSteps(sim, 200, { right: true });
    expect(sim.player.pos.x).toBeLessThan(6 * 16); // wall holds
    runSteps(sim, 200, { up: true });
    expect(sim.player.pos.y).toBeGreaterThan(16); // top wall holds
    expect(sim.player.facing).toBe("up");
  });

  it("diagonal movement is normalized (not faster)", () => {
    const mk = () =>
      createSim(
        parseLevel(
          lvl(["########", "#P.....#", "#......#", "#......#", "########"]),
        ),
      );
    const a = mk();
    runSteps(a, 30, { right: true });
    const straight = a.player.pos.x - a.level.spawn.x;
    const b = mk();
    runSteps(b, 30, { right: true, down: true });
    const diag = Math.hypot(
      b.player.pos.x - b.level.spawn.x,
      b.player.pos.y - b.level.spawn.y,
    );
    expect(diag).toBeLessThanOrEqual(straight + 1);
  });

  it("uncleared gates are solid, emit encounter on bump, and dissolve when cleared", () => {
    const data = lvl(["#######", "#P.G..#", "#######"], {
      G: { kind: "encounter", encounterId: "demo" },
    });
    const sim = createSim(parseLevel(data));
    const evs = runSteps(sim, 120, { right: true });
    expect(
      evs.some((e) => e.type === "encounter" && e.encounterId === "demo"),
    ).toBe(true);
    expect(sim.player.pos.x).toBeLessThan(3 * 16); // could not pass
    const gate = sim.level.entities.find((e) => e.spec.kind === "encounter")!;
    clearGate(sim, gate.index);
    runSteps(sim, 200, { right: true });
    expect(sim.player.pos.x).toBeGreaterThan(4 * 16); // walked through
    expect(runSteps(sim, 10, {}).some((e) => e.type === "encounter")).toBe(
      false,
    );
  });

  it("hazards hurt once (i-frames) and respawn at the checkpoint", () => {
    const data = lvl(["#########", "#P.c.^..#", "#########"], {
      c: { kind: "checkpoint" },
    });
    const sim = createSim(parseLevel(data));
    const evs = runSteps(sim, 300, { right: true });
    expect(evs.some((e) => e.type === "checkpoint")).toBe(true);
    expect(evs.filter((e) => e.type === "hurt").length).toBeGreaterThanOrEqual(
      1,
    );
    expect(sim.checkpoint.x).toBeGreaterThan(sim.level.spawn.x);
  });

  it("a skirmisher bot (fight id) challenges on contact instead of hurting", () => {
    const data = lvl(["#########", "#P....b.#", "#.......#", "#########"], {
      b: { kind: "bot", bot: "buggle", range: 2, fight: "v-skirmish-recon" },
    });
    const sim = createSim(parseLevel(data), [], 7);
    const evs = runSteps(sim, 600, { right: true });
    const fight = evs.find((e) => e.type === "botFight");
    expect(fight).toBeDefined();
    expect((fight as { encounterId: string }).encounterId).toBe(
      "v-skirmish-recon",
    );
    // a challenger never shoves — no bot-hurt events from it
    expect(evs.some((e) => e.type === "hurt" && e.cause === "bot")).toBe(false);
    // winning powers it down: no more challenges, walk right past
    killBot(sim, (fight as { botIndex: number }).botIndex);
    const after = runSteps(sim, 600, { right: true });
    expect(after.some((e) => e.type === "botFight")).toBe(false);
  });

  it("fleeing a skirmish steps you away with fresh i-frames", () => {
    const data = lvl(["#########", "#P....b.#", "#.......#", "#########"], {
      b: { kind: "bot", bot: "buggle", range: 2, fight: "v-skirmish-recon" },
    });
    const sim = createSim(parseLevel(data), [], 7);
    const evs = runSteps(sim, 600, { right: true });
    const fight = evs.find((e) => e.type === "botFight")!;
    const idx = (fight as { botIndex: number }).botIndex;
    retreatFromBot(sim, idx);
    expect(sim.player.iframes).toBeGreaterThan(0);
  });

  it("bots wander deterministically by seed and hurt on contact", () => {
    const data = lvl(["#########", "#P....b.#", "#.......#", "#########"], {
      b: { kind: "bot", bot: "buggle", range: 2 },
    });
    const a = createSim(parseLevel(data), [], 42);
    const b = createSim(parseLevel(data), [], 42);
    runSteps(a, 240);
    runSteps(b, 240);
    expect(a.bots[0].pos).toEqual(b.bots[0].pos); // same seed, same wander
    const sim = createSim(parseLevel(data), [], 7);
    const evs = runSteps(sim, 600, { right: true });
    expect(evs.some((e) => e.type === "hurt" && e.cause === "bot")).toBe(true);
  });

  it("coins collect once; exit fires; interactables answer to E", () => {
    const data = lvl(["###########", "#P.o.n.d.X#", "###########"], {
      o: { kind: "coin" },
      n: { kind: "npc", npc: "mona", text: ["hi"] },
      d: { kind: "door", target: "street" },
      X: { kind: "exit" },
    });
    const sim = createSim(parseLevel(data));
    const evs: StepEvent[] = [];
    for (let i = 0; i < 500 && !sim.exited; i++)
      evs.push(
        ...step(sim, {
          ...IDLE_INPUT,
          right: true,
          interactPressed: i % 5 === 0,
        }),
      );
    expect(evs.filter((e) => e.type === "coin").length).toBe(1);
    expect(evs.some((e) => e.type === "npc")).toBe(true);
    expect(evs.some((e) => e.type === "door")).toBe(true);
    expect(evs.some((e) => e.type === "exit")).toBe(true);
  });

  it("coins never respawn: the event names the entity, takenCoins seeds the next visit", () => {
    const data = lvl(["#######", "#P.o..#", "#######"], {
      o: { kind: "coin" },
    });
    const first = createSim(parseLevel(data));
    const evs = runSteps(first, 300, { right: true });
    const coin = evs.find((e) => e.type === "coin");
    expect(coin).toBeDefined();
    const idx = (coin as { index: number }).index;
    // next visit is seeded with the save's taken list — the coin is simply gone
    const again = createSim(parseLevel(data), [], 7, { takenCoins: [idx] });
    const evs2 = runSteps(again, 300, { right: true });
    expect(evs2.some((e) => e.type === "coin")).toBe(false);
  });

  it("mirror, shelf, and shop entities emit their events", () => {
    const data = lvl(["#########", "#P.M.t.m#", "#########"], {
      M: { kind: "mirror" },
      t: { kind: "shelf" },
      m: { kind: "shop" },
    });
    const sim = createSim(parseLevel(data));
    const evs: StepEvent[] = [];
    for (let i = 0; i < 400; i++)
      evs.push(
        ...step(sim, {
          ...IDLE_INPUT,
          right: true,
          interactPressed: i % 4 === 0,
        }),
      );
    expect(evs.some((e) => e.type === "mirror")).toBe(true);
    expect(evs.some((e) => e.type === "shelf")).toBe(true);
    expect(evs.some((e) => e.type === "shop")).toBe(true);
  });

  it("bfsPath routes around walls, respects closed gates, and opens with cleared", () => {
    const data = lvl(["#######", "#P#..X#", "#.#G###", "#...###", "#######"], {
      G: { kind: "encounter", encounterId: "demo" },
      X: { kind: "exit" },
    });
    const parsed = parseLevel(data);
    const exit = parsed.entities.find((e) => e.spec.kind === "exit")!;
    const isExit = (tx: number, ty: number) => tx === exit.tx && ty === exit.ty;
    expect(bfsPath(parsed, parsed.spawn, isExit, false)).toBeNull(); // gate blocks
    expect(bfsPath(parsed, parsed.spawn, isExit, true)).not.toBeNull(); // through the gate
    const gate = parsed.entities.find((e) => e.spec.kind === "encounter")!;
    expect(
      bfsPath(parsed, parsed.spawn, isExit, false, [gate.index]),
    ).not.toBeNull();
  });

  it("time advances deterministically", () => {
    const sim = createSim(parseLevel(lvl(["####", "#P.#", "####"])));
    runSteps(sim, 120);
    expect(sim.time).toBeCloseTo(120 * DT, 5);
  });
});
