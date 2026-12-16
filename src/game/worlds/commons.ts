/**
 * Copilot Commons — working WITH an AI assistant: what it is, prompt craft,
 * context & custom instructions, and the SLOPBOT finale. The enemies are AI
 * misused; the lesson is that a grounded, well-driven assistant beats both.
 */

import type { EncounterDef } from "../../engine/encounter";
import type { LevelData } from "../../engine/types";
import { ENEMIES } from "../enemies";
import { ran } from "./helpers";

export const COMMONS_ENCOUNTERS: EncounterDef[] = [
  {
    id: "c-meet",
    world: "commons",
    enemy: ENEMIES.vaguePrompt,
    intro: [
      'A fog rolls through the Commons, whispering "just… make an app… or whatever…"',
      'VAGUE PROMPT VAPOR: "Specifics are a prison! Gesture at what you want!"',
      "Meet your copilot properly — ask it real questions.",
    ],
    objectives: [
      {
        id: "explain",
        ai: {
          goal: "PASS if the player asked you to explain any git/GitHub concept or command (rebase, merge, push, anything dev-related) — answer it well and concretely.",
        },
        desc: "Ask Copilot to explain a command you've been typing on faith: git rebase",
        check: (v) => v.copilot.explained.some((e) => e.includes("rebase")),
        hints: ['the CLI has an explainer: gh copilot explain "git rebase"'],
        teach:
          "an assistant is a tireless explainer — paste the thing you don't understand, never nod along.",
        credit: ["gh copilot explain"],
        xp: 15,
      },
      {
        id: "suggest",
        ai: {
          goal: "PASS if the player asked you to suggest how to do a task (e.g. undo a commit, create a branch) — include the actual command in your answer.",
        },
        desc: "Ask it to SUGGEST how to undo your last commit",
        check: (v) => v.copilot.suggested.some((s) => s.includes("undo")),
        hints: [
          'describe the goal, not the command: gh copilot suggest "undo my last commit"',
        ],
        teach:
          "suggestions are drafts. You stay the reviewer — run nothing you can't explain back.",
        credit: ["gh copilot suggest"],
        xp: 15,
      },
    ],
    outro: ['The vapor thins. "you… asked FOLLOW-UP questions? unfair…"'],
    solution: [
      'gh copilot explain "git rebase"',
      'gh copilot suggest "undo my last commit"',
    ],
  },
  {
    id: "c-prompt",
    world: "commons",
    enemy: ENEMIES.vaguePrompt,
    intro: [
      "The vapor condenses into a storm of shrugs.",
      '"make it better!! you know!! the thing!!" — it\'s attacking with its own prompts.',
      "Duel it: craft a prompt with a GOAL, the STACK, and a CONSTRAINT.",
    ],
    setup: (v) => {
      v.env.fs["login.ts"] =
        "export function login(user: string, pw: string) { /* 120 lines of spaghetti */ }";
      v.copilot.setRubric({
        need: 3,
        items: [
          {
            key: "a goal verb",
            any: [
              "refactor",
              "simplify",
              "clean up",
              "split",
              "rework",
              "restructure",
              "improve",
              "tidy",
              "rewrite",
              "modernize",
              "break up",
              "modularize",
              "decompose",
              "extract",
              "organize",
              "clean",
            ],
            why: "lead with the action you want taken",
          },
          {
            key: "the stack",
            any: ["typescript", "ts", "type script", "javascript"],
            why: "name the language/framework so the answer compiles",
          },
          {
            key: "a constraint",
            any: [
              "without changing",
              "keep the",
              "behavior",
              "api",
              "same signature",
              "without breaking",
              "don't break",
              "do not break",
              "no breaking",
              "preserve",
              "maintain",
              "keep it working",
              "stay compatible",
              "backward",
              "compatible",
              "tests still pass",
              "public api",
              "behaviour",
              "same output",
              "not change",
              "no regressions",
              "still works",
              "keep working",
              "break nothing",
            ],
            why: "say what must NOT change — that's what makes it safe",
          },
        ],
      });
    },
    objectives: [
      {
        id: "duel",
        ai: {
          goal: "PASS only if their message is a well-formed prompt containing all three: (1) a clear action/goal, (2) the language or stack (TypeScript/JS), and (3) a constraint on what must not change or break. Otherwise RETRY naming exactly what's missing.",
        },
        desc: 'Win the prompt duel: prompt "..." scoring 3/3 (goal + stack + constraint)',
        check: (v) => v.copilot.promptPassed,
        hints: [
          "three ingredients: what to do, what it's written in, what must not change.",
          'shape: prompt "refactor … TypeScript … without changing the public API"',
          'full example: prompt "refactor login.ts in TypeScript without changing the API"',
        ],
        teach:
          "goal + context + constraints: the difference between an essay of mush and a usable diff.",
        credit: ["prompt"],
        xp: 30,
      },
      {
        id: "iterate",
        ai: {
          goal: "PASS if this is a second, refined prompt that still contains goal + stack + constraint — they are practicing iteration. If it's their first attempt or missing a piece, RETRY.",
        },
        desc: "Prompts are drafts too — fire one more refined prompt (any 3/3 again)",
        check: (v) =>
          v.copilot.promptPassed &&
          v.env.history.filter((h) => h.startsWith("prompt ")).length >= 2,
        hints: [
          'tweak your winning prompt and send it again — e.g. add "split it into small functions"',
        ],
        teach:
          "the loop is prompt → read → refine. One-shot prompting is a myth; iteration is the skill.",
        credit: ["prompt"],
        xp: 15,
      },
    ],
    outro: [
      "The storm collapses into a single, well-formed question — then silence. Duel won.",
    ],
    solution: [
      'prompt "refactor login.ts in TypeScript without changing the API"',
      'prompt "refactor login.ts in TypeScript, split into small functions, keep the API"',
    ],
  },
  {
    id: "c-context",
    world: "commons",
    enemy: ENEMIES.contextThief,
    intro: [
      "Your copilot keeps answering questions about code it CANNOT SEE.",
      'CONTEXT THIEF: "I stole its eyes! Now it hallucinates beautifully!"',
      "Give the assistant its sight back: context, then instructions.",
    ],
    setup: (v) => {
      v.env.fs["billing.ts"] =
        "export function charge(cents: number) { return cents * 1.3; /* ??? mystery markup */ }";
      v.env.fs["STYLE.md"] =
        "team style: TypeScript strict, no any, small functions";
      v.copilot.setRubric({
        need: 2,
        needContext: ["billing.ts"],
        needInstructions: ["typescript", "strict", "small functions", "no any"],
        items: [
          {
            key: "a goal verb",
            any: [
              "explain",
              "document",
              "find",
              "describe",
              "tell me",
              "what does",
              "what is",
              "why",
              "walk me",
              "clarify",
              "figure out",
              "understand",
            ],
            why: "what should it do with the file?",
          },
          {
            key: "the target",
            any: [
              "billing",
              "charge",
              "markup",
              "1.3",
              "fee",
              "multiplier",
              "price",
              "cents",
              "cost",
            ],
            why: "point at the code you mean",
          },
        ],
      });
    },
    objectives: [
      {
        id: "look",
        desc: "Look around (ls) and read the mystery file (cat billing.ts)",
        check: (v) => ran(v, "ls") && ran(v, "cat billing.ts"),
        hints: [
          "ls, then cat billing.ts — know what you're about to show the AI.",
        ],
        teach:
          "you are the context curator. Garbage in context, garbage in answers.",
        xp: 10,
      },
      {
        id: "context",
        desc: "Add billing.ts to Copilot's context",
        check: (v) => v.copilot.contextFiles.includes("billing.ts"),
        hints: ["context add billing.ts"],
        teach:
          "assistants only know what you show them — context is their entire field of vision.",
        credit: ["context add"],
        xp: 15,
      },
      {
        id: "instructions",
        desc: "Set custom instructions matching the team style (read STYLE.md)",
        check: (v) => {
          const i = v.copilot.instructions.toLowerCase();
          return ["typescript", "strict", "small functions", "no any"].some(
            (k) => i.includes(k),
          );
        },
        hints: [
          "cat STYLE.md — then bake it in once instead of repeating it forever.",
          'instructions set "TypeScript strict, no any, small functions"',
        ],
        teach:
          "custom instructions ride along with every prompt — write house rules once, benefit always.",
        credit: ["instructions set"],
        xp: 20,
      },
      {
        id: "grounded",
        ai: {
          goal: "PASS if they ask a grounded question about billing.ts / the mysterious 1.3 markup in the charge function — i.e., a question about the code they shared with you. Answer it as if you can see the file (a charge function multiplying cents by 1.3).",
        },
        desc: "Now ask a grounded question about the mystery markup (win the 2/2 duel)",
        check: (v) => v.copilot.promptPassed,
        hints: ['prompt "explain the markup in billing.ts"'],
        teach:
          "same model, night-and-day answer — the difference was everything you set up first.",
        credit: ["prompt"],
        xp: 20,
      },
    ],
    outro: [
      "The Thief drops a sack of stolen file handles and flees. Your copilot blinks, and SEES.",
    ],
    solution: [
      "ls",
      "cat billing.ts",
      "context add billing.ts",
      "cat STYLE.md",
      'instructions set "TypeScript strict, no any, small functions"',
      'prompt "explain the markup in billing.ts"',
    ],
  },
  {
    id: "c-boss",
    world: "commons",
    enemy: ENEMIES.slopbot,
    intro: [
      "The Commons square. A dumpster-sized bot is spraying unreviewed AI code over everything.",
      'SLOPBOT 9000: "VOLUME beats QUALITY! No context! No review! SHIP THE SLOP!"',
      "Beat it with the full discipline: context → instructions → sharp prompt → reviewed slash-commands.",
    ],
    setup: (v) => {
      v.env.fs["parser.ts"] =
        "export function parse(x: string) { return JSON.parse(x); } // crashes on bad input";
      v.copilot.setRubric({
        need: 3,
        needContext: ["parser.ts"],
        items: [
          {
            key: "a goal verb",
            any: [
              "harden",
              "fix",
              "handle",
              "guard",
              "protect",
              "defend",
              "validate",
              "sanitize",
              "make safe",
              "robust",
              "catch",
              "wrap",
              "try",
            ],
            why: "say what to do about the crash",
          },
          {
            key: "the failure",
            any: [
              "bad input",
              "invalid",
              "crash",
              "error",
              "throws",
              "malformed",
              "garbage",
              "unexpected",
              "edge case",
              "fails",
              "failure",
              "breaks",
              "bad json",
              "not json",
              "empty",
            ],
            why: "name the failure you're defending against",
          },
          {
            key: "a quality bar",
            any: [
              "test",
              "tests",
              "typescript",
              "no any",
              "typed",
              "coverage",
              "assert",
              "unit test",
              "spec",
              "proof",
              "verify",
            ],
            why: "demand proof — tests or types",
          },
        ],
      });
    },
    objectives: [
      {
        id: "arm",
        desc: "Arm your copilot: parser.ts into context",
        check: (v) => v.copilot.contextFiles.includes("parser.ts"),
        hints: ["context add parser.ts"],
        teach:
          "grounding first — slop is what happens when generation outruns context.",
        credit: ["context add"],
        xp: 15,
      },
      {
        id: "sharp",
        ai: {
          goal: "PASS only if their message asks to harden/fix the parser against bad input AND demands proof (tests, types, or validation). Otherwise RETRY naming the missing half.",
        },
        desc: "Land the 3/3 prompt: goal + the failure mode + a quality bar",
        check: (v) => v.copilot.promptPassed,
        hints: [
          "what to do, what breaks, and what proves the fix.",
          'prompt "harden parser.ts against bad input and add tests"',
        ],
        teach:
          "that prompt would produce a reviewable diff — not a landfill. Precision is anti-slop.",
        credit: ["prompt"],
        xp: 25,
      },
      {
        id: "tests",
        desc: "Make it prove itself: run /tests on parser.ts",
        check: (v) => (v.copilot.usedSlash["/tests"] ?? 0) >= 1,
        hints: ["/tests parser.ts"],
        teach:
          "generated code gets generated tests — and YOU read both before anything merges.",
        credit: ["/tests"],
        xp: 20,
      },
      {
        id: "review",
        desc: "Finish it: run /explain on parser.ts — never ship what you can't explain",
        check: (v) => (v.copilot.usedSlash["/explain"] ?? 0) >= 1,
        hints: ["/explain parser.ts"],
        teach:
          "the human review IS the moat. AI accelerates you; it never replaces your judgment.",
        credit: ["/explain"],
        xp: 20,
      },
    ],
    outro: [
      'SLOPBOT chokes mid-spray. "context?? constraints?? TESTS?! this is… ENGINEERING—"',
      "It collapses into a tidy, well-documented pile of parts.",
      "The Commons' fountain runs clear again. Reviewed code only.",
    ],
    solution: [
      "context add parser.ts",
      'prompt "harden parser.ts against bad input and add tests"',
      "/tests parser.ts",
      "/explain parser.ts",
    ],
  },
  {
    id: "c-sphinx",
    world: "commons",
    enemy: ENEMIES.promptSphinx,
    intro: [
      "A golden figure reclines on a plinth the fog refuses to touch. It yawns at your approach.",
      "THE PROMPT SPHINX: \"Travelers ask me 'make it better'. I eat them. Politely. Ask me something REAL about my riddle.\"",
      "(optional shrine — treasure for a perfectly-formed question. The storm taught you the shape.)",
    ],
    setup: (v) => {
      v.env.fs["riddle.ts"] =
        "export const answer = 42; // the sphinx will not say why";
      v.copilot.setRubric({
        need: 3,
        needContext: ["riddle.ts"],
        items: [
          {
            key: "a goal verb",
            any: [
              "explain",
              "decipher",
              "describe",
              "interpret",
              "unravel",
              "clarify",
              "tell me",
              "walk me",
              "figure out",
              "understand",
            ],
            why: "ask for an action, not a vibe",
          },
          {
            key: "the riddle",
            any: ["riddle", "answer", "42", "constant", "meaning", "why"],
            why: "point at the thing you actually want decoded",
          },
          {
            key: "an audience",
            any: [
              "plain english",
              "beginner",
              "simple",
              "simply",
              "step by step",
              "one paragraph",
              "briefly",
              "concise",
              "like i'm",
              "short",
            ],
            why: "say who the answer is for — shape follows audience",
          },
        ],
      });
    },
    objectives: [
      {
        id: "tribute",
        desc: "Pay the tribute of sight: give your copilot eyes on riddle.ts",
        check: (v) => v.copilot.contextFiles.includes("riddle.ts"),
        hints: [
          "the sphinx's riddle is a file. Your copilot can't answer about code it can't see.",
          "type: context add riddle.ts",
        ],
        teach: "tribute accepted. The sphinx pretends not to be impressed.",
        credit: ["context add"],
        xp: 15,
      },
      {
        id: "riddle",
        ai: {
          goal: "PASS only if their message is a well-formed grounded question about riddle.ts / the constant 42: it must contain (1) a clear action like explain or decipher, (2) a reference to the riddle/answer/42, and (3) an audience or format constraint (plain english, briefly, for a beginner…). Otherwise RETRY naming what's missing. Answer the riddle with sphinx-like dignity.",
        },
        desc: 'Ask the perfect question: prompt "…" scoring 3/3 (goal + the riddle + an audience)',
        check: (v) => v.copilot.promptPassed,
        hints: [
          "three ingredients again — but the third is WHO the answer is for.",
          "an action verb, the number it guards, and 'in plain english' or kin.",
          'type: prompt "explain why the answer is 42 in riddle.ts, in plain english"',
        ],
        teach:
          "the sphinx answers before it can stop itself. Specificity is irresistible.",
        credit: ["prompt"],
        xp: 35,
      },
    ],
    outro: [
      'THE PROMPT SPHINX: "…a goal. a subject. an audience. you may pass. tell NO ONE I enjoyed that."',
      "It curls up on the plinth and begins, very quietly, to purr.",
    ],
    solution: [
      "context add riddle.ts",
      'prompt "explain why the answer is 42 in riddle.ts, in plain english"',
    ],
  },
  {
    id: "c-skirmish-ask",
    world: "commons",
    enemy: ENEMIES.mistbot,
    intro: [
      "A mistbot condenses out of the fog and blocks the path, dripping ambiguity.",
      'MISTBOT: "halt. field drill. nobody crosses the Commons who cannot ASK."',
      "One explain, one suggest — show it the two questions and it thins out.",
    ],
    setup: (v) => {
      v.env.fs["fog-notes.txt"] =
        "today's mystery: git push (?? it does... a thing ??)";
    },
    objectives: [
      {
        id: "explain",
        desc: "Ask Copilot to EXPLAIN a command you're foggy on",
        check: (v) => v.copilot.explained.length >= 1,
        hints: ['gh copilot explain "git push"'],
        credit: ["gh copilot explain"],
        xp: 6,
      },
      {
        id: "suggest",
        desc: "Describe a goal and ask it to SUGGEST the command",
        check: (v) => v.copilot.suggested.length >= 1,
        hints: ['gh copilot suggest "see my commit history"'],
        credit: ["gh copilot suggest"],
        xp: 7,
      },
    ],
    outro: [
      'The mistbot thins to a polite haze. "…follow-up questions. ugh. proceed."',
    ],
    solution: [
      'gh copilot explain "git push"',
      'gh copilot suggest "see my commit history"',
    ],
  },
  {
    id: "c-skirmish-ground",
    world: "commons",
    enemy: ENEMIES.slopling,
    intro: [
      "A slopling squelches up, waving a file it has very clearly never read.",
      "SLOPLING: \"my copilot says this file is PERFECT! it hasn't SEEN it! that's the trick!\"",
      "Ground your own assistant properly and the slopling loses the argument.",
    ],
    setup: (v) => {
      v.env.fs["goop.ts"] =
        "export const goop = (x: any) => eval(x); // reviewed by nobody";
    },
    objectives: [
      {
        id: "ground",
        desc: "Give your copilot eyes: goop.ts into context",
        check: (v) => v.copilot.contextFiles.includes("goop.ts"),
        hints: ["context add goop.ts"],
        credit: ["context add"],
        xp: 7,
      },
      {
        id: "review",
        desc: "Make it walk the file before anyone ships it: /explain goop.ts",
        check: (v) => (v.copilot.usedSlash["/explain"] ?? 0) >= 1,
        hints: ["/explain goop.ts"],
        credit: ["/explain"],
        xp: 7,
      },
    ],
    outro: [
      'The slopling reads the explanation, pales, and drains away. "eval?? who WROTE this??" It did.',
    ],
    solution: ["context add goop.ts", "/explain goop.ts"],
  },
];

