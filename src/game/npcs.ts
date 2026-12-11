/**
 * The recurring cast. DevTown only feels alive if the same faces react to your
 * progress — so every named NPC's dialogue is STAGED against the save: Mona
 * (whose barricade notes you literally pull in the Versionia boss fight), Dex
 * (the classmate who took the Syndicate's money), Roy (last human-run shop),
 * Mom (notes on the bed), and the Recruiter. Plus the Syndicate's escalating
 * street notices — the stakes answer back.
 */

import type { SaveData } from "../engine/progress";
import { MOM_NOTE, RECRUITER_BRIEF, RECRUITER_OPEN } from "./quests";

export interface NpcPages {
  title: string;
  pages: string[];
}

export function worldsCleared(save: SaveData): number {
  return ["versionia", "octotower", "commons"].filter(
    (w) => save.flags[`clear_${w}`],
  ).length;
}

const MOM_TROPHY: string[] = [
  "\"Sweetie — your first TROPHY! I told the entire bakery. Rhonda says congratulations and also 'what is a git'.\"",
  "\"Your father has started saying 'commit early, commit often' at dinner. He heard it somewhere. He has no idea what it means. He is SO proud of it.\"",
  '"Dinner\'s at seven. — Mom"',
];

const MOM_ONE_LETTER: string[] = [
  "\"One reference letter! That's one-third of a job, sweetie. I've moved the moving boxes where you can see them. For motivation. And feng shui.\"",
  "\"The Hendersons' boy came by. Dex? He looked… gray. Whatever the Syndicate pays him, it isn't enough to look that gray. Be kind to him, sweetie.\"",
  "\"Rent is still whenever-you're-ready. The 'whenever' has started tapping its foot. — Mom\"",
];

const MOM_TWO_LETTERS: string[] = [
  '"TWO letters! The first one\'s photo is on the fridge, so this one goes on the GOOD wall."',
  "\"A Nullware drone knocked, offering to 'optimize our household'. I fed it banana bread until it left. Everything important, sweetie, is learned at a bakery.\"",
  '"One more district. Dinner\'s at seven — bring your appetite and your judgment. — Mom"',
];

const MOM_ENDED: string[] = [
  '"The boxes are packed and I am FINE. I am completely fine. The onions and I are fine."',
  '"Visit on Sundays. Bring laundry if it makes you feel better. Bring the trophy photos either way."',
  '"We never doubted the judgment part, sweetie. We just wanted you to see it too. — Mom (& Dad) (& the entire bakery)"',
];

function momPages(save: SaveData): string[] {
  if (save.flags.ended) return MOM_ENDED;
  const letters = worldsCleared(save);
  if (letters >= 2) return MOM_TWO_LETTERS;
  if (letters === 1) return MOM_ONE_LETTER;
  if (Object.keys(save.trophies).length > 0) return MOM_TROPHY;
  return MOM_NOTE;
}

function monaPages(save: SaveData): string[] {
  if (save.flags.ended)
    return [
      'MONA: "First round at the co-op cafeteria is on me, teammate. Bring your transcripts — I want the MergeWraith story from the TOP."',
    ];
  if (save.flags.clear_versionia)
    return [
      'MONA: "You PULLED my barricade notes. Merged them. Two parents and everything. I read that log every morning now, like a sunrise."',
      '"The co-op hired me to review bot output. Paid work — human judgment, back on the invoice. It\'s a start, kid. You started it."',
    ];
  if (Object.keys(save.trophies).length > 0)
    return [
      "MONA: \"I heard a terminal singing on this street for the first time in months. So it's true. Someone's fighting back.\"",
      '"If you reach the Empty Archive in Versionia — I left barricade notes on the team remote before they cut my access. Pull them. Don\'t let the Eater get the last copy."',
    ];
  return [
    "MONA: \"Fifteen years of clean commits. Then one quarter of Syndicate 'optimization' and my whole team is… archived.\"",
    '"You know what their bots never kept? History. No history, no blame, no learning. Just output, forever, meaning nothing."',
    '"You\'re the kid doing it by hand? Learn the saving part first. Everything else is built on not-losing-things."',
  ];
}

