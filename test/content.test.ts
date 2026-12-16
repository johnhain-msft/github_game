/**
 * Content gates, per the charter:
 *  1. the registry validates: links, reachability (every entity reachable with
 *     gates open), soft-lock proof (a way out exists), and the
 *     lessons-unskippable proof (closed gates seal the exit)
 *  2. every encounter is solvable by its own solution script, flawlessly
 *  3. every district level is completable by a BFS-driven walker in the REAL
 *     sim — walking the map, bumping each gate, clearing it with its solution
 *  4. reward catalogs are consistent (every level grants something; sprites
 *     and sources resolve)
 */

import { describe, expect, it } from "vitest";
import { playEncounter } from "../src/engine/encounter";
import {
  bfsPath,
  clearGate,
  createSim,
  killBot,
  step,
} from "../src/engine/physics";
import { TILE, parseLevel } from "../src/engine/tilemap";
import { IDLE_INPUT } from "../src/engine/types";
import {
  COSMETICS,
  DECOR,
  priceOf,
  rewardsForLevel,
} from "../src/game/rewards";
import {
  ALL_ENCOUNTERS,
  ALL_LEVELS,
  WORLDS,
  validateContent,
} from "../src/game/worlds/registry";

describe("content graph", () => {
  it("validates with zero problems", () => {
    expect(validateContent()).toEqual([]);
  });

  it("every world lists at least 4 levels and they exist", () => {
    for (const w of WORLDS) {
      expect(w.levels.length).toBeGreaterThanOrEqual(4);
      for (const l of w.levels)
        expect(ALL_LEVELS[l], `${w.id}:${l}`).toBeDefined();
    }
  });
});

describe("every lesson is solvable as written", () => {
  for (const enc of Object.values(ALL_ENCOUNTERS)) {
    it(`${enc.id} — solution clears all ${enc.objectives.length} objectives flawlessly`, () => {
      const st = playEncounter(enc, enc.solution);
      const pending = enc.objectives
        .slice(st.current)
        .map((o) => o.id)
        .join(", ");
      expect(
        st.done,
        `unsolved objectives: ${pending || "(none)"} — transcript:\n${st.transcript.join("\n")}`,
      ).toBe(true);
      expect(st.downed).toBe(false);
      expect(
        st.hearts,
        "solution lost hearts — error streak in canonical path",
      ).toBe(st.maxHearts);
    });
  }
});

describe("every district level is walkable to its exit in the real sim", () => {
  const districtLevels = WORLDS.flatMap((w) => w.levels).map(
    (l) => ALL_LEVELS[l],
  );
  for (const level of districtLevels) {
    it(`${level.id} (${level.name}) — walk, fight every gate, reach the stairs`, () => {
      const parsed = parseLevel(level);
      const exit = parsed.entities.find((e) => e.spec.kind === "exit")!;
      expect(exit, `${level.id} has no exit`).toBeDefined();
      const sim = createSim(parsed, [], 1234);
      const fought: string[] = [];
      // visit every gate first (optional side-vaults included — they must be
      // reachable and beatable in the real sim), then head for the stairs
      const gates = parsed.entities.filter((e) => e.spec.kind === "encounter");
      const targets = [...gates, exit];
      let ti = 0;
      let guard = 0;
      while (!sim.exited && guard++ < 80) {
        // skip targets already handled (gates fought while passing by)
        while (ti < targets.length - 1 && sim.cleared.has(targets[ti].index))
          ti++;
        const goal = targets[ti];
        // plan with gates OPEN (we will fight whatever we bump)
        const path = bfsPath(
          parsed,
          sim.player.pos,
          (tx, ty) => tx === goal.tx && ty === goal.ty,
          true,
          sim.cleared,
        );
        expect(
          path,
          `${level.id}: no path toward ${goal.spec.kind} from ${sim.player.pos.x},${sim.player.pos.y}`,
        ).not.toBeNull();
        // walk the path tile by tile
        let deviated = false;
        for (const [tx, ty] of path!.slice(1)) {
          const target = { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
          let stuck = 0;
          let fightHappened = false;
          while (!sim.exited) {
            const dx = target.x - sim.player.pos.x;
            const dy = target.y - sim.player.pos.y;
            if (Math.abs(dx) < 3 && Math.abs(dy) < 3) break;
            const evs = step(sim, {
              ...IDLE_INPUT,
              right: dx > 2,
              left: dx < -2,
              down: dy > 2,
              up: dy < -2,
            });
            for (const ev of evs) {
              if (ev.type === "encounter") {
                const def = ALL_ENCOUNTERS[ev.encounterId];
                const st = playEncounter(def, def.solution);
                expect(st.done, `gate ${ev.encounterId} must clear`).toBe(true);
                clearGate(sim, ev.index);
                fought.push(ev.encounterId);
                fightHappened = true;
              }
              if (ev.type === "botFight") {
                // a wandering skirmisher caught the walker — beat it, move on
                const def = ALL_ENCOUNTERS[ev.encounterId];
                const st = playEncounter(def, def.solution);
                expect(st.done, `skirmish ${ev.encounterId} must clear`).toBe(
                  true,
                );
                killBot(sim, ev.botIndex);
                deviated = true; // the scuffle moved things — replan
              }
              if (ev.type === "hurt") deviated = true; // knockback/respawn — replan
            }
            if (fightHappened || deviated) break;
            if (++stuck > 400) {
              expect.fail(
                `${level.id}: walker stuck heading to tile ${tx},${ty}`,
              );
            }
          }
          if (fightHappened || deviated || sim.exited) break;
        }
      }
      expect(
        sim.exited,
        `${level.id}: never reached the exit (fought: ${fought.join(", ")})`,
      ).toBe(true);
      // and every gate in the level was actually fought — none skippable
      const gatesInLevel = parsed.entities.filter(
        (e) => e.spec.kind === "encounter",
      ).length;
      expect(
        fought.length,
        `fought ${fought.join(",")} of ${gatesInLevel} gates`,
      ).toBe(gatesInLevel);
    });
  }
});

describe("reward catalogs", () => {
  it("every district level grants at least one cosmetic or decor", () => {
    for (const w of WORLDS)
      for (const lid of w.levels) {
        const r = rewardsForLevel(lid);
        expect(
          r.cosmetics.length + r.decor.length,
          `level ${lid} grants nothing`,
        ).toBeGreaterThan(0);
      }
  });
  it("sources are well-formed and shop items have prices", () => {
    for (const c of [...COSMETICS, ...DECOR]) {
      expect(
        /^(level:[a-z]+\d+|shop:\d+)$/.test(c.source),
        `${c.id}: bad source ${c.source}`,
      ).toBe(true);
      if (c.source.startsWith("shop:"))
        expect(priceOf(c.source)).toBeGreaterThan(0);
      if (c.source.startsWith("level:"))
        expect(
          ALL_LEVELS[c.source.slice(6)],
          `${c.id}: unknown level`,
        ).toBeDefined();
    }
  });
  it("ids are unique across both catalogs", () => {
    const ids = [...COSMETICS, ...DECOR].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
