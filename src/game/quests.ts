/**
 * The Prologue quest — onboarding as story. A persistent quest banner walks a
 * new Dev from their bed to their first terminal victory. Nothing is gated:
 * impatient players can walk straight into a district; the quest guides.
 * Steps advance via flags the app sets on story events.
 */

import type { SaveData } from "../engine/progress";

export interface QuestStep {
  flag: string;
  banner: string;
}

export const PROLOGUE: QuestStep[] = [
  {
    flag: "q_note",
    banner: "read the note on your bed (WASD walks · E reads)",
  },
  {
    flag: "q_mirror",
    banner: "check the wardrobe mirror (E) — first impressions matter",
  },
  {
    flag: "q_street",
    banner: "head out to Main Street — the door on the right (E)",
  },
  {
    flag: "q_recruiter",
    banner: "find the Recruiter Bot on Main Street (E to talk)",
  },
  {
    flag: "q_drone",
    banner: "training time: walk into the old drone by Roy's stand",
  },
  {
    flag: "q_district",
    banner: "pick a district — any order. The marquees mark the doors",
  },
];

/** current banner text, or null once the prologue is done */
export function currentQuest(save: SaveData): string | null {
  if (Object.keys(save.trophies).length > 0) return null; // a cleared level ends the prologue
  for (const step of PROLOGUE) if (!save.flags[step.flag]) return step.banner;
  return null;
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
