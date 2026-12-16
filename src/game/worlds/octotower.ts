/**
 * Octo Tower — Admin Heights. Repo settings & visibility, collaborators & teams,
 * branch protection & reviews, and security hygiene, capped by The Unreviewed.
 */

import type { EncounterDef } from "../../engine/encounter";
import type { LevelData } from "../../engine/types";
import { ENEMIES } from "../enemies";
import { ran } from "./helpers";

export const OCTOTOWER_ENCOUNTERS: EncounterDef[] = [
  {
    id: "o-visibility",
    world: "octotower",
    enemy: ENEMIES.oversharer,
    intro: [
      "A giant unblinking eye floats over the lobby, livestreaming everyone's drafts.",
      'THE OVERSHARER: "Why would ANYONE keep code private? Share the API keys too!"',
      "The tower needs a properly configured repository. Show it how.",
    ],
    objectives: [
      {
        id: "create",
        desc: "Create a repository named payroll — and make the visibility call (it's payroll!)",
        check: (v) => v.hub.repos["payroll"]?.visibility === "private",
        hints: [
          "gh repo create <name> needs a visibility flag — think about what's in a payroll repo.",
          "type: gh repo create payroll --private",
        ],
        teach:
          "visibility is decided at birth, not after the leak. Private by default; public by decision.",
        credit: ["gh repo create"],
        xp: 15,
      },
      {
        id: "demo",
        desc: "The docs site should be seen! Create docs-site as public",
        check: (v) => v.hub.repos["docs-site"]?.visibility === "public",
        hints: [
          "same command, opposite flag: gh repo create docs-site --public",
        ],
        teach:
          "public is a choice too — docs, examples, open source. The skill is choosing, not defaulting.",
        credit: ["gh repo create"],
        xp: 15,
      },
      {
        id: "inspect",
        desc: "Review the payroll repo's settings page (view it)",
        check: (v) => ran(v, "gh repo view payroll"),
        hints: ["type: gh repo view payroll"],
        teach:
          "read a repo's posture line by line: visibility, collaborators, protection, security toggles.",
        credit: ["gh repo view"],
        xp: 10,
      },
    ],
    outro: [
      "The eye squints at the word 'private', hisses, and logs itself out forever.",
    ],
    solution: [
      "gh repo create payroll --private",
      "gh repo create docs-site --public",
      "gh repo view payroll",
    ],
  },
  {
    id: "o-leech",
    world: "octotower",
    enemy: ENEMIES.permissionLeech,
    intro: [
      "Something slug-shaped is stapling ADMIN badges to every passing intern.",
      "PERMISSION LEECH: \"Everyone's an admin! Admins can't be locked out — or fired!\"",
      "Grant exactly the access people need. No more.",
    ],
    setup: (v) => {
      const r = v.hub.mkRepo("payroll", "private");
      r.collaborators["definitely-not-a-bot"] = "admin"; // the leech's handiwork
    },
    objectives: [
      {
        id: "writer",
        desc: "Give engineer 'mona' write access to payroll — she ships code, not settings",
        check: (v) => v.hub.repos["payroll"]?.collaborators["mona"] === "write",
        hints: [
          "collaborators get a ROLE: read, triage, write, maintain, admin.",
          "type: gh collab add mona --role write -R payroll",
        ],
        teach:
          "least privilege: write ships code; admin changes the rules. Most people need write, few need admin.",
        credit: ["gh collab add"],
        xp: 15,
      },
      {
        id: "reader",
        desc: "The auditor 'sam' needs to SEE payroll, nothing more",
        check: (v) => v.hub.repos["payroll"]?.collaborators["sam"] === "read",
        hints: [
          "same command, smaller role: gh collab add sam --role read -R payroll",
        ],
        teach:
          "read-only access exists exactly for auditors, stakeholders, and the curious.",
        credit: ["gh collab add"],
        xp: 15,
      },
      {
        id: "team",
        desc: "Scale it: create team 'payroll-eng', add 'ravi', grant the TEAM write on payroll",
        check: (v) =>
          v.hub.teams["payroll-eng"]?.members.includes("ravi") &&
          v.hub.repos["payroll"]?.collaborators["ravi"] === "write",
        hints: [
          "three moves: gh team create, gh team add, gh team grant.",
          "gh team create payroll-eng → gh team add payroll-eng ravi → gh team grant payroll-eng payroll --role write",
        ],
        teach:
          "grant to teams, not people — when someone joins or leaves, you touch the team once.",
        credit: ["gh team grant"],
        xp: 20,
      },
      {
        id: "revoke",
        desc: "The leech added collaborator 'definitely-not-a-bot' somewhere in there. Remove it.",
        check: (v) =>
          !v.hub.repos["payroll"]?.collaborators["definitely-not-a-bot"],
        hints: [
          "gh collab list -R payroll to see the damage, then gh collab remove definitely-not-a-bot -R payroll",
        ],
        teach:
          "access reviews are a habit: list who has access, ask why, remove what you can't answer.",
        credit: ["gh collab remove"],
        xp: 15,
      },
    ],
    outro: [
      "Stripped of its stolen badges, the Leech shrivels to the size of a readme typo.",
    ],
    solution: [
      "gh collab add mona --role write -R payroll",
      "gh collab add sam --role read -R payroll",
      "gh team create payroll-eng",
      "gh team add payroll-eng ravi",
      "gh team grant payroll-eng payroll --role write",
      "gh collab remove definitely-not-a-bot -R payroll",
    ],
  },
  {
    id: "o-protect",
    world: "octotower",
    enemy: ENEMIES.unreviewed,
    intro: [
      "Floor 30. A stone golem made of unreviewed diffs is merging straight into main.",
      "THE UNREVIEWED: \"Reviews are FRICTION. I merge INSTANTLY. What is a 'regression'?\"",
      "Lock main down, then show it the proper way through.",
    ],
    setup: (v) => {
      v.hub.mkRepo("checkout-service", "private");
    },
    objectives: [
      {
        id: "protect",
        desc: "Protect main on checkout-service: require 1 review, block force pushes",
        check: (v) => {
          const pr = v.hub.repos["checkout-service"]?.protection;
          return !!pr && pr.requiredReviews >= 1 && pr.blockForcePush;
        },
        hints: [
          "gh protect <branch> with two flags — the review count and the force-push block.",
          "type: gh protect main --require-reviews 1 --block-force-push -R checkout-service",
        ],
        teach:
          "protected main = nothing lands without a second pair of eyes, and history can't be rewritten.",
        credit: ["gh protect"],
        xp: 20,
      },
      {
        id: "pr",
        desc: "Open a pull request from branch fix/rounding into main",
        check: (v) => (v.hub.repos["checkout-service"]?.prs.length ?? 0) >= 1,
        hints: [
          'gh pr create --title "fix rounding" --head fix/rounding -R checkout-service',
        ],
        teach:
          "a PR is a proposal with a diff, a discussion, and a paper trail — the opposite of a golem.",
        credit: ["gh pr create"],
        xp: 15,
      },
      {
        id: "blocked",
        desc: "Try to merge it immediately (yes, really — watch the wall hold)",
        check: (v) => ran(v, "gh pr merge"),
        hints: [
          "gh pr merge 1 -R checkout-service — it SHOULD refuse. That refusal is the lesson.",
        ],
        teach:
          "the golem's own move, denied by policy. Protection works on you too — that's the point.",
        xp: 10,
      },
      {
        id: "review",
        desc: "Get teammate mona's approval, then merge properly",
        check: (v) => v.hub.repos["checkout-service"]?.prs[0]?.merged === true,
        hints: [
          "authors can't approve themselves — review as mona.",
          "gh pr review 1 --approve --as mona -R checkout-service, then gh pr merge 1 -R checkout-service",
        ],
        teach:
          "review → approve → merge. Same speed tomorrow, far fewer 3am rollbacks.",
        credit: ["gh pr review", "gh pr merge"],
        xp: 25,
      },
    ],
    outro: [
      "The golem tries one last direct push. The branch rule doesn't even flinch.",
      "It crumbles into neatly reviewed, perfectly mergeable pebbles.",
    ],
    solution: [
      "gh protect main --require-reviews 1 --block-force-push -R checkout-service",
      'gh pr create --title "fix rounding" --head fix/rounding -R checkout-service',
      "gh pr merge 1 -R checkout-service",
      "gh pr review 1 --approve --as mona -R checkout-service",
      "gh pr merge 1 -R checkout-service",
    ],
  },
  {
    id: "o-boss",
    world: "octotower",
    enemy: ENEMIES.oversharer,
    intro: [
      "The penthouse. The Oversharer is BACK — fused with the Leech into a writhing audit nightmare.",
      '"ONE repo with EVERYTHING public and EVERYONE admin! The marketplace will drown in leaks!"',
      "Harden the flagship repo end to end. Make the audit go green.",
    ],
    setup: (v) => {
      const r = v.hub.mkRepo("flagship", "public");
      r.collaborators["rando-2847"] = "admin";
    },
    objectives: [
      {
        id: "private",
        desc: "flagship is public with secrets inside — fix its visibility",
        check: (v) => v.hub.repos["flagship"]?.visibility === "private",
        hints: ["gh repo edit flagship --visibility private"],
        teach:
          "flipping visibility after a leak doesn't un-leak — rotate any exposed secret too. (Here you're early.)",
        credit: ["gh repo edit"],
        xp: 15,
      },
      {
        id: "deadmin",
        desc: "Remove the mystery admin 'rando-2847'",
        check: (v) => !v.hub.repos["flagship"]?.collaborators["rando-2847"],
        hints: [
          "gh collab list -R flagship, then gh collab remove rando-2847 -R flagship",
        ],
        teach: "unknown admin = incident. Remove first, investigate second.",
        credit: ["gh collab remove"],
        xp: 15,
      },
      {
        id: "protect",
        desc: "Protect main: 2 required reviews, force pushes blocked",
        check: (v) => {
          const p = v.hub.repos["flagship"]?.protection;
          return !!p && p.requiredReviews >= 2 && p.blockForcePush;
        },
        hints: [
          "gh protect main --require-reviews 2 --block-force-push -R flagship",
        ],
        teach:
          "critical repos earn stricter rules — two reviews for the flagship.",
        credit: ["gh protect"],
        xp: 20,
      },
      {
        id: "scanning",
        desc: "Turn on secret scanning and dependabot",
        check: (v) =>
          v.hub.repos["flagship"]?.secretScanning === true &&
          v.hub.repos["flagship"]?.dependabot === true,
        hints: [
          "two enables: gh security enable secret-scanning -R flagship, gh security enable dependabot -R flagship",
        ],
        teach:
          "machines watch for leaked tokens and rotten dependencies so humans can watch the code.",
        credit: ["gh security enable"],
        xp: 20,
      },
      {
        id: "audit",
        desc: "Run the security audit and bask in the green",
        check: (v) => {
          const r = v.hub.repos["flagship"];
          return (
            ran(v, "gh security audit") &&
            !!r &&
            r.visibility === "private" &&
            !!r.protection &&
            r.secretScanning &&
            r.dependabot
          );
        },
        hints: ["gh security audit -R flagship"],
        teach:
          "posture isn't a feeling — it's a checklist you can re-run. Re-run it after every incident and every quarter.",
        credit: ["gh security audit"],
        xp: 20,
      },
    ],
    outro: [
      "Every eye on the creature snaps shut, one per green checkmark.",
      "The tower's audit board glows green for the first time in years.",
      "Somewhere below, HR drafts you a glowing reference letter.",
    ],
    solution: [
      "gh repo edit flagship --visibility private",
      "gh collab remove rando-2847 -R flagship",
      "gh protect main --require-reviews 2 --block-force-push -R flagship",
      "gh security enable secret-scanning -R flagship",
      "gh security enable dependabot -R flagship",
      "gh security audit -R flagship",
    ],
  },
  {
    id: "o-intruder",
    world: "octotower",
    enemy: ENEMIES.phantomAdmin,
    intro: [
      "A storage room the floor plan doesn't show. Inside: a server named vault-infra, and a cold spot.",
      "THE PHANTOM ADMIN: \"Check the logs. Go on. You won't find me being ADDED. I've always been here.\"",
      "(optional vault — treasure behind an access review. No new commands; just your judgment.)",
    ],
    setup: (v) => {
      const r = v.hub.mkRepo("vault-infra", "private");
      r.collaborators["mona"] = "write";
      r.collaborators["ghost-0x0"] = "admin";
    },
    objectives: [
      {
        id: "audit",
        desc: "Something is IN vault-infra that shouldn't be. Find out who holds keys.",
        check: (v) => ran(v, "gh collab list"),
        hints: [
          "an access review starts with the access list.",
          "type: gh collab list -R vault-infra",
        ],
        teach:
          "there it is: an admin nobody can vouch for. The list never lies; people just stop reading it.",
        credit: ["gh collab list"],
        xp: 15,
      },
      {
        id: "exorcise",
        desc: "Exorcise the phantom: remove the collaborator you can't explain",
        check: (v) => !v.hub.repos["vault-infra"]?.collaborators["ghost-0x0"],
        hints: [
          "the list told you its name.",
          "type: gh collab remove ghost-0x0 -R vault-infra",
        ],
        teach:
          "unknown admin = incident. Remove first, hold the funeral later.",
        credit: ["gh collab remove"],
        xp: 25,
      },
      {
        id: "seal",
        desc: "Seal the door it came through: protect main (1 review, no force pushes)",
        check: (v) => {
          const p = v.hub.repos["vault-infra"]?.protection;
          return !!p && p.requiredReviews >= 1 && p.blockForcePush;
        },
        hints: [
          "you sealed a branch like this on floor 30.",
          "type: gh protect main --require-reviews 1 --block-force-push -R vault-infra",
        ],
        teach: "a phantom can't haunt a branch that logs every entrance.",
        credit: ["gh protect"],
        xp: 25,
      },
    ],
    outro: [
      'THE PHANTOM ADMIN flickers. "revoked…? but I was… I was never…" Exactly. It never was.',
      "The cold spot warms. The storage room's lockers click open.",
    ],
    solution: [
      "gh collab list -R vault-infra",
      "gh collab remove ghost-0x0 -R vault-infra",
      "gh protect main --require-reviews 1 --block-force-push -R vault-infra",
    ],
  },
  {
    id: "o-skirmish-recon",
    world: "octotower",
    enemy: ENEMIES.camby,
    intro: [
      'A Camby rolls out from behind a planter, lens whirring. "SPOT AUDIT. Smile."',
      "Field drill — read a repo's posture and it files you under 'compliant'.",
    ],
    setup: (v) => {
      const r = v.hub.mkRepo("lobby-kiosk", "public");
      r.collaborators["mona"] = "write";
    },
    objectives: [
      {
        id: "view",
        desc: "Pull up the lobby-kiosk repo's settings (view it)",
        check: (v) => ran(v, "gh repo view"),
        hints: [
          "posture starts with the settings page.",
          "type: gh repo view lobby-kiosk",
        ],
        credit: ["gh repo view"],
        xp: 7,
      },
      {
        id: "list",
        desc: "List who holds keys to it",
        check: (v) => ran(v, "gh collab list"),
        hints: [
          "the access list never lies.",
          "type: gh collab list -R lobby-kiosk",
        ],
        credit: ["gh collab list"],
        xp: 7,
      },
    ],
    outro: [
      'The Camby prints a receipt reading "NO FINDINGS" and rolls off, visibly disappointed.',
    ],
    solution: ["gh repo view lobby-kiosk", "gh collab list -R lobby-kiosk"],
  },
  {
    id: "o-skirmish-revoke",
    world: "octotower",
    enemy: ENEMIES.golemite,
    intro: [
      'A Golemite blocks the aisle, wearing nine visitor badges. "ACCESS IS A LADDER. I CLIMB."',
      "Field drill — it planted an admin in supply-closet. Un-plant it, then bolt the door.",
    ],
    setup: (v) => {
      const r = v.hub.mkRepo("supply-closet", "private");
      r.collaborators["latte-bot-9000"] = "admin";
    },
    objectives: [
      {
        id: "revoke",
        desc: "Remove the collaborator nobody can vouch for: latte-bot-9000",
        check: (v) =>
          !v.hub.repos["supply-closet"]?.collaborators["latte-bot-9000"],
        hints: [
          "gh collab list -R supply-closet if you want to look it in the eye first.",
          "type: gh collab remove latte-bot-9000 -R supply-closet",
        ],
        credit: ["gh collab remove"],
        xp: 8,
      },
      {
        id: "bolt",
        desc: "Bolt the door: protect main (1 review, block force pushes)",
        check: (v) => {
          const p = v.hub.repos["supply-closet"]?.protection;
          return !!p && p.requiredReviews >= 1 && p.blockForcePush;
        },
        hints: [
          "type: gh protect main --require-reviews 1 --block-force-push -R supply-closet",
        ],
        credit: ["gh protect"],
        xp: 8,
      },
    ],
    outro: [
      "The Golemite's badges flake off one by one. It stomps away to reapply through proper channels.",
    ],
    solution: [
      "gh collab remove latte-bot-9000 -R supply-closet",
      "gh protect main --require-reviews 1 --block-force-push -R supply-closet",
    ],
  },
];

