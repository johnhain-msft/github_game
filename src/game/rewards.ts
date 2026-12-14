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
  {
    id: "timeband",
    name: "Timeline Headband",
    slot: "hat",
    sprite: "cos_band",
    source: "level:v5",
  },
  {
    id: "dockpass",
    name: "Foundry Day-Pass",
    slot: "neck",
    sprite: "cos_dockpass",
    source: "level:f1",
  },
  {
    id: "surgcap",
    name: "History Surgeon's Cap",
    slot: "hat",
    sprite: "cos_surgcap",
    source: "level:f3",
  },
  {
    id: "ruleribbon",
    name: "Ruleset Ribbon",
    slot: "neck",
    sprite: "cos_ribbon",
    source: "level:s2",
  },
  {
    id: "scanvisor",
    name: "Scanner Visor",
    slot: "face",
    sprite: "cos_visor",
    source: "level:s4",
  },
  {
    id: "compcrown",
    name: "Governance Crown",
    slot: "hat",
    sprite: "cos_compcrown",
    source: "level:s6",
  },
  {
    id: "skillbadge",
    name: "Skill-Author Badge",
    slot: "neck",
    sprite: "cos_skillbadge",
    source: "level:a2",
  },
  {
    id: "hookcharm",
    name: "Lifecycle Hook Charm",
    slot: "face",
    sprite: "cos_hookcharm",
    source: "level:a4",
  },
  {
    id: "speclens",
    name: "Spec Lens",
    slot: "face",
    sprite: "cos_speclens",
    source: "level:n2",
  },
  {
    id: "funnelcap",
    name: "Signal Funnel Cap",
    slot: "hat",
    sprite: "cos_funnelcap",
    source: "level:n4",
  },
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
  {
    id: "loomframe",
    name: "History Loom",
    sprite: "dec_loom",
    at: { tx: 20, ty: 3 },
    source: "level:v5",
  },
  {
    id: "taggedcrate",
    name: "Tagged Crate (v1.0)",
    sprite: "dec_crate",
    at: { tx: 13, ty: 8 },
    source: "level:f2",
  },
  {
    id: "bisectlens",
    name: "Bisect Lens",
    sprite: "dec_lens",
    at: { tx: 5, ty: 5 },
    source: "level:f4",
  },
  {
    id: "ownersplaque",
    name: "CODEOWNERS Plaque",
    sprite: "dec_owners",
    at: { tx: 13, ty: 3 },
    source: "level:f5",
  },
  {
    id: "pipemodel",
    name: "Model Pipeline",
    sprite: "dec_pipe",
    at: { tx: 17, ty: 8 },
    source: "level:f6",
  },
  {
    id: "switchpanel",
    name: "Webhook Switchboard",
    sprite: "dec_switch",
    at: { tx: 3, ty: 3 },
    source: "level:s1",
  },
  {
    id: "apiorrery",
    name: "API Orrery",
    sprite: "dec_orrery",
    at: { tx: 8, ty: 5 },
    source: "level:s3",
  },
  {
    id: "orgchart",
    name: "Living Org Chart",
    sprite: "dec_chart",
    at: { tx: 17, ty: 3 },
    source: "level:s5",
  },
  {
    id: "bazaarlantern",
    name: "Bazaar Lantern",
    sprite: "dec_lantern",
    at: { tx: 21, ty: 8 },
    source: "level:s7",
  },
  {
    id: "agentsmdframe",
    name: "Framed AGENTS.md",
    sprite: "dec_agentsmd",
    at: { tx: 7, ty: 2 },
    source: "level:a1",
  },
  {
    id: "mcpport",
    name: "MCP Port Hub",
    sprite: "dec_mcpport",
    at: { tx: 10, ty: 5 },
    source: "level:a3",
  },
  {
    id: "diploma",
    name: "Academy Diploma",
    sprite: "dec_diploma",
    at: { tx: 15, ty: 2 },
    source: "level:a5",
  },
  {
    id: "swarmjar",
    name: "Swarm in a Jar",
    sprite: "dec_swarmjar",
    at: { tx: 19, ty: 5 },
    source: "level:n1",
  },
  {
    id: "gatemodel",
    name: "Four-Gate Model",
    sprite: "dec_gatemodel",
    at: { tx: 4, ty: 2 },
    source: "level:n3",
  },
  {
    id: "orchcore",
    name: "The Orchestrator's Core (dormant)",
    sprite: "dec_orchcore",
    at: { tx: 11, ty: 6 },
    source: "level:n5",
  },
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
