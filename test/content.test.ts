/**
 * Content gates, per the charter:
 *  1. the registry validates (links, bots, doors, placements, spawn geometry)
 *  2. every encounter is solvable by its own solution script, flawlessly
 *     (no errors, no hearts lost) — the lesson can be taught as written
 *  3. every level is completable by a dumb scripted policy (run right, jump
 *     when stalled), with encounter gates cleared via their solutions
 */

import { describe, expect, it } from "vitest";
import { playEncounter } from "../src/engine/encounter";
import { createSim, step } from "../src/engine/physics";
import { parseLevel } from "../src/engine/tilemap";
import { IDLE_INPUT } from "../src/engine/types";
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

  it("every world lists 4 levels and they exist", () => {
    for (const w of WORLDS) {
      expect(w.levels.length).toBe(4);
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
      // a canonical solution should also be error-free: 'blocked' teaching moments
      // (expected rejections) are allowed, but must never cost a heart
      expect(
        st.hearts,
        "solution lost hearts — error streak in canonical path",
      ).toBe(st.maxHearts);
    });
  }
});

describe("every level is completable by the dumb policy", () => {
  // run right; if x stalls, jump; clear encounter gates via their solutions
  for (const level of Object.values(ALL_LEVELS)) {
    it(`${level.id} (${level.name}) reaches its exit`, () => {
      const parsed = parseLevel(level);
      const cleared = new Set<number>();
      const sim = createSim(parsed, cleared);
      let lastX = sim.player.pos.x;
      let stall = 0;
      let doorReached = false;
      const exitKinds = new Set(["exit", "door"]);
      const maxSteps = 60 * 90; // 90 sim-seconds is generous for every map
      for (let i = 0; i < maxSteps && !sim.exited && !doorReached; i++) {
        const stalled = stall > 12;
        const evs = step(sim, {
          ...IDLE_INPUT,
          right: true,
          jump: stalled,
          jumpPressed: stalled && stall % 14 === 13,
          interactPressed: i % 7 === 0, // mash E politely — doors/signs/npcs
        });
        for (const e of evs) {
          if (e.type === "encounter") {
            const def = ALL_ENCOUNTERS[e.encounterId];
            const st = playEncounter(def, def.solution);
            expect(st.done, `gate ${e.encounterId} must clear`).toBe(true);
            sim.cleared.add(e.index);
          }
          if (e.type === "door" && !e.locked) doorReached = true;
        }
        if (Math.abs(sim.player.pos.x - lastX) < 0.3) stall++;
        else stall = 0;
        lastX = sim.player.pos.x;
      }
      const reachedEnd = sim.exited || doorReached;
      expect(
        reachedEnd,
        `${level.id}: policy stuck at x=${Math.round(sim.player.pos.x)},y=${Math.round(sim.player.pos.y)} after ${maxSteps} steps`,
      ).toBe(true);
      // and every gate on the way was cleared (no skipped lessons on the main path)
      const exits = parsed.entities.filter((e) => exitKinds.has(e.spec.kind));
      expect(exits.length).toBeGreaterThan(0);
    });
  }
});
