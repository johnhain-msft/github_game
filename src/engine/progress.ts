/**
 * Progression: XP/levels/powers, per-command mastery, the crafting ladder
 * (command → skill → Skill Forge → agent cards), per-world GUI unlocks,
 * trophies. Pure data + functions; storage lives in the game layer.
 */

import {
  slug,
  type ModuleId,
  type PlayerAgent,
  type PlayerSkillCard,
} from "./agents";

export interface CraftedSkill {
  name: string;
  command: string;
}

export interface Macro {
  name: string;
  commands: string[];
}

export interface TrophyData {
  levelId: string;
  world: string;
  levelName: string;
  grade: "S" | "A" | "B";
  timeMs: number;
  heartsLost: number;
  hintsUsed: number;
  transcript: string[];
  lessons: string[];
  dateISO: string;
}

export interface Wardrobe {
  unlocked: string[];
  equipped: string[];
}

export interface RoomDecor {
  unlocked: string[];
  placed: string[];
}

export interface SaveData {
  v: number;
  name: string;
  avatar: { skin: number; hair: number; jacket: number; style: number };
  cosmetics: Wardrobe;
  decor: RoomDecor;
  xp: number;
  coins: number;
  mastery: Record<string, number>;
  skills: CraftedSkill[];
  macros: Macro[];
  /** authored agent cards — the Forge's output (replaced agentHires in v5) */
  agents: PlayerAgent[];
  skillCards: PlayerSkillCard[];
  /** which agent (if any) walks the town as your companion */
  companion: { agentId: string | null };
  modulesUnlocked: ModuleId[];
  guiUnlocked: string[];
  trophies: Record<string, TrophyData>;
  /** levelId -> cleared encounter "tx,ty" keys (gates stay open on re-entry) */
  clearedGates: Record<string, string[]>;
  /** levelId -> coin "tx,ty" keys collected. Coins exist ONCE — no respawn farming */
  coinsTaken: Record<string, string[]>;
  /** total terminal fights entered — the combat-rules banner retires after a few */
  fightsSeen: number;
  flags: Record<string, boolean>;
  sound: boolean;
  seenIntro: boolean;
}

export const SAVE_V = 6;

export function newSave(): SaveData {
  return {
    v: SAVE_V,
    name: "",
    avatar: { skin: 0, hair: 0, jacket: 0, style: 0 },
    cosmetics: { unlocked: [], equipped: [] },
    decor: { unlocked: [], placed: [] },
    xp: 0,
    coins: 0,
    mastery: {},
    skills: [],
    macros: [],
    agents: [],
    skillCards: [],
    companion: { agentId: null },
    modulesUnlocked: [],
    guiUnlocked: [],
    trophies: {},
    clearedGates: {},
    coinsTaken: {},
    fightsSeen: 0,
    flags: {},
    sound: true,
    seenIntro: false,
  };
}

/** Flag-guarded migration — extend when SaveData changes shape. */
export function migrateSave(raw: unknown): SaveData {
  const base = newSave();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<SaveData>;
  const s = { ...base, ...r };
  // v1 -> v2: nested reward structures and the hair-style field arrived
  // v2 -> v3: coinsTaken arrived (defaulted by the base spread above)
  s.avatar = { ...base.avatar, ...r.avatar };
  s.cosmetics = { ...base.cosmetics, ...r.cosmetics };
  s.decor = { ...base.decor, ...r.decor };
  // v3 -> v4: endings became per-act; the old single flag means Act I ended
  s.flags = { ...r.flags };
  if (s.flags.ended && !s.flags.ended_act1) s.flags.ended_act1 = true;
  // v4 -> v5: hired agents became authored agent cards (same combat behavior)
  const hires = (raw as { agentHires?: string[] }).agentHires ?? [];
  if (!Array.isArray(r.agents) || !r.agents.length) {
    s.agents = hires.map((n) => ({
      id: slug(n),
      name: n,
      description: `Runs the "${n}" macro at the start of every fight.`,
      instructions: "",
      tools: [n],
      triggers: ["fight-start" as const],
      module: null,
      fromMacro: n,
      createdISO: "",
    }));
  }
  s.skillCards = Array.isArray(r.skillCards) ? r.skillCards : [];
  s.companion = { ...base.companion, ...r.companion };
  s.modulesUnlocked = Array.isArray(r.modulesUnlocked) ? r.modulesUnlocked : [];
  // v5 -> v6: coins/gates are keyed by "tx,ty" instead of placement index —
  // indexes shift when a map is edited and ended up hiding the wrong entities.
  // The game layer (loadSave) converts salvageable indexes beforehand; any
  // numeric entries that reach this point are stale and must be dropped.
  s.clearedGates = coordMapOnly(r.clearedGates);
  s.coinsTaken = coordMapOnly(r.coinsTaken);
  s.fightsSeen = typeof r.fightsSeen === "number" ? r.fightsSeen : 0;
  s.v = SAVE_V;
  return s;
}

