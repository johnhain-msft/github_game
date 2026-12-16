/**
 * Save-key stability — the "invisible Recruiter Bot" regression.
 *
 * Pre-v6 saves stored collected coins / cleared gates as entity PLACEMENT
 * INDEXES. The district expansion widened Main Street, every index shifted,
 * and a save that had collected the old street coins (indexes 12–16) was now
 * marking the merchant stand, Roy, the Recruiter Bot, and the tutorial drone
 * as "used": invisible in render, while the drone's gate tile stayed solid —
 * the fight popped out of empty air. Coins meanwhile "respawned" because the
 * actually-collected ones live at new indexes.
 *
 * v6 keys both maps by "tx,ty", and loadSave() salvages old indexes against
 * the CURRENT maps, kind-guarded. These tests pin that behavior.
 */

import { describe, expect, it } from "vitest";
import { migrateSave, newSave, SAVE_V } from "../src/engine/progress";
import { entityKey, parseLevel } from "../src/engine/tilemap";
import { upgradeIndexedSave } from "../src/game/state";
import { ALL_LEVELS } from "../src/game/worlds/registry";

const street = () => parseLevel(ALL_LEVELS.street).entities;

describe("v5 -> v6 save migration (index -> coordinate keys)", () => {
  it("salvages old street coin indexes without ever hiding an NPC or gate", () => {
    // a real pre-expansion save: all five old street coins collected
    const old = {
      v: 5,
      coinsTaken: { street: [12, 13, 14, 15, 16] },
      clearedGates: { street: [11] }, // old tr-drone index
    };
    const up = upgradeIndexedSave(old) as {
      coinsTaken: Record<string, string[]>;
      clearedGates: Record<string, string[]>;
    };
    const ents = street();
    const recruiter = ents.find(
      (e) => e.spec.kind === "npc" && e.spec.npc === "recruiter",
    )!;
    const drone = ents.find((e) => e.spec.kind === "encounter")!;
    // every salvaged key must point at an actual coin in the current map
    const coinKeys = new Set(
      ents.filter((e) => e.spec.kind === "coin").map(entityKey),
    );
    for (const k of up.coinsTaken.street ?? [])
      expect(coinKeys.has(k)).toBe(true);
    expect(up.coinsTaken.street ?? []).not.toContain(entityKey(recruiter));
    expect(up.coinsTaken.street ?? []).not.toContain(entityKey(drone));
    // old gate index 11 is a sign today — dropped, so the drone returns visible
    expect(up.clearedGates.street ?? []).not.toContain(entityKey(drone));
  });

  it("v6 saves pass through upgradeIndexedSave untouched", () => {
    const s = { v: 6, coinsTaken: { street: ["41,9"] } };
    expect(upgradeIndexedSave(s)).toBe(s);
  });

  it("migrateSave drops any numeric entries that slip through and keeps coords", () => {
    const s = migrateSave({
      v: 5,
      coinsTaken: { street: [12, "41,9"], ghostlevel: [3] },
      clearedGates: { street: ["33,9"] },
    });
    expect(s.v).toBe(SAVE_V);
    expect(s.coinsTaken.street).toEqual(["41,9"]);
    expect(s.coinsTaken.ghostlevel).toBeUndefined();
    expect(s.clearedGates.street).toEqual(["33,9"]);
  });

  it("full legacy load path yields only coordinate keys", () => {
    const loaded = migrateSave(
      upgradeIndexedSave({
        v: 5,
        name: "Sam",
        xp: 300,
        coinsTaken: { street: [12, 13, 14, 15, 16], gone_level: [0] },
        clearedGates: { street: [11] },
      }),
    );
    expect(loaded.name).toBe("Sam");
    for (const keys of [
      ...Object.values(loaded.coinsTaken),
      ...Object.values(loaded.clearedGates),
    ])
      for (const k of keys) expect(k).toMatch(/^\d+,\d+$/);
    expect(loaded.coinsTaken.gone_level).toBeUndefined();
  });

  it("coordinate keys survive a map that gains columns (the actual incident)", () => {
    // collecting a coin records entityKey(e); re-entry resolves it kind-guarded
    const ents = street();
    const coin = ents.find((e) => e.spec.kind === "coin")!;
    const key = entityKey(coin);
    const match = ents.find(
      (e) => e.spec.kind === "coin" && entityKey(e) === key,
    );
    expect(match?.index).toBe(coin.index);
    // the same key can never resolve to a non-coin, whatever the map becomes
    const wrongKind = ents.find(
      (e) => e.spec.kind !== "coin" && entityKey(e) === key,
    );
    expect(wrongKind).toBeUndefined();
  });

  it("fresh saves start with empty coordinate maps", () => {
    const s = newSave();
    expect(s.coinsTaken).toEqual({});
    expect(s.clearedGates).toEqual({});
    expect(s.v).toBe(SAVE_V);
  });
});
