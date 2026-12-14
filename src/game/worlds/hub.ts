/**
 * The hub: DevTown's main street (doors to every world, playable in any order)
 * and the player's childhood bedroom (trophy shelf, skill bench, the move-out box).
 */

import type { EncounterDef } from "../../engine/encounter";
import type { LevelData } from "../../engine/types";
import { ENEMIES } from "../enemies";
import { ran } from "./helpers";

/** The practice bout — onboarding as story. Gentle, diegetic, skippable. */
export const HUB_ENCOUNTERS: EncounterDef[] = [
  {
    id: "tr-drone",
    world: "hub",
    enemy: ENEMIES.drone,
    intro: [
      "The drone's one working eye flickers on. A faded label: PROPERTY OF OCTO TOWER — RETIRED.",
      'TR-41N-R: "WELCOME, APPLICANT. THIS IS COMBAT. COMBAT IS TYPING."',
      "Objectives appear in the gold banner above. Type a command, press Enter, read what comes back.",
      "The RETREAT button (top right, or ESC) always works. Hints are always free.",
    ],
    objectives: [
      {
        id: "greet",
        desc: 'Say something — anything: echo "hello"',
        check: (v) => ran(v, "echo"),
        hints: [
          'type exactly: echo "hello" — then press Enter.',
          "whatever you write after echo gets repeated back. Go on, insult it.",
        ],
        teach:
          "that's the whole loop: read the objective → type → read the reply.",
        xp: 10,
      },
      {
        id: "manual",
        desc: "Ask for the field manual: help",
        check: (v) => ran(v, "help"),
        hints: ["literally type: help"],
        teach:
          "help lists your tools. And 'hint' is ALWAYS free — enemies never profit from you learning.",
        xp: 10,
      },
      {
        id: "arm",
        desc: "Arm your first weapon — a repository: git init",
        check: (v) => v.git.initialized,
        hints: [
          "fights are won with real git and gh commands against a real (simulated) repo.",
          "type: git init",
        ],
        teach:
          "that command is real. Everything you type in a fight works at a real terminal too.",
        credit: ["git init"],
        xp: 15,
      },
    ],
    outro: [
      'TR-41N-R: "ASSESSMENT: ADEQUATE. DISTRICTS UNLOCKED. (IN YOUR HEART. THE DOORS WERE NEVER LOCKED.)"',
      '"RETIREE TIP: the Syndicate HATES the hint command. Use it constantly. It costs nothing."',
      "The drone powers down, satisfied. Across the street, the Recruiter Bot nods.",
    ],
    solution: ['echo "hello"', "help", "git init"],
  },
];

