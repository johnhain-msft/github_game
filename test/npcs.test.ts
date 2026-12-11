/**
 * The cast must REACT: every named NPC's dialogue is staged against save
 * progress, and the Syndicate's street notices escalate once per cleared
 * district. A world that answers back is the whole point.
 */

import { describe, expect, it } from "vitest";
import { newSave } from "../src/engine/progress";
import { npcDialogue, streetNotice, worldsCleared } from "../src/game/npcs";

describe("the cast reacts to progress", () => {
  it("mona: despair → barricade-notes hook → gratitude → ending", () => {
    const save = newSave();
    expect(npcDialogue("mona", save)!.pages[0]).toContain("Fifteen years");
    save.trophies["v1"] = { levelId: "v1" } as never;
    expect(npcDialogue("mona", save)!.pages.join(" ")).toContain(
      "barricade notes",
    );
    save.flags.clear_versionia = true;
    expect(npcDialogue("mona", save)!.pages.join(" ")).toContain("PULLED");
    save.flags.ended = true;
    expect(npcDialogue("mona", save)!.pages[0]).toContain("co-op");
  });

  it("dex: smug → cracking → surrender → redemption", () => {
    const save = newSave();
    expect(npcDialogue("dex", save)!.pages[0]).toContain("by HAND");
    save.flags.clear_versionia = true;
    expect(worldsCleared(save)).toBe(1);
    expect(npcDialogue("dex", save)!.pages.join(" ")).toContain("liability");
    save.flags.clear_octotower = true;
    expect(npcDialogue("dex", save)!.pages.join(" ")).toContain("Möbius");
    save.flags.ended = true;
    expect(npcDialogue("dex", save)!.pages.join(" ")).toContain("Teach me");
  });

  it("mom's notes warm with every letter; the recruiter counts them", () => {
    const save = newSave();
    expect(npcDialogue("momnote", save)!.pages.join(" ")).toContain(
      "coffee money",
    );
    save.trophies["v1"] = { levelId: "v1" } as never;
    expect(npcDialogue("momnote", save)!.pages[0]).toContain("TROPHY");
    save.flags.q_drone = true;
    expect(npcDialogue("recruiter", save)!.pages.join(" ")).toContain(
      "Trophies become",
    );
    save.flags.clear_versionia = true;
    expect(npcDialogue("momnote", save)!.pages[0]).toContain(
      "One reference letter",
    );
    expect(npcDialogue("recruiter", save)!.pages[0]).toContain("One letter");
  });

  it("unnamed npcs fall back to their map text", () => {
    expect(npcDialogue("randomizer", newSave())).toBeNull();
    expect(npcDialogue("spelunker", newSave())).toBeNull(); // map text carries him
  });

  it("district locals react to their own district clearing", () => {
    const save = newSave();
    expect(npcDialogue("archivist", save)!.pages.join(" ")).toContain(
      "took the index FIRST",
    );
    expect(npcDialogue("pip", save)!.pages.join(" ")).toContain("parking pass");
    expect(npcDialogue("gardener", save)!.pages.join(" ")).toContain(
      "make it pop",
    );
    save.flags.clear_versionia = true;
    save.flags.clear_octotower = true;
    save.flags.clear_commons = true;
    expect(npcDialogue("archivist", save)!.pages.join(" ")).toContain(
      "permanent collection",
    );
    expect(npcDialogue("pip", save)!.pages.join(" ")).toContain("READ");
    expect(npcDialogue("gardener", save)!.pages.join(" ")).toContain(
      "true leaves",
    );
  });

  it("syndicate notices escalate, once per cleared district", () => {
    const save = newSave();
    expect(streetNotice(save)).toBeNull();
    save.flags.clear_versionia = true;
    const n1 = streetNotice(save)!;
    expect(n1.flag).toBe("notice_1");
    save.flags.notice_1 = true;
    expect(streetNotice(save)).toBeNull(); // posted once, stays posted
    save.flags.clear_commons = true;
    const n2 = streetNotice(save)!;
    expect(n2.flag).toBe("notice_2");
    save.flags.notice_2 = true;
    expect(streetNotice(save)).toBeNull();
  });
});