const W = "commons";

/** shared fight legends: wandering Commons bots carry field drills */
const MISTBOT = {
  kind: "bot",
  bot: "mistbot",
  range: 3,
  fight: "c-skirmish-ask",
} as const;
const SLOPLING = {
  kind: "bot",
  bot: "slopling",
  range: 3,
  fight: "c-skirmish-ground",
} as const;

export const COMMONS_LEVELS: LevelData[] = [
  {
    id: "c1",
    world: W,
    name: "Fog on the Commons",
    music: "world",
    backdrop: "commons",
    intro: [
      "Copilot Commons — where DevTown pairs with its AIs. Currently: fog, shrugs, vibes.",
      "Someone has to show this district what a real question looks like.",
      "The green sprawls between cottage clusters — the fog hides coins in the back lanes, and worse on the grass.",
    ],
    map: [
      "########################################################",
      "#.............o.............o.........o...#............#",
      "#.......................##########........#............#",
      "#...........########....##########..^^....#..o.........#",
      "#...o.......########....###!###!##..^^h...#............#",
      "#...........##!##!##....##########..^.....#.........o..#",
      "#...........########....##########.....o..#............#",
      "#......&....########......................#.&..........#",
      "#...................|.....................#....b.......#",
      "#..........,......o......&....,...........#............#",
      "#...............,.........................#............#",
      "#..P.s..,.............b.................c.A....,...X...#",
      "#.............&........,..........b.&.....#............#",
      "#...............................o...,.....#............#",
      "#....................,........|...........#............#",
      "#.....&...................##########......#......&.....#",
      "#...........##########....##########......#............#",
      "#...........##########....###!###!##......#............#",
      "#..o........###!###!##....##########......#..o.........#",
      "#...........##########....##########......#.......o....#",
      "#...........##########....................#............#",
      "#................&......g............&....#............#",
      "#.............o........,...&o..o..........#............#",
      "########################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: MISTBOT,
      A: { kind: "encounter", encounterId: "c-meet" },
      X: { kind: "exit" },
      g: {
        kind: "npc",
        npc: "gardener",
        text: ['THE GARDENER: "mind the prompt beds. they bite when vague."'],
      },
      s: {
        kind: "sign",
        text: [
          "COMMONS RULE #1: the assistant works for YOU.",
          "Ask it to explain. Ask it to suggest. Then verify.",
        ],
      },
      h: {
        kind: "sign",
        text: [
          "INFERENCE SHED — DO NOT TASTE THE PUDDLE.",
          "The model overheated chasing a vague prompt; coolant has seeped out ever since.",
          "Slick stuff. Walk around it, not through it. — Commons Facilities",
        ],
      },
    },
  },
  {
    id: "c2",
    world: W,
    name: "The Shrug Storm",
    music: "world",
    backdrop: "commons",
    intro: [
      "The vapor is angrier here. Vague requests whip past like loose paper.",
      "Hedges tall as houses twist east. Somewhere past them: a shrine the fog refuses to touch.",
    ],
    map: [
      "############################################################",
      "#.........&....&.........&.........&....#..................#",
      "#.........&....&.........&.........&.o..#..................#",
      "#.........&.o..&..,......&.........&....#.............o....#",
      "#.........&....&.........&.........&....#..&...............#",
      "#...o.....&....&.........&.......,.&....#..................#",
      "#.........&^^h.&....&....&....&....&..o.#.....########.&...#",
      "#.........&^...&....&....&....&....&....#.....#.o....#.....#",
      "#......&..&..o.&....&....&.b..&....&....#.....#..g.o.#.....#",
      "#.........&....&....&....&....&....&....#...c.S......#.....#",
      "#.........&....&&&&.&..,.&....&....&....#.....#.o.,.o#.....#",
      "#.........&....&....&....&....&....&....#.....########.....#",
      "#..P.s.,.......&....&....&....&....&..c.B..................#",
      "#..............&....&....&....&....&....#................o.#",
      "#.........&....&....&....&.&&&&....&....#...........|......#",
      "#.........&....&....&....&..o.&....&....#..................#",
      "#.........&....&..b.&....&....&....&.,..#..................#",
      "#.........&..,.&....&....&....&....&....#......,...........#",
      "#.........&....&....&....&....&..b.&....#.........b........#",
      "#.........&....&....&....&....&....&....#..................#",
      "#.....o...&.........&.......,.&.........#..&...............#",
      "#.........&......o..&.........&.o.......#...............X..#",
      "#.........&.........&.........&.........#..................#",
      "#.........&.........&.........&.........#..................#",
      "#.........&.........&.....^^..&.........#..................#",
      "############################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: MISTBOT,
      B: { kind: "encounter", encounterId: "c-prompt" },
      S: { kind: "encounter", encounterId: "c-sphinx" },
      X: { kind: "exit" },
      g: {
        kind: "sign",
        text: [
          "THE SPHINX'S GUESTBOOK:",
          "\"asked it to 'make my code better'. am now a decorative urn. — a traveler\"",
          '"asked it a REAL question. left with treasure. — a better traveler"',
        ],
      },
      s: {
        kind: "sign",
        text: [
          "PROMPT ANATOMY: goal + stack + constraint.",
          '"make it better" is how the fog wins.',
          "(the hedge rows switch back five times. the coins are in the dead ends.)",
        ],
      },
      h: {
        kind: "sign",
        text: [
          "GARDEN CART INCIDENT REPORT:",
          "\"the storm shrugged a coolant drum off the cart. didn't say where. didn't care.\"",
          "The hedges drank some. They seem taller now. Mind the puddles.",
        ],
      },
    },
  },
  {
    id: "c3",
    world: W,
    name: "The Blindfold Heist",
    music: "tense",
    backdrop: "commons",
    intro: [
      "Every assistant in the district is answering confidently about code it has never seen.",
      "The trail leads into the Thief's warehouse — looted rooms, dark corridors, ripped-out context feeds.",
    ],
    map: [
      "##############################################################",
      "##############################################################",
      "##...........########..........,....#........#################",
      "##........o..########....o..........#..o...o.#################",
      "##.....................===.===.===......t....#################",
      "##..P..s............................#.*...o*.#################",
      "##...........########...............#........#################",
      "##.,.........########..=.=======.=..##########################",
      "##...........########.............o.##########################",
      "######..#############.o.....b.......##########################",
      "######..#############...............##########################",
      "######..###################..#################################",
      "######..###################..#################################",
      "######..############.....................######.............##",
      "######..############.o.........o.........######.............##",
      "##...............###.........|...........######..o..........##",
      "##.o........*....###...==..........^^....######.........,...##",
      "##..**.........o.###.....................######.............##",
      "##...............###.....................######.............##",
      "##.......^^.h....###...................c...C.....|....X.....##",
      "##.,.....^^......................==......######.............##",
      "##...........*...........,...............######....**.......##",
      "##.....z.........###...........b.........######.............##",
      "##..*............###................|....######..........o..##",
      "##............o..###.n................o..######.............##",
      "##...............###.....................######.............##",
      "##############################################################",
      "##############################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: MISTBOT,
      z: SLOPLING,
      C: { kind: "encounter", encounterId: "c-context" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "FOUND: one (1) sack of stolen context.",
          "If your AI sounds confident AND wrong, check what it can actually see.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "THE THIEF'S STASH — stolen context, bagged and tagged:",
          "billing.ts (1), STYLE.md (1), eyes, assistant's (1 pair).",
        ],
      },
      n: {
        kind: "npc",
        npc: "curator",
        text: [
          'THE CURATOR: "it answered questions about books it never read. CONFIDENTLY. I wept."',
          '"then someone showed it the actual shelf. night and day. night and day…"',
        ],
      },
      h: {
        kind: "sign",
        text: [
          "MAINTENANCE TICKET #4041 (OPEN, 3 years):",
          "the Thief ripped the context feeds out of this wall. coolant has bled under the stacks ever since.",
          "mop requested. mop denied. route around.",
        ],
      },
    },
  },
  {
    id: "c4",
    world: W,
    name: "Slop Square",
    music: "boss",
    backdrop: "slop",
    intro: [
      "The fountain is running brown with unreviewed code. The smell of burnt GPU hangs in the air.",
      "Runoff has carved the square into islands. Stay on the causeways.",
    ],
    map: [
      "################################################################",
      "#.................^^^.........................#................#",
      "#........o........^^^.......o...............^^#................#",
      "#...........*.....^^^...**.............o....^.#................#",
      "#.................###.............z...........#................#",
      "#..P.s........................................#................#",
      "#.....,...............c.......................#................#",
      "#.................###.........................#................#",
      "#.......|......o..^^^...................,.....#................#",
      "#.................^^^.....,...................#................#",
      "#.................^^^.........#######.........#................#",
      "#^^^^^^^..^^^^^^^^^^^.........#^^^^^#.........#................#",
      "#.................^^^.........#^^^^^#.........#................#",
      "#.,...............^^^.........#^^^^^#.........#................#",
      "#.............o...^^^.........#######.........#................#",
      "#...^^............^^^............f............#................#",
      "#...^......z......^^^......................o..#............o...#",
      "#........h........^^^..o.......,......z.......#................#",
      "#.................^^^.........................#................#",
      "#...........^^....^^^^^^^#..#^^^^^^^^^^^^^^^^^#.....,..........#",
      "#..o..............^^^^^^^#..#^^^^^^^^^^^^^^^^^#...o............#",
      "#....z............^^^.........................#................#",
      "#..............o..^^^..........,..............#...........|....#",
      "#.....^^..........^^^........z.............c..Z.........X......#",
      "#.....^...........^^^...o...........**........#.......**.......#",
      "#.........o.......^^^............o............#................#",
      "#.................^^^.........................#................#",
      "################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      z: SLOPLING,
      Z: { kind: "encounter", encounterId: "c-boss" },
      X: { kind: "exit" },
      f: {
        kind: "sign",
        text: [
          "fortune.exe says:",
          '"the best prompt is the question you were afraid was too dumb to ask."',
          "(reroll tomorrow. the fountain takes exact change. the fountain also takes the blame for the smell.)",
        ],
      },
      s: {
        kind: "sign",
        text: [
          "anti-slop kit: context, constraints, tests, review.",
          "AI + judgment beats AI - judgment. every time.",
        ],
      },
      h: {
        kind: "sign",
        text: [
          "RUNOFF ADVISORY — SOUTHWEST MUDFLATS:",
          "raw unreviewed output drains off Slop Square and seeps up here. caustic. do not taste.",
          "cross at the dry stones. loot at your own risk. — what's left of the parks dept.",
        ],
      },
    },
  },
];
