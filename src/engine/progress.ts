/**
 * Progression: XP/levels/powers, per-command mastery, the crafting ladder
 * (command → skill → Skill Forge → agents), per-world GUI unlocks, trophies.
 * Pure data + functions; storage lives in the game layer.
 */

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

export interface SaveData {
  v: number;
  name: string;
  avatar: { skin: number; hair: number; jacket: number };
  xp: number;
  coins: number;
  mastery: Record<string, number>;
  skills: CraftedSkill[];
  macros: Macro[];
  agentHires: string[];
  guiUnlocked: string[];
  trophies: Record<string, TrophyData>;
  /** levelId -> cleared encounter entity indexes (gates stay open on re-entry) */
  clearedGates: Record<string, number[]>;
  flags: Record<string, boolean>;
  sound: boolean;
  seenIntro: boolean;
}

export const SAVE_V = 1;

export function newSave(): SaveData {
  return {
    v: SAVE_V,
    name: "",
    avatar: { skin: 0, hair: 0, jacket: 0 },
    xp: 0,
    coins: 0,
    mastery: {},
    skills: [],
    macros: [],
    agentHires: [],
    guiUnlocked: [],
    trophies: {},
    clearedGates: {},
    flags: {},
    sound: true,
    seenIntro: false,
  };
}

/** Flag-guarded migration — extend when SaveData changes shape. */
export function migrateSave(raw: unknown): SaveData {
  const base = newSave();
  if (!raw || typeof raw !== "object") return base;
  const s = { ...base, ...(raw as Partial<SaveData>) };
  s.v = SAVE_V;
  return s;
}

// ---------- XP / levels / powers ----------

const LEVEL_XP = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500];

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
    desc: "you run noticeably faster",
  },
  {
    level: 4,
    id: "doublejump",
    name: "Stack Overflow",
    desc: "double jump — press jump again mid-air",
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
