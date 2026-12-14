/**
 * Quests — guidance as story, one per act. A persistent quest banner walks the
 * Dev toward the next beat. Nothing is gated: impatient players can walk
 * straight into a district; the quest guides. Steps advance via flags the app
 * sets on story events.
 */

import type { SaveData } from "../engine/progress";
import type { EntitySpec } from "../engine/types";
import { actWorlds } from "./worlds/registry";

export interface QuestStep {
  flag: string;
  banner: string;
  /** which entity (in which level) the renderer crowns with a “!” beacon */
  target?: { level: string; match: (spec: EntitySpec) => boolean };
}

export interface QuestDef {
  id: string;
  act: number;
  /** quest shows its banner only while this holds */
  active: (save: SaveData) => boolean;
  steps: QuestStep[];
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
        actWorlds(1)
          .map((w) => w.id)
          .includes(s.target),
    },
  },
];

export const ACT2: QuestStep[] = [
  {
    flag: "q_foundry_door",
    banner:
      "Monday: report to the Foundry — the old blast doors on Main Street",
    target: {
      level: "street",
      match: (s) => s.kind === "door" && s.target === "foundry",
    },
  },
  {
    flag: "clear_foundry",
    banner: "work the Foundry's floors — clear the shipping district",
    target: {
      level: "street",
      match: (s) => s.kind === "door" && s.target === "foundry",
    },
  },
  {
    flag: "q_spire_door",
    banner:
      "promotion track: the Spire's elevator waits, east end of Main Street",
    target: {
      level: "street",
      match: (s) => s.kind === "door" && s.target === "spire",
    },
  },
  {
    flag: "clear_spire",
    banner: "govern the enterprise floors — clear the Spire",
    target: {
      level: "street",
      match: (s) => s.kind === "door" && s.target === "spire",
    },
  },
];

export const ACT3: QuestStep[] = [
  {
    flag: "q_academy_door",
    banner:
      "enroll at the Agent Academy — east end of Main Street (bring a live Copilot)",
    target: {
      level: "street",
      match: (s) => s.kind === "door" && s.target === "academy",
    },
  },
  {
    flag: "clear_academy",
    banner: "graduate the Academy — instructions, agents, tools, hooks, memory",
    target: {
      level: "street",
      match: (s) => s.kind === "door" && s.target === "academy",
    },
  },
  {
    flag: "q_citadel_door",
    banner: "the Citadel's doors are open. Bring your agents. End this",
    target: {
      level: "street",
      match: (s) => s.kind === "door" && s.target === "citadel",
    },
  },
  {
    flag: "clear_citadel",
    banner: "rehabilitate the Orchestrator — the Core waits on floor five",
    target: {
      level: "street",
      match: (s) => s.kind === "door" && s.target === "citadel",
    },
  },
];

export const QUESTS: QuestDef[] = [
  {
    id: "prologue",
    act: 1,
    // a cleared level ends the prologue
    active: (save) => Object.keys(save.trophies).length === 0,
    steps: PROLOGUE,
  },
  {
    id: "act2",
    act: 2,
    // the job starts once Act I's ending has played
    active: (save) => !!(save.flags.ended_act1 || save.flags.ended),
    steps: ACT2,
  },
  {
    id: "act3",
    act: 3,
    active: (save) => !!save.flags.ended_act2,
    steps: ACT3,
  },
];

/** the first unfinished step of the first active quest, or null */
export function currentQuestStep(save: SaveData): QuestStep | null {
  for (const q of QUESTS) {
    if (!q.active(save)) continue;
    const step = q.steps.find((s) => !save.flags[s.flag]);
    if (step) return step;
  }
  return null;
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
