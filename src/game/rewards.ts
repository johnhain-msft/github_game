/**
 * The reward catalogs: cosmetics the Dev can wear (equippable/removable) and
 * decorations for the bedroom (placeable/removable). Each is earned by a
 * specific level's trophy or bought from the merchant with coins — the
 * gamification loop the room exists for.
 */

export type CosmeticSlot = "hat" | "face" | "neck";

export interface Cosmetic {
  id: string;
  name: string;
  slot: CosmeticSlot;
  sprite: string;
  /** "level:<id>" or "shop:<coins>" */
  source: string;
}

export interface Decor {
  id: string;
  name: string;
  sprite: string;
  /** tile position in the bedroom where it renders when placed */
  at: { tx: number; ty: number };
  source: string;
}

export const COSMETICS: Cosmetic[] = [
  {
    id: "cap",
    name: "Contributor Cap",
    slot: "hat",
    sprite: "cos_cap",
    source: "level:v1",
  },
  {
    id: "branchpin",
    name: "Branch Pin (hairclip)",
    slot: "face",
    sprite: "cos_pin",
    source: "level:v2",
  },
  {
    id: "mergeshades",
    name: "Conflict-Proof Shades",
    slot: "face",
    sprite: "cos_shades",
    source: "level:v3",
  },
  {
    id: "historycrown",
    name: "Crown of History",
    slot: "hat",
    sprite: "cos_crown",
    source: "level:v4",
  },
  {
    id: "visitorbadge",
    name: "Octo Tower Badge",
    slot: "neck",
    sprite: "cos_badge",
    source: "level:o1",
  },
  {
    id: "keylanyard",
    name: "Keymaster Lanyard",
    slot: "neck",
    sprite: "cos_lanyard",
    source: "level:o2",
  },
  {
    id: "hardhat",
    name: "Branch-Protection Hard Hat",
    slot: "hat",
    sprite: "cos_hardhat",
    source: "level:o3",
  },
  {
    id: "auditmonocle",
    name: "Auditor's Monocle",
    slot: "face",
    sprite: "cos_monocle",
    source: "level:o4",
  },
  {
    id: "headphones",
    name: "Pairing Headphones",
    slot: "hat",
    sprite: "cos_phones",
    source: "level:c1",
  },
  {
    id: "promptquill",
    name: "Prompt Quill (ear)",
    slot: "face",
    sprite: "cos_quill",
    source: "level:c2",
  },
  {
    id: "contextscarf",
    name: "Context Scarf",
    slot: "neck",
    sprite: "cos_scarf",
    source: "level:c3",
  },
  {
    id: "slopbane",
    name: "Slopbane Halo",
    slot: "hat",
    sprite: "cos_halo",
    source: "level:c4",
  },
    { id: "timeband", name: "Timeline Headband", slot: "hat", sprite: "cos_band", source: "level:v5" },
{
    id: "beanie",
    name: "Cozy Beanie",
    slot: "hat",
    sprite: "cos_beanie",
    source: "shop:15",
  },
  {
    id: "roundglasses",
    name: "Round Glasses",
    slot: "face",
    sprite: "cos_glasses",
    source: "shop:10",
  },
  {
    id: "bowtie",
    name: "Interview Bow Tie",
    slot: "neck",
    sprite: "cos_bowtie",
    source: "shop:12",
  },
];

export const DECOR: Decor[] = [
  {
    id: "gitposter",
    name: "Commit Graph Poster",
    sprite: "dec_poster1",
    at: { tx: 6, ty: 3 },
    source: "level:v1",
  },
  {
    id: "branchplant",
    name: "Branching Plant",
    sprite: "dec_plant",
    at: { tx: 4, ty: 6 },
    source: "level:v2",
  },
  {
    id: "mergelamp",
    name: "Lava Merge Lamp",
    sprite: "dec_lamp",
    at: { tx: 16, ty: 6 },
    source: "level:v3",
  },
  {
    id: "timelinerug",
    name: "Timeline Rug",
    sprite: "dec_rug",
    at: { tx: 10, ty: 8 },
    source: "level:v4",
  },
  {
    id: "octoplush",
    name: "Octo Plush",
    sprite: "dec_plush",
    at: { tx: 14, ty: 6 },
    source: "level:o1",
  },
  {
    id: "teamphoto",
    name: "Team Photo",
    sprite: "dec_photo",
    at: { tx: 9, ty: 3 },
    source: "level:o2",
  },
  {
    id: "shieldplaque",
    name: "Protected-Branch Plaque",
    sprite: "dec_shield",
    at: { tx: 12, ty: 3 },
    source: "level:o3",
  },
  {
    id: "greenaudit",
    name: "Framed Green Audit",
    sprite: "dec_audit",
    at: { tx: 15, ty: 3 },
    source: "level:o4",
  },
  {
    id: "copilotlamp",
    name: "Copilot Desk Light",
    sprite: "dec_deskl",
    at: { tx: 18, ty: 6 },
    source: "level:c1",
  },
  {
    id: "promptscroll",
    name: "Perfect-Prompt Scroll",
    sprite: "dec_scroll",
    at: { tx: 18, ty: 3 },
    source: "level:c2",
  },
  {
    id: "contextshelf",
    name: "Context Bookshelf",
    sprite: "dec_books",
    at: { tx: 2, ty: 4 },
    source: "level:c3",
  },
  {
    id: "slopbottrophy",
    name: "SLOPBOT Head (defused)",
    sprite: "dec_slophead",
    at: { tx: 20, ty: 6 },
    source: "level:c4",
  },
  { id: "loomframe", name: "History Loom", sprite: "dec_loom", at: { tx: 20, ty: 3 }, source: "level:v5" },
  {
    id: "stringlights",
    name: "String Lights",
    sprite: "dec_lights",
    at: { tx: 11, ty: 2 },
    source: "shop:20",
  },
  {
    id: "gamerchair",
    name: "Thinking Chair",
    sprite: "dec_chair",
    at: { tx: 7, ty: 6 },
    source: "shop:25",
  },
];

export function cosmeticById(id: string): Cosmetic | undefined {
  return COSMETICS.find((c) => c.id === id);
}

export function decorById(id: string): Decor | undefined {
  return DECOR.find((d) => d.id === id);
}

export function slotOf(id: string): string {
  return cosmeticById(id)?.slot ?? "hat";
}

export function rewardsForLevel(levelId: string): {
  cosmetics: Cosmetic[];
  decor: Decor[];
} {
  return {
    cosmetics: COSMETICS.filter((c) => c.source === `level:${levelId}`),
    decor: DECOR.filter((d) => d.source === `level:${levelId}`),
  };
}

export function shopStock(): { cosmetics: Cosmetic[]; decor: Decor[] } {
  return {
    cosmetics: COSMETICS.filter((c) => c.source.startsWith("shop:")),
    decor: DECOR.filter((d) => d.source.startsWith("shop:")),
  };
}

export function priceOf(source: string): number {
  return source.startsWith("shop:") ? parseInt(source.slice(5), 10) : 0;
}
