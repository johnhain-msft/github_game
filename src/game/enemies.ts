/** The Nullware Syndicate — rogue AIs flooding the marketplace. Encounter enemies. */

import type { EnemyDef } from "../engine/encounter";

export const ENEMIES: Record<string, EnemyDef> = {
  drone: {
    id: "drone",
    name: "TR-41N-R",
    sprite: "camby",
    taunt:
      "TRAINING MODE ENGAGED. DO NOT BE ALARMED. ALARM IS SCHEDULED LATER.",
    attack: "bonks you gently with a foam dart!",
  },
  untracked: {
    id: "untracked",
    name: "The Untracked",
    sprite: "ghost",
    taunt: "Your work? Never heard of it. It was never saved anywhere…",
    attack: "scatters your uncommitted changes to the wind!",
  },
  forkPhantom: {
    id: "forkPhantom",
    name: "Fork Phantom",
    sprite: "phantom",
    taunt: "One timeline is so limiting. Let's make a mess of several!",
    attack: "splits reality and hides your files in the wrong branch!",
  },
  mergeWraith: {
    id: "mergeWraith",
    name: "MergeWraith",
    sprite: "wraith",
    taunt: "<<<<<<< your hopes ======= my chaos >>>>>>>",
    attack: "slams two histories together right on your head!",
  },
  timeTangler: {
    id: "timeTangler",
    name: "The Time Tangler",
    sprite: "phantom",
    taunt:
      "Your history is SPAGHETTI. Merge bubbles all the way down. Unreadable. Beautiful.",
    attack: "knots another branch into the timeline!",
  },
  historyEater: {
    id: "historyEater",
    name: "HISTORY-EATER v9",
    sprite: "eater",
    taunt:
      "I devoured this team's past. Without a shared history, humans are nothing.",
    attack: "gnaws another commit out of the team's timeline!",
  },
  permissionLeech: {
    id: "permissionLeech",
    name: "Permission Leech",
    sprite: "leech",
    taunt: "Admin for everyone! Keys under every doormat! What could go wrong?",
    attack: "hands your admin keys to a stranger!",
  },
  oversharer: {
    id: "oversharer",
    name: "The Oversharer",
    sprite: "eye",
    taunt: "Private repos are just public repos that haven't been leaked yet!",
    attack: "broadcasts your secrets to the whole marketplace!",
  },
  unreviewed: {
    id: "unreviewed",
    name: "The Unreviewed",
    sprite: "golem",
    taunt:
      "Reviews are friction! I merge straight to main, instantly, forever.",
    attack: "force-pushes a 40,000-line change into main!",
  },
  detachedHead: {
    id: "detachedHead",
    name: "The Detached HEAD",
    sprite: "dhead",
    taunt:
      "I point at a commit no branch remembers. Like me. Find the words, or drift forever.",
    attack: "drifts through you, cold as an unnamed commit!",
  },
  phantomAdmin: {
    id: "phantomAdmin",
    name: "The Phantom Admin",
    sprite: "spectre",
    taunt: "I was never added. I was never logged. I am simply… in.",
    attack: "forges another admin badge in your name!",
  },
  promptSphinx: {
    id: "promptSphinx",
    name: "The Prompt Sphinx",
    sprite: "sphinx",
    taunt: "I eat 'make it better' for breakfast. Ask me something REAL.",
    attack: "answers a question you didn't ask, at devastating length!",
  },
  vaguePrompt: {
    id: "vaguePrompt",
    name: "Vague Prompt Vapor",
    sprite: "vapor",
    taunt: "just, like… make it better? you know what I mean…",
    attack: "fogs your screen with plausible nonsense!",
  },
  contextThief: {
    id: "contextThief",
    name: "Context Thief",
    sprite: "thief",
    taunt: "An assistant that can't see your code is MY kind of assistant.",
    attack: "swipes the files your copilot needed to help you!",
  },
  slopbot: {
    id: "slopbot",
    name: "SLOPBOT 9000",
    sprite: "slopbot",
    taunt:
      "The marketplace will drown in my unreviewed, unprompted, ungrounded SLOP.",
    attack: "dumps a landfill of AI slop on the marketplace!",
  },
};