export const HUB_LEVELS: LevelData[] = [
  {
    id: "street",
    world: "hub",
    name: "DevTown Main Street",
    music: "hub",
    backdrop: "street",
    map: [
      "######################################################################",
      "#..######...#######...#######...#######......######..######..######..#",
      "#..#!#!##...#!#!#!#...#!#!#!#...#!#!#!#......#!#!##..#!#!##..#!#!##..#",
      "#..#!#!##...#!#!#!#...#!#!#!#...#!#!#!#......#!#!##..#!#!##..#!#!##..#",
      "#..##H###...###V###...###T###...###A###...C..##S###..##Y###..##N###..#",
      "#.....,,...........,,..........,,...........,,,.........,,...........#",
      "#..,,.....|....,,...|.......,,|.....x...|,......|........,,......|...#",
      "#,..........,,..y.......,,...........,,...........,,........F........#",
      "#.s......,P..........,,..........,,..........,,.....o................#",
      "#....,,...........,,m.r.......n,.q.......o,,..........,,......o......#",
      "#.,,&.........,,...........,,..........,,........&................,,.#",
      "#..........,,..........,,...........,&........,,........**...........#",
      "#......o,,.......**.,,....o.....,,.........&.........o......,,.......#",
      "#...,,..........o,,..........,,.....o....,,.,,.........,,.......o....#",
      "#,,..........,,...........,,..........,,.........,,...........,,.....#",
      "#.........,,..........,,...........,,..........,,..........,,........#",
      "######################################################################",
    ],
    legend: {
      H: { kind: "door", target: "home", label: "HOME" },
      V: {
        kind: "door",
        target: "versionia",
        label: "VERSIONIA — the Git District",
      },
      T: {
        kind: "door",
        target: "octotower",
        label: "OCTO TOWER — Admin Heights",
      },
      C: { kind: "door", target: "commons", label: "COPILOT COMMONS" },
      A: {
        kind: "door",
        target: "foundry",
        label: "THE FOUNDRY — Shipping District",
      },
      S: {
        kind: "door",
        target: "spire",
        label: "THE SPIRE — Enterprise Floors",
      },
      Y: { kind: "door", target: "academy", label: "AGENT ACADEMY" },
      N: { kind: "door", target: "citadel", label: "NULLWARE CITADEL" },
      F: { kind: "door", target: "forge", label: "AGENT FORGE" },
      o: { kind: "coin" },
      m: { kind: "shop" },
      y: {
        kind: "npc",
        npc: "mona",
        text: ['MONA: "Fifteen years of commits, archived in a quarter."'],
      },
      x: {
        kind: "npc",
        npc: "dex",
        text: ['DEX: "Passive income. Zero judgment required."'],
      },
      r: {
        kind: "npc",
        npc: "roy",
        text: ['ROY: "Last human-run shop on the street."'],
      },
      q: { kind: "encounter", encounterId: "tr-drone" },
      s: {
        kind: "sign",
        text: [
          "DEVTOWN MAIN STREET — pick any district, in any order.",
          "Each one cleared = one job-offer letter fragment.",
          "E talks, reads, and enters doors. The merchant stand sells extras for coins.",
          "Your bedroom (HOME): trophies, wardrobe mirror, skill bench — and your unlocks on display.",
        ],
      },
      n: {
        kind: "npc",
        npc: "recruiter",
        text: [
          'RECRUITER BOT (one of the good ones): "The Syndicate automated every junior role…"',
          '"…but automation without judgment is just fast failure. Show me judgment."',
          '"Clear the districts. Any order. I\'ll be watching the leaderboards."',
        ],
      },
      P: { kind: "spawn" },
    },
  },
  {
    id: "home",
    world: "hub",
    name: "Your Room (for now)",
    music: "home",
    backdrop: "bedroom",
    map: [
      "########################",
      "#......................#",
      "#......................#",
      "#......................#",
      "#.......M....t....k....#",
      "#......................#",
      "#......................#",
      "#..P...,.......,.....D.#",
      "#..........,...........#",
      "#.####............,....#",
      "#.####z...,............#",
      "#.####.................#",
      "########################",
    ],
    legend: {
      D: { kind: "door", target: "street", label: "DEVTOWN STREET" },
      z: {
        kind: "npc",
        npc: "momnote",
        text: ["(the app narrates this note)"],
      },
      M: { kind: "mirror" },
      t: { kind: "shelf" },
      k: { kind: "door", target: "bench", label: "SKILL BENCH" },
      P: { kind: "spawn" },
    },

    intro: [
      "Your childhood bedroom. The moving boxes are ready — they have been for months.",
      "All that's missing is the job.",
    ],
  },
  {
    id: "forge",
    world: "hub",
    name: "The Agent Forge",
    music: "home",
    backdrop: "street",
    map: [
      "########################",
      "#......................#",
      "#..W.........,....,....#",
      "#......................#",
      "#..,....=====..........#",
      "#..P....=====....A.....#",
      "#.......,....,.........#",
      "#...s.............,....#",
      "#......................#",
      "#..........D...........#",
      "########################",
    ],
    legend: {
      P: { kind: "spawn" },
      D: { kind: "door", target: "street", label: "MAIN STREET" },
      A: { kind: "door", target: "agentforge", label: "THE ANVIL" },
      W: {
        kind: "sign",
        text: [
          "WALL CHART — ANATOMY OF AN AGENT CARD (.github/agents/<id>.md):",
          "--- frontmatter ---  name: who it is · description: WHEN to use it · tools: what it may run",
          "--- body ---  the instructions. Scoped. One job. Plain words.",
          "This is the real file format. What you press here works out there.",
        ],
      },
      s: {
        kind: "sign",
        text: [
          "FORGE RULES: ① an agent earns its tools (craft skills, forge macros, THEN cards).",
          "② a deployed companion is a GHOST — it can fetch coins, never fight your fights.",
          "③ the description field is a promise. Write it like someone else will read it. They will.",
        ],
      },
    },
    intro: [
      "The Agent Forge — DevTown's newest workshop. An anvil hums with stored lightning.",
      "Here you press agent CARDS: real files, real format, your own little automations.",
    ],
  },
];
