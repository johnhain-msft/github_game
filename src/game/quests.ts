/**
 * The Prologue quest — onboarding as story. A persistent quest banner walks a
 * new Dev from their bed to their first terminal victory. Nothing is gated:
 * impatient players can walk straight into a district; the quest guides.
 * Steps advance via flags the app sets on story events.
 */

import type { SaveData } from "../engine/progress";
import type { EntitySpec } from "../engine/types";

export interface QuestStep {
  flag: string;
  banner: string;
  /** which entity (in which level) the renderer crowns with a “!” beacon */
  target?: { level: string; match: (spec: EntitySpec) => boolean };
}

export const PROLOGUE: QuestStep[] = [
  {
    flag: "q_note",
    banner: "read the note on your bed (WASD walks · E reads)",
    target: {
      level: "home",
      match: (s) => s.kind === "npc" && s.npc === "momnote",
    },
  },
  {
    flag: "q_mirror",
    banner: "check the wardrobe mirror (E) — first impressions matter",
    target: { level: "home", match: (s) => s.kind === "mirror" },
  },
  {
    flag: "q_street",
    banner: "head out to Main Street — the door on the right (E)",
    target: {
      level: "home",
      match: (s) => s.kind === "door" && s.target === "street",
    },
  },
  {
    flag: "q_recruiter",
    banner: "find the Recruiter Bot on Main Street (E to talk)",
    target: {
      level: "street",
      match: (s) => s.kind === "npc" && s.npc === "recruiter",
    },
  },
  {
    flag: "q_drone",
    banner: "training time: walk into the old drone by Roy's stand",
    target: {
      level: "street",
      match: (s) => s.kind === "encounter" && s.encounterId === "tr-drone",
    },
  },
  {
    flag: "q_district",
    banner: "pick a district — any order. The marquees mark the doors",
    target: {
      level: "street",
      match: (s) =>
        s.kind === "door" &&
        ["versionia", "octotower", "commons"].includes(s.target),
    },
  },
];

/** the first unfinished prologue step, or null once a level has been cleared */
export function currentQuestStep(save: SaveData): QuestStep | null {
  if (Object.keys(save.trophies).length > 0) return null; // a cleared level ends the prologue
  return PROLOGUE.find((step) => !save.flags[step.flag]) ?? null;
}

/** current banner text, or null once the prologue is done */
export function currentQuest(save: SaveData): string | null {
  return currentQuestStep(save)?.banner ?? null;
}

/** entity indexes in this level that deserve the quest “!” beacon right now */
export function questMarkers(
  save: SaveData,
  levelId: string,
  entities: Array<{ index: number; spec: EntitySpec }>,
): Set<number> {
  const out = new Set<number>();
  const step = currentQuestStep(save);
  if (!step?.target || step.target.level !== levelId) return out;
  for (const e of entities) if (step.target.match(e.spec)) out.add(e.index);
  return out;
}

export const MOM_NOTE: string[] = [
  "A note, in handwriting that has signed every permission slip you ever lost:",
  '"Sweetie — coffee money is on the dresser. (I found it in your winter coat.)"',
  '"The Recruiter Bot on Main Street owes your father a favor. Go introduce yourself."',
  "\"Dinner's at seven. Rent is whenever you're ready. It has been fourteen months, sweetie. — Mom\"",
];

export const RECRUITER_BRIEF: string[] = [
  'RECRUITER BOT: "Ah. The kid from the note. Your mother is… persistent."',
  '"Here\'s the situation: the Nullware Syndicate automated every junior role in town."',
  '"Companies don\'t want hands anymore. They want judgment. Judgment is proven in the terminal."',
  '"See that decommissioned drone by Roy\'s stand? Walk into it. It boots a practice bout."',
  '"Nothing in there can hurt you. Much."',
];

export const RECRUITER_OPEN: string[] = [
  'RECRUITER BOT: "Clean work on the drone. The districts are open to you — any order."',
  '"VERSIONIA teaches git — saving, branching, merging the work itself."',
  '"OCTO TOWER teaches keeping repositories safe — access, protection, posture."',
  '"The COMMONS teaches working WITH machine minds instead of being replaced by one."',
  '"Each cleared district is a reference letter. Three letters is a job. A job is a moving van. Go."',
];
