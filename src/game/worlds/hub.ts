/**
 * The hub: DevTown's main street (doors to every world, playable in any order)
 * and the player's childhood bedroom (trophy shelf, skill bench, the move-out box).
 */

import type { LevelData } from "../../engine/types";

export const HUB_LEVELS: LevelData[] = [
  {
    id: "street",
    world: "hub",
    name: "DevTown Main Street",
    music: "hub",
    backdrop: "street",
    map: [
      "##############################################",
      "#..######...#######...#######...#######......#",
      "#..#!#!##...#!#!#!#...#!#!#!#...#!#!#!#......#",
      "#..#!#!##...#!#!#!#...#!#!#!#...#!#!#!#......#",
      "#..##H###...###V###...###T###...###A###...C..#",
      "#.....,,...........,,..........,,...........,#",
      "#..,,.....|....,,...|.......,,|.........|,...#",
      "#,..........,,..........,,...........,,......#",
      "#.s......,P..........,,..........,,..........#",
      "#....,,...........,,m.........n,.........o,,.#",
      "#.,,&.........,,...........,,..........,,....#",
      "#..........,,..........,,...........,&.......#",
      "#......o,,.......**.,,....o.....,,.........&.#",
      "#...,,..........o,,..........,,.....o....,,..#",
      "#,,..........,,...........,,..........,,.....#",
      "#.........,,..........,,...........,,........#",
      "##############################################",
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
        target: "actions",
        label: "ACTIONS FOUNDRY",
        locked: true,
      },
      o: { kind: "coin" },
      m: { kind: "shop" },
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
      "#.####....,............#",
      "#.####.................#",
      "########################",
    ],
    legend: {
      D: { kind: "door", target: "street", label: "DEVTOWN STREET" },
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
];
