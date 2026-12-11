/**
 * Prologue guidance: every quest step that claims a target must point at a
 * real entity in a real level, and the “!” beacons must track the save's
 * progress — so a new player is never left wondering where to go.
 */

import { describe, expect, it } from "vitest";
import { newSave } from "../src/engine/progress";
import { parseLevel } from "../src/engine/tilemap";
import { PROLOGUE, currentQuest, questMarkers } from "../src/game/quests";
import { ALL_LEVELS } from "../src/game/worlds/registry";

describe("prologue guidance", () => {
  it("every step with a target points at a real entity in its level", () => {
    for (const step of PROLOGUE) {
      if (!step.target) continue;
      const lvl = parseLevel(ALL_LEVELS[step.target.level]);
      expect(
        lvl.entities.some((e) => step.target!.match(e.spec)),
        `step ${step.flag} targets nothing in ${step.target.level}`,
      ).toBe(true);
    }
  });

  it("beacons follow the save's progress and retire with the prologue", () => {
    const save = newSave();
    const home = parseLevel(ALL_LEVELS["home"]);
    const street = parseLevel(ALL_LEVELS["street"]);
    // fresh save: the bed note is marked at home, nothing on the street
    expect(questMarkers(save, "home", home.entities).size).toBe(1);
    expect(questMarkers(save, "street", street.entities).size).toBe(0);
    save.flags.q_note = true;
    save.flags.q_mirror = true;
    save.flags.q_street = true;
    expect(currentQuest(save)).toContain("Recruiter");
    expect(questMarkers(save, "street", street.entities).size).toBe(1);
    save.flags.q_recruiter = true; // next: the training drone
    expect(questMarkers(save, "street", street.entities).size).toBe(1);
    save.flags.q_drone = true; // next: any district door
    expect(questMarkers(save, "street", street.entities).size).toBe(3);
    save.trophies["v1"] = { levelId: "v1" } as never; // first clear ends the prologue
    expect(currentQuest(save)).toBeNull();
    expect(questMarkers(save, "street", street.entities).size).toBe(0);
  });
});