/** keep only "tx,ty" string entries; legacy numeric indexes are dropped */
function coordMapOnly(m: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!m || typeof m !== "object") return out;
  for (const [level, keys] of Object.entries(m)) {
    if (!Array.isArray(keys)) continue;
    const coords = keys.filter(
      (k): k is string => typeof k === "string" && /^\d+,\d+$/.test(k),
    );
    if (coords.length) out[level] = coords;
  }
  return out;
}

// ---------- rewards: cosmetics (worn) + decor (placed in your room) ----------

export function unlockCosmetic(save: SaveData, id: string): boolean {
  if (save.cosmetics.unlocked.includes(id)) return false;
  save.cosmetics.unlocked.push(id);
  return true;
}

export function toggleEquip(
  save: SaveData,
  id: string,
  slotOf: (id: string) => string,
): void {
  if (!save.cosmetics.unlocked.includes(id)) return;
  if (save.cosmetics.equipped.includes(id)) {
    save.cosmetics.equipped = save.cosmetics.equipped.filter((e) => e !== id);
    return;
  }
  const slot = slotOf(id);
  save.cosmetics.equipped = save.cosmetics.equipped.filter(
    (e) => slotOf(e) !== slot,
  );
  save.cosmetics.equipped.push(id);
}

export function unlockDecor(save: SaveData, id: string): boolean {
  if (save.decor.unlocked.includes(id)) return false;
  save.decor.unlocked.push(id);
  return true;
}

export function togglePlaced(save: SaveData, id: string): void {
  if (!save.decor.unlocked.includes(id)) return;
  save.decor.placed = save.decor.placed.includes(id)
    ? save.decor.placed.filter((d) => d !== id)
    : [...save.decor.placed, id];
}

// ---------- XP / levels / powers ----------

const LEVEL_XP = [
  0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 4900, 5900, 7000,
  8200, 9500, 10900, 12400, 14000, 15700,
];

export function levelForXp(xp: number): number {
  let lvl = 1;
  for (let i = 1; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) lvl = i + 1;
  return lvl;
}

export function xpToNext(xp: number): { have: number; need: number } {
  const lvl = levelForXp(xp);
  const cur = LEVEL_XP[lvl - 1] ?? 0;
  const next = LEVEL_XP[lvl] ?? LEVEL_XP[LEVEL_XP.length - 1] + 800;
  return { have: xp - cur, need: next - cur };
}

export interface Power {
  level: number;
  id: string;
  name: string;
  desc: string;
}

export const POWERS: Power[] = [
  {
    level: 2,
    id: "heart3",
    name: "Side Project Stamina",
    desc: "+1 heart (3 total)",
  },
  {
    level: 3,
    id: "dash",
    name: "Refactor Sprint",
    desc: "you walk 15% faster",
  },
  {
    level: 4,
    id: "magnet",
    name: "Coin Magnet",
    desc: "nearby coins leap into your pockets",
  },
  {
    level: 5,
    id: "heart4",
    name: "Code Review Calm",
    desc: "+1 heart (4 total)",
  },
  {
    level: 6,
    id: "duck",
    name: "Rubber Duck",
    desc: "the first hint of each fight is on the duck (doesn't count)",
  },
  {
    level: 7,
    id: "heart5",
    name: "Production Nerves",
    desc: "+1 heart (5 total)",
  },
  {
    level: 9,
    id: "haggler",
    name: "Regular Customer",
    desc: "Roy knocks 20% off everything at the stand",
  },
  {
    level: 12,
    id: "agentdock",
    name: "Companion Bay",
    desc: "a companion bay hums to life at the Skill Bench (its occupant arrives with the Agent Forge)",
  },
  {
    level: 15,
    id: "duck2",
    name: "Duck Deux",
    desc: "a second rubber duck — two free hints per fight don't count",
  },
];

