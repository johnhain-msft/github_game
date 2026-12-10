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
            any: ["refactor", "simplify", "clean up", "split"],
            why: "lead with the action you want taken",
          },
          {
            key: "the stack",
            any: ["typescript", "ts"],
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
            ],
            why: "say what must NOT change — that's what makes it safe",
          },
        ],
      });
    },
    objectives: [
      {
        id: "duel",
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
            any: ["explain", "document", "find"],
            why: "what should it do with the file?",
          },
          {
            key: "the target",
            any: ["billing", "charge", "markup"],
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
            any: ["harden", "fix", "handle", "guard"],
            why: "say what to do about the crash",
          },
          {
            key: "the failure",
            any: ["bad input", "invalid", "crash", "error"],
            why: "name the failure you're defending against",
          },
          {
            key: "a quality bar",
            any: ["test", "tests", "typescript", "no any"],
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
];

const W = "commons";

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
    ],
    map: [
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......o.........................o.....................................",
      ".....===......................=====..................................",
      "..............o.......................................o..............",
      ".............===......................o..............===.............",
      "..P....s..............b......A.......===....c.....b.............X....",
      "..###################################################################",
      "..#...................#.#...........................#.#.............#",
      "......................................................................",
      "......................................................................",
      "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: { kind: "bot", bot: "mistbot", range: 3 },
      A: { kind: "encounter", encounterId: "c-meet" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "COMMONS RULE #1: the assistant works for YOU.",
          "Ask it to explain. Ask it to suggest. Then verify.",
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
    ],
    map: [
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "....o.o...............................................................",
      "...=====.......o.........................o.o.........................",
      "..............===.......................=====........................",
      "......................o...............................................",
      ".....................===.............................................",
      "..P...s.....b..............c.....b...........B...................X...",
      "..###################################################################",
      "..#......................#.#........................#.#.............#",
      "..........^^..................................^^......................",
      "......................................................................",
      "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: { kind: "bot", bot: "mistbot", range: 2 },
      B: { kind: "encounter", encounterId: "c-prompt" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "PROMPT ANATOMY: goal + stack + constraint.",
          '"make it better" is how the fog wins.',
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
    ],
    map: [
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "....o....o............................................................",
      "...==...===...........o.o.............................o..............",
      ".....................=====...........................===.............",
      "......................................................................",
      "..P....s.....b.............c......b..........C...................X...",
      "..###################################################################",
      "..#.......................#.#.......................#.#.............#",
      "...............^^^....................................................",
      "......................................................................",
      "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: { kind: "bot", bot: "mistbot", range: 3 },
      C: { kind: "encounter", encounterId: "c-context" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "FOUND: one (1) sack of stolen context.",
          "If your AI sounds confident AND wrong, check what it can actually see.",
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
    ],
    map: [
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "......................................................................",
      "....o...o...o.........................................................",
      "...===.===.===........................................................",
      "...........................o.o.......................................",
      "..........................=====......................................",
      "..P....s......b.................c.........b..............Z.......X...",
      "..###################################################################",
      "..#.......................#.#.......................#.#.............#",
      "...............................^^.....................................",
      "......................................................................",
      "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: { kind: "bot", bot: "slopling", range: 3 },
      Z: { kind: "encounter", encounterId: "c-boss" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "anti-slop kit: context, constraints, tests, review.",
          "AI + judgment beats AI - judgment. every time.",
        ],
      },
    },
  },
];
