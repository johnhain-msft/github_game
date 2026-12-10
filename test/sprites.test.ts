import { describe, expect, it } from "vitest";
import { validateSprites, SPRITES } from "../src/ui/sprites";
import { COSMETICS, DECOR } from "../src/game/rewards";
import { BOT_KINDS, ALL_ENCOUNTERS } from "../src/game/worlds/registry";

describe("sprite integrity", () => {
  it("every sprite grid is well-formed (width ≤16, chars in palette)", () => {
    expect(validateSprites()).toEqual([]);
  });
  it("every cosmetic and decor item has a sprite", () => {
    for (const c of COSMETICS) expect(SPRITES[c.sprite], c.id).toBeDefined();
    for (const d of DECOR) expect(SPRITES[d.sprite], d.id).toBeDefined();
  });
  it("every bot kind and enemy portrait has a sprite", () => {
    for (const b of BOT_KINDS) expect(SPRITES[b], b).toBeDefined();
    for (const e of Object.values(ALL_ENCOUNTERS)) expect(SPRITES[e.enemy.sprite], e.id).toBeDefined();
  });
});
