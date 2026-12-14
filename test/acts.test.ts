/**
 * Phase-0 foundation guarantees:
 *  1. act math — endings fire per act, derived from WORLDS (no hard-coded ids)
 *  2. save migration v3 -> v4 — the old single `ended` flag becomes act 1's,
 *     and nothing else is lost
 *  3. the command registry — the shell's KNOWN_COMMANDS is the single source
 *     the live-AI free-text router uses; every dispatch word must be in it
 */

import { describe, expect, it } from "vitest";
import { migrateSave, newSave } from "../src/engine/progress";
import { KNOWN_COMMANDS, SHELL_COMMANDS } from "../src/engine/shell";
import { actEnded, worldsCleared } from "../src/game/npcs";
import {
  COMING_SOON,
  DOOR_TARGETS,
  WORLDS,
  actComplete,
  actWorlds,
} from "../src/game/worlds/registry";

describe("act structure", () => {
  it("acts derive from WORLDS: the original three are act 1, the Foundry act 2", () => {
    expect(actWorlds(1).map((w) => w.id)).toEqual([
      "versionia",
      "octotower",
      "commons",
    ]);
    expect(actWorlds(2).map((w) => w.id)).toEqual(["foundry", "spire"]);
  });

  it("actComplete needs every core level of every district in the act", () => {
    const trophies: Record<string, unknown> = {};
    expect(actComplete(trophies, 1)).toBe(false);
    for (const w of actWorlds(1))
      for (const l of w.levels) trophies[l] = { levelId: l };
    expect(actComplete(trophies, 1)).toBe(true);
    expect(actComplete(trophies, 2)).toBe(false); // the Foundry isn't cleared
    for (const w of actWorlds(2))
      for (const l of w.levels) trophies[l] = { levelId: l };
    expect(actComplete(trophies, 2)).toBe(true);
    // an act with no districts is never "complete" (guards act 3 pre-content)
    expect(actComplete(trophies, 3)).toBe(false);
  });

  it("vault levels do not gate the act ending", () => {
    const withVault = WORLDS.find((w) => w.vaults?.length);
    if (!withVault) return; // no vaults shipped yet — nothing to prove
    const trophies: Record<string, unknown> = {};
    for (const w of WORLDS)
      for (const l of w.levels) trophies[l] = { levelId: l };
    expect(actComplete(trophies, withVault.act ?? 1)).toBe(true);
  });

  it("worldsCleared counts per act from flags", () => {
    const save = newSave();
    expect(worldsCleared(save, 1)).toBe(0);
    save.flags.clear_versionia = true;
    save.flags.clear_commons = true;
    expect(worldsCleared(save, 1)).toBe(2);
    expect(worldsCleared(save, 2)).toBe(0);
  });

  it("coming-soon doors are valid door targets", () => {
    for (const c of COMING_SOON) expect(DOOR_TARGETS).toContain(c.id);
  });
});

describe("save migration v3 -> v4", () => {
  it("old `ended` saves land with ended_act1 set and everything intact", () => {
    const old = {
      v: 3,
      name: "Sam",
      xp: 2600,
      coins: 42,
      trophies: { v1: { levelId: "v1" } },
      flags: { ended: true, clear_versionia: true },
    };
    const s = migrateSave(old);
    expect(s.v).toBeGreaterThanOrEqual(4);
    expect(s.flags.ended_act1).toBe(true);
    expect(s.flags.ended).toBe(true); // legacy alias kept
    expect(s.flags.clear_versionia).toBe(true);
    expect(s.trophies.v1).toBeDefined();
    expect(s.name).toBe("Sam");
    expect(s.coins).toBe(42);
  });

  it("fresh and unfinished saves migrate without inventing an ending", () => {
    expect(migrateSave({ v: 3, flags: {} }).flags.ended_act1).toBeUndefined();
    expect(migrateSave(undefined).flags.ended_act1).toBeUndefined();
  });

  it("actEnded reads both the new per-act flag and the legacy alias", () => {
    const legacy = newSave();
    legacy.flags.ended = true;
    expect(actEnded(legacy, 1)).toBe(true);
    const modern = newSave();
    modern.flags.ended_act1 = true;
    expect(actEnded(modern, 1)).toBe(true);
    expect(actEnded(modern, 2)).toBe(false);
  });
});

describe("act II quest + cast", () => {
  it("the act-2 quest wakes when act 1 ends and walks to the Foundry door", async () => {
    const { currentQuest } = await import("../src/game/quests");
    const { npcDialogue } = await import("../src/game/npcs");
    const save = newSave();
    save.trophies["v1"] = { levelId: "v1" } as never; // prologue retired
    expect(currentQuest(save)).toBeNull(); // mid-act-1: level select guides
    save.flags.ended_act1 = true;
    expect(currentQuest(save)).toContain("Foundry");
    save.flags.q_foundry_door = true;
    expect(currentQuest(save)).toContain("shipping district");
    save.flags.clear_foundry = true;
    expect(currentQuest(save)).toContain("Spire");
    save.flags.q_spire_door = true;
    expect(currentQuest(save)).toContain("enterprise floors");
    save.flags.clear_spire = true;
    expect(currentQuest(save)).toBeNull();
    // Sal stages with the act
    const fresh = newSave();
    expect(npcDialogue("shipwright", fresh)!.pages[0]).toContain("rookies");
    expect(npcDialogue("shipwright", save)!.pages.join(" ")).toContain(
      "v1.0 tag",
    );
  });
});

describe("command registry", () => {
  it("every shell command word routes as a command in live-AI mode", () => {
    for (const w of SHELL_COMMANDS) expect(KNOWN_COMMANDS.has(w)).toBe(true);
  });

  it("slash commands and easter eggs stay commands, not AI chat", () => {
    for (const w of ["/tests", "/explain", "/fix", "vim", "sudo", "sl"])
      expect(KNOWN_COMMANDS.has(w)).toBe(true);
  });
});