const W = "octotower";

/** shared fight legends: wandering Syndicate bots carry field skirmishes */
const CAMBY = {
  kind: "bot",
  bot: "camby",
  range: 3,
  fight: "o-skirmish-recon",
} as const;
const GOLEMITE = {
  kind: "bot",
  bot: "golemite",
  range: 3,
  fight: "o-skirmish-revoke",
} as const;

export const OCTOTOWER_LEVELS: LevelData[] = [
  {
    id: "o1",
    world: W,
    name: "Lobby of Loose Lips",
    music: "world",
    backdrop: "tower",
    intro: [
      "Octo Tower — where DevTown's repositories live. Or lived, before the Syndicate moved in.",
      "The elevator is out. Of course it is. Take the scenic route up.",
      "Reception is still staffed. The mailroom and café, looted but open. Poke around before you badge through.",
    ],
    map: [
      "############################################################",
      "#.............................................#............#",
      "#.############......##############..^^........#............#",
      "#.#.......o..#......##############..^.........#.&..........#",
      "#.#.o....b...#......##!!###!!##!!#......o.....#............#",
      "#.#..**......#..o....^^.......................#..o.........#",
      "#.#........o.#.......^....e...................#............#",
      "#.#####.######................................#............#",
      "#...................................b..,......#......*.....#",
      "#................|....==========..............#............#",
      "#.....................=........=...........=..#............#",
      "#.....................=.o.p....=..............#............#",
      "#...P.s.,,,,,,,,,,,,,.=........=...........c..A...,,...X...#",
      "#.....................====.=====..............#............#",
      "#..........................................=..#............#",
      "#................|................|...........#............#",
      "#.######.######..........................,....#............#",
      "#.#...o....o..#..........,....................#............#",
      "#.#.&....b....#..................,............#............#",
      "#.#....=..=.....o.............................#............#",
      "#.#..o......&.#......................o........#..........o.#",
      "#.#############...............................#............#",
      "#.............................................#............#",
      "############################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: CAMBY,
      A: { kind: "encounter", encounterId: "o-visibility" },
      X: { kind: "exit" },
      p: {
        kind: "npc",
        npc: "pip",
        text: ['PIP: "first week! please don\'t make me click anything."'],
      },
      s: {
        kind: "sign",
        text: [
          "TODAY'S LOBBY NOTICE: everything is public now! blame the eye.",
          "(countermeasure: decide visibility ON PURPOSE.)",
        ],
      },
      e: {
        kind: "sign",
        text: [
          "ELEVATOR BANK — OUT OF SERVICE.",
          "the Oversharer's livestream rig pulled power straight off the risers;",
          "the torn conduits still spark. facilities recommends: stairs. — bldg mgmt",
        ],
      },
    },
  },
  {
    id: "o2",
    world: W,
    name: "The Badge Printer",
    music: "world",
    backdrop: "tower",
    intro: [
      "Floor 12: access control. A leech has been printing ADMIN badges all morning.",
      "Offices comb off the main hall. East of the checkpoint: a storage room the floor plan insists isn't there.",
    ],
    map: [
      "##################################################################",
      "#............#............#.............#........................#",
      "#.........o..#..........o.#.............#.....#############......#",
      "#..=======...#..===.====..#..**...w.....#.....#.o.......o.#......#",
      "#............#............#..*.^........#.....#...*.......#.o....#",
      "#.......u....#............#....^^.......#.....#..g........#......#",
      "#...o........#..=====.==..#.............#.....#........o..#......#",
      "#............#............#.........o...#.....#...........#......#",
      "#.&..........#.o..b.......#.............#.....######I######......#",
      "#............#............#.............#........................#",
      "######.############.#############.#######...........c............#",
      "#..............................,........#........................#",
      "#.P.s.....,......,..........,.........c.B......,.........,....X..#",
      "#........................,..............#........................#",
      "#######.##############.############.#####........................#",
      "#..............#..............#.........#........................#",
      "#..............#..............#.........#...======...======......#",
      "#...........o..#..====.=====..#.........#........................#",
      "#...&....b.....#..............#..**.....#..............b.........#",
      "#..............#...o.......,..#..*......#....&..........&........#",
      "#.....==.......#..............#.........#..o.....................#",
      "#..............#..=======.==..#.........#.................o......#",
      "#..o.......&...#..............#......o..#........................#",
      "#..............#....,.......o.#.........#........................#",
      "#..............#..............#.........#........................#",
      "##################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: CAMBY,
      B: { kind: "encounter", encounterId: "o-leech" },
      I: { kind: "encounter", encounterId: "o-intruder" },
      X: { kind: "exit" },
      g: {
        kind: "sign",
        text: [
          "STORAGE ROOM MANIFEST:",
          "1 (one) retired server. 0 (zero) authorized admins. ∞ (infinite) plausible deniability.",
          "(someone has drawn a tiny ghost wearing a badge. it has been crossed out. twice.)",
        ],
      },
      s: {
        kind: "sign",
        text: [
          "ROLES, SMALLEST FIRST: read < triage < write < maintain < admin.",
          "Give the smallest one that unblocks the person.",
        ],
      },
      u: {
        kind: "npc",
        npc: "intern",
        text: [
          "AN INTERN, laminating their own badge: \"orientation said 'everyone gets admin, it's easier.'\"",
          '"i can see payroll. i can see EVERYTHING. i did not want to see everything."',
        ],
      },
      w: {
        kind: "sign",
        text: [
          "BADGE PRINTER STATUS: printing ADMIN since 09:14.",
          "the motor runs so hot it melted the wall conduit — those sparks are live.",
          "do NOT touch. do NOT laminate over the sparks. — facilities",
        ],
      },
    },
  },
  {
    id: "o3",
    world: W,
    name: "The Unguarded Main",
    music: "tense",
    backdrop: "tower",
    intro: [
      "Floor 30: the merge floor. The walls shake with every unreviewed push.",
      "Server racks stagger clear to the control room. Mind what dangles between them.",
    ],
    map: [
      "##########################################################",
      "#............................o..............#............#",
      "#....|....**....o..................o........#............#",
      "#...........................................#..o.........#",
      "#.......==....==....==....==....==....==....#............#",
      "#.......==..........==....==....==....==....#....==.X....#",
      "#.......==....==....==....==....==..b.==.c..C............#",
      "#.......==....==....==..........==....==....#............#",
      "#.......==.o..==....==....==....==....==....#............#",
      "#.............==....==....==....==..........#..*......o..#",
      "#.......==....==....==....==....==....==^^..#............#",
      "#.......==....==..........==....==....==....##############",
      "#.......==....==....==....==.o..==....==..d..............#",
      "#.......==b...==....==....==..........==.................#",
      "#.......==....==....==....==....==....==.................#",
      "#.......==..........==^^..==....==....==..........b......#",
      "#.......==....==....==^...==....==....==.................#",
      "#.......==....==....==..........==....==.................#",
      "#.......==....==....==....==....==.......................#",
      "#.............==....==....==....==....==.................#",
      "#.......==....==.o..==....==b...==....==.......###########",
      "#.......==....==....==....==....==..o.==.......#........##",
      "#.......==....==..........==....==....==.......#..o..o..##",
      "#....^^.==....==....==....==..........==................##",
      "#....^..==....==....==....==....==....==.......#........##",
      "#..............................................#.**...o.##",
      "#..P..s.........,........=.....o...............#........##",
      "#........o..==.......o............,............###########",
      "#........................................................#",
      "##########################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GOLEMITE,
      C: { kind: "encounter", encounterId: "o-protect" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "In memoriam: main, 14:02–14:07, force-pushed into oblivion.",
          "Never again. Protect your branches.",
          "(the floor here is still scorched. nobody mops it. it's a memorial.)",
        ],
      },
      d: {
        kind: "sign",
        text: [
          "FACILITIES TICKET #4512 (URGENT): dangling conduit, aisle six. live.",
          "opened 3 years ago. every unreviewed merge shakes the racks a little looser.",
          "status: 'investigating'.",
        ],
      },
    },
  },
  {
    id: "o4",
    world: W,
    name: "Penthouse Audit",
    music: "boss",
    backdrop: "penthouse",
    intro: [
      "The penthouse. Red audit lights everywhere. Something enormous is grinning with too many eyes.",
      "Glass suites ring the boardroom. The audit happens at the center — so does the way up.",
    ],
    map: [
      "################################################################",
      "#..............................................................#",
      "#.o...........,..........&...............................o..o..#",
      "#.........................................................**...#",
      "#..............................................................#",
      "#.......#!!!!!!!!!!!!!!!!!!!!!!!.!!!!!!!!!!!!!!!!!!!!!!#.......#",
      "#.......!........o...#......................#........o.!.......#",
      "#.......!...h........#...,..o.....^^.w......#..======..!.......#",
      "#..,....!......b.......................................!....,..#",
      "#.......!.o....&.....#........,.............#.....o....!.......#",
      "#.......!............#......................#..........!.......#",
      "#.......!.................################.............!.......#",
      "#.......!.................#..o.=....=....#.,...........!.......#",
      "#....s.....,..............#..............#........o.......b....#",
      "#..P...............,....c.Z.......X......#.....................#",
      "#.......!.................#..............#.............!.......#",
      "#.......!....,............#..............#....^^.......!.......#",
      "#.......!.................#...........o..#....^........!.......#",
      "#.......!.................################.............!.......#",
      "#.......!.........o..#......................#.......,..!.......#",
      "#.......!...b...............o...|.................b....!...&...#",
      "#.......!.o......&...#......................#...&....o.!.......#",
      "#.......#!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!#.......#",
      "#..............................................................#",
      "#...&..........................................................#",
      "#............................................,...............o.#",
      "#..............................................................#",
      "################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GOLEMITE,
      Z: { kind: "encounter", encounterId: "o-boss" },
      X: { kind: "exit" },
      h: {
        kind: "sign",
        text: [
          "a tiny shrine: a ceramic octocat and eight sticky notes, all reading 'protect main'.",
          "someone has left it a coin. the octocat seems happy.",
        ],
      },
      s: {
        kind: "sign",
        text: [
          "AUDIT CHECKLIST: visibility · access · protection · scanning.",
          "Four lines between you and the worst week of your career.",
        ],
      },
      w: {
        kind: "sign",
        text: [
          "FACILITIES (penthouse annex): the audit-creature chewed through the server risers.",
          "live wiring on the executive carpet. the carpet was italian. step around it.",
        ],
      },
    },
  },
];