function dexPages(save: SaveData): string[] {
  if (save.flags.ended)
    return [
      'DEX: "I read your trophy transcripts. All of them. Twice."',
      '"…Teach me? Not the commands — I can read a manual. The part where you cared enough to check. That part."',
    ];
  const letters = worldsCleared(save);
  if (letters >= 2)
    return [
      'DEX: "My whole agent fleet merged main into itself. My production is a Möbius strip. Nullware support is a chatbot that apologizes in iambic pentameter."',
      "\"You win. Okay? Whatever you're learning in there — it's real. And I licensed a hallucination.\"",
    ];
  if (letters === 1)
    return [
      "DEX: \"The Syndicate flagged you as a 'liability'. Congratulations…? I think that's a compliment.\"",
      "\"Unrelated: my agents keep force-pushing over each other's work and the dashboard is just… red now. It's fine. It's FINE.\"",
    ];
  return [
    "DEX: \"Well, if it isn't 'judgment'. Still typing commands by HAND? I license forty Nullware agents. Passive income. Zero effort.\"",
    "\"Don't make that face. Somebody was going to take the deal. At least I'm somebody you know.\"",
  ];
}

function royPages(save: SaveData): string[] {
  if (worldsCleared(save) >= 1)
    return [
      'ROY: "Business is UP since you started clearing districts. Turns out people shop where somebody remembers their usual."',
      '"That vending drone that parked outside every morning? Gone. You didn\'t just win fights, kid. You made room."',
    ];
  return [
    "ROY: \"Roy's Stand — last human-run shop on the street. The Syndicate's vending drones sell faster, cheaper, and colder.\"",
    "\"Coins only, friend. Bots don't carry pockets — that's how I know you're real. The stand's right there when you're buying.\"",
  ];
}

function recruiterPages(save: SaveData): string[] {
  if (!save.flags.q_drone) return RECRUITER_BRIEF;
  if (Object.keys(save.trophies).length === 0) return RECRUITER_OPEN;
  if (save.flags.ended)
    return [
      'RECRUITER BOT: "Ink\'s dry. Start Monday."',
      "\"I'd say 'don't make me regret this', but you already made the whole street proud.\"",
    ];
  const letters = worldsCleared(save);
  if (letters >= 2)
    return [
      'RECRUITER BOT: "Two letters. The offers folder on my desk has your name on it — in pencil."',
      '"Ink costs three. One district to go. The Syndicate knows it too — watch the lampposts."',
    ];
  if (letters === 1)
    return [
      'RECRUITER BOT: "One letter. The guilds don\'t vouch lightly — I watched them reject a bot with forty thousand stars."',
      '"Two districts to go, any order. The marketplace is watching. So is the Syndicate."',
    ];
  return [
    'RECRUITER BOT: "Trophies become a reference letter when a district is cleared end to end. Keep going — any order."',
    '"Three letters is a job. A job is a moving van."',
  ];
}

function archivistPages(save: SaveData): string[] {
  if (save.flags.ended)
    return [
      'THE ARCHIVIST: "I catalogued your reference letters under H, for Hired. Also under J, for Judgment. Cross-indexed, naturally."',
    ];
  if (save.flags.clear_versionia)
    return [
      "THE ARCHIVIST: \"The archive HUMS again. I'm re-shelving by hash prefix. That isn't obsessive — it's taxonomy.\"",
      '"Your merge commit is in the permanent collection now. Two parents. Beautiful bones."',
    ];
  return [
    "THE ARCHIVIST drifts between the empty shelves, cataloguing nothing.",
    '"I indexed every commit since DevTown\'s founding. The Eater took the index FIRST. It knew exactly what it was doing."',
    '"If you rebuild the team\'s remote — push before it notices. And PULL what your teammates save. Even ghosts merge."',
  ];
}