export function powersFor(xp: number): Power[] {
  const lvl = levelForXp(xp);
  return POWERS.filter((p) => p.level <= lvl);
}

export function hasPower(save: SaveData, id: string): boolean {
  return powersFor(save.xp).some((p) => p.id === id);
}

export function maxHearts(save: SaveData): number {
  let h = 2;
  if (hasPower(save, "heart3")) h++;
  if (hasPower(save, "heart4")) h++;
  if (hasPower(save, "heart5")) h++;
  return h;
}

// ---------- mastery + crafting ladder ----------

export const MASTERY_TO_CRAFT = 3;
export const SKILLS_TO_FORGE = 3;
export const MACROS_TO_AGENTS = 2;

export function noteMastery(save: SaveData, credits: string[]): void {
  for (const c of credits) save.mastery[c] = (save.mastery[c] ?? 0) + 1;
}

export function craftable(save: SaveData): string[] {
  return Object.entries(save.mastery)
    .filter(
      ([cmd, n]) =>
        n >= MASTERY_TO_CRAFT && !save.skills.some((s) => s.command === cmd),
    )
    .map(([cmd]) => cmd)
    .sort();
}

export function craftSkill(
  save: SaveData,
  command: string,
  name: string,
): CraftedSkill | null {
  if (!craftable(save).includes(command)) return null;
  const skill = { name: name || command, command };
  save.skills.push(skill);
  return skill;
}

export function forgeUnlocked(save: SaveData): boolean {
  return save.skills.length >= SKILLS_TO_FORGE;
}

export function forgeMacro(
  save: SaveData,
  name: string,
  commands: string[],
): Macro | null {
  if (!forgeUnlocked(save) || commands.length < 2) return null;
  const macro = { name, commands };
  save.macros.push(macro);
  return macro;
}

export function agentsUnlocked(save: SaveData): boolean {
  return save.macros.length >= MACROS_TO_AGENTS;
}

// ---------- agent cards (the Forge) ----------

export const MAX_AGENTS = 6;

/** author a new agent card; null when the Forge is locked, full, or the id taken */
export function createAgent(
  save: SaveData,
  card: Omit<PlayerAgent, "id">,
): PlayerAgent | null {
  if (!agentsUnlocked(save)) return null;
  if (save.agents.length >= MAX_AGENTS) return null;
  const id = slug(card.name);
  if (save.agents.some((a) => a.id === id)) return null;
  const agent: PlayerAgent = { ...card, id };
  save.agents.push(agent);
  // your first card wakes the companion bay: follow + fetch come free
  for (const m of ["follow", "fetch"] as const)
    if (!save.modulesUnlocked.includes(m)) save.modulesUnlocked.push(m);
  return agent;
}

export function deleteAgent(save: SaveData, id: string): void {
  save.agents = save.agents.filter((a) => a.id !== id);
  if (save.companion.agentId === id) save.companion.agentId = null;
}

/** deploy an agent to town (null = recall). Needs an equipped, unlocked module. */
export function deployCompanion(save: SaveData, id: string | null): boolean {
  if (id === null) {
    save.companion.agentId = null;
    return true;
  }
  const a = save.agents.find((x) => x.id === id);
  if (!a?.module || !save.modulesUnlocked.includes(a.module)) return false;
  save.companion.agentId = id;
  return true;
}

export function unlockModule(save: SaveData, id: ModuleId): boolean {
  if (save.modulesUnlocked.includes(id)) return false;
  save.modulesUnlocked.push(id);
  return true;
}

/** GUI unlock: a world's panel opens once its core commands are each mastered once. */
export function guiReady(save: SaveData, required: string[]): boolean {
  return required.every((c) => (save.mastery[c] ?? 0) >= 1);
}

// ---------- trophies ----------

export function gradeRun(
  heartsLost: number,
  hintsUsed: number,
): "S" | "A" | "B" {
  if (heartsLost === 0 && hintsUsed === 0) return "S";
  if (heartsLost <= 1 && hintsUsed <= 3) return "A";
  return "B";
}