function pipPages(save: SaveData): string[] {
  if (save.flags.ended)
    return [
      "PIP: \"They're hiring my whole intern class back! With ROLES. Correctly SIZED roles. I'm going to cry into my parking pass.\"",
    ];
  if (save.flags.clear_octotower)
    return [
      'PIP: "Someone right-sized my badge to READ. I can see everything and break nothing. I have never slept better in my life."',
    ];
  return [
    'PIP (intern, badge on upside down): "First week! They gave me ADMIN on payroll. I asked for a parking pass."',
    '"I\'m scared to click anything. Is that what admin means? Being scared of yourself?"',
  ];
}

function gardenerPages(save: SaveData): string[] {
  if (save.flags.ended)
    return [
      'THE GARDENER: "I pressed your best prompt and framed it. It hangs in the potting shed, next to the first tomato."',
    ];
  if (save.flags.clear_commons)
    return [
      'THE GARDENER: "Look at this bed — goal, stack, constraint. Three true leaves on every stem. The fog doesn\'t come here anymore."',
    ];
  return [
    "THE GARDENER (a bot with a watering can): \"I grow prompts. This season's crop came up all 'make it pop'. Compost, the lot of it.\"",
    '"A good prompt needs three things in the soil: a goal, the ground it grows in, and a fence. People always forget the fence."',
  ];
}

/** staged dialogue for a named NPC, or null for one-off generic signs-with-legs */
export function npcDialogue(npc: string, save: SaveData): NpcPages | null {
  switch (npc) {
    case "momnote":
      return { title: "MOM'S NOTE", pages: momPages(save) };
    case "mona":
      return { title: "MONA — EX-ARCHIVE LEAD", pages: monaPages(save) };
    case "dex":
      return { title: "DEX — NULLWARE LICENSEE", pages: dexPages(save) };
    case "roy":
      return { title: "ROY'S STAND", pages: royPages(save) };
    case "recruiter":
      return { title: "RECRUITER BOT", pages: recruiterPages(save) };
    case "archivist":
      return { title: "THE ARCHIVIST", pages: archivistPages(save) };
    case "pip":
      return { title: "PIP — THE INTERN", pages: pipPages(save) };
    case "gardener":
      return { title: "THE PROMPT GARDENER", pages: gardenerPages(save) };
    default:
      return null;
  }
}

/**
 * The Syndicate answers back: after each cleared district a threat notice
 * appears on Main Street, once. Returns null when nothing new is posted.
 * (The app sets the returned flag after showing it.)
 */
export function streetNotice(
  save: SaveData,
): { flag: string; title: string; pages: string[] } | null {
  const letters = worldsCleared(save);
  if (letters >= 2 && !save.flags.notice_2)
    return {
      flag: "notice_2",
      title: "⚠ NULLWARE NOTICE — FINAL",
      pages: [
        "A second notice on the lamppost, the letterhead slightly singed:",
        '"FINAL WARNING. OUR AGENTS OUTNUMBER YOU TEN THOUSAND TO ONE."',
        'Scrawled beneath it, in expensive pen: "and yet none of them can merge. — D"',
        "…Dex is heckling the Syndicate now. The street is turning.",
      ],
    };
  if (letters >= 1 && !save.flags.notice_1)
    return {
      flag: "notice_1",
      title: "⚠ NULLWARE NOTICE",
      pages: [
        "Plastered to the lamppost overnight — official Syndicate letterhead:",
        '"TO THE MANUAL OPERATOR: judgment is DEPRECATED. Your activities constitute unlicensed competence. CEASE, or be optimized."',
        "Underneath, in handwriting you'll later recognize from barricade notes: \"they only send these when they're scared. — M\"",
      ],
    };
  return null;
}
