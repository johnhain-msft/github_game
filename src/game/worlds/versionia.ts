/**
 * Versionia — the Git District. Four levels: the add/commit cycle, branching,
 * merging (incl. the MergeWraith conflict), and remotes under boss pressure.
 * Maps are ASCII (see tilemap.ts); every encounter carries its solution script,
 * which the test suite replays to prove the lesson is solvable.
 */

import type { EncounterDef } from "../../engine/encounter";
import type { LevelData } from "../../engine/types";
import { ENEMIES } from "../enemies";
import {
  branchExists,
  reachableFrom,
  fileContains,
  fileExists,
  hasCommit,
  headHasParents,
  onBranch,
  ran,
  seed,
} from "./helpers";

// ---------------------------------------------------------------- encounters

export const VERSIONIA_ENCOUNTERS: EncounterDef[] = [
  {
    id: "v-untracked",
    world: "versionia",
    enemy: ENEMIES.untracked,
    intro: [
      "A pale shape rises from a pile of lost laptops…",
      'THE UNTRACKED: "So much work, vanished with so many coffee spills. Join them."',
      "Save your work where nothing can eat it. Build a repository.",
    ],
    objectives: [
      {
        id: "init",
        desc: "Turn this folder into a git repository",
        check: (v) => v.git.initialized,
        hints: [
          "every repo starts with the same two words.",
          "the command creates a hidden .git folder that will remember everything.",
          "type: git init",
        ],
        teach:
          "git init created .git/ — the memory this ghost can't touch. One repo = one project.",
        credit: ["git init"],
        xp: 15,
      },
      {
        id: "file",
        desc: 'Create a README.md with something in it (echo "..." > README.md)',
        check: (v) =>
          fileExists(v, "README.md") &&
          (v.env.fs["README.md"] ?? "").length > 0,
        hints: [
          'the shell can write files: echo "text" > filename',
          'type: echo "# ghostbusting notes" > README.md',
        ],
        teach:
          "files start in the working tree — git sees them but doesn't protect them yet.",
        xp: 10,
      },
      {
        id: "status",
        desc: "Ask git what it sees (check the repo's status)",
        check: (v) => ran(v, "git status"),
        hints: [
          "status is the radar you'll run a hundred times a day.",
          "type: git status",
        ],
        teach:
          "read it top to bottom: branch, then staged, then unstaged, then untracked. 'Untracked' is the ghost's favorite word.",
        credit: ["git status"],
        xp: 10,
      },
      {
        id: "add",
        desc: "Stage README.md for the next commit",
        check: (v) => v.git.index["README.md"] !== undefined,
        hints: [
          "staging means 'include this in my next save point'.",
          "type: git add README.md   (git add . stages everything)",
        ],
        teach:
          "the staging area lets you choose what goes in each commit — a photo you compose before taking it.",
        credit: ["git add"],
        xp: 15,
      },
      {
        id: "commit",
        desc: "Commit it with a message",
        check: (v) => v.git.headCommit() !== null,
        hints: [
          "a commit is a save point with a story attached.",
          "the -m flag carries the message.",
          'type: git commit -m "first commit"',
        ],
        teach:
          "committed. The Untracked can't touch anything a commit remembers.",
        credit: ["git commit"],
        xp: 20,
      },
    ],
    outro: [
      "THE UNTRACKED dissolves into tracked, versioned mist.",
      "Nothing you commit is ever lost to a coffee spill again.",
    ],
    solution: [
      "git init",
      'echo "# ghostbusting notes" > README.md',
      "git status",
      "git add README.md",
      'git commit -m "first commit"',
    ],
  },
  {
    id: "v-cycle",
    world: "versionia",
    enemy: ENEMIES.untracked,
    intro: [
      'The ghost reassembles from spare USB sticks. "One save point? Adorable."',
      "Prove the cycle is a habit: change → status → stage → commit → log.",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "# field notes" > README.md',
        "git add .",
        'git commit -m "first commit"',
      ]),
    objectives: [
      {
        id: "edit",
        desc: 'Add a new line to README.md (echo "..." >> README.md appends)',
        check: (v) => fileContains(v, "README.md", "\n"),
        hints: [
          ">> appends instead of overwriting.",
          'type: echo "day one: survived" >> README.md',
        ],
        teach:
          "a tracked file you've edited shows as 'modified' — run git status and see.",
        xp: 10,
      },
      {
        id: "commit2",
        desc: "Stage and commit the change with message containing 'day one'",
        check: (v) => hasCommit(v, "day one"),
        hints: [
          "same two moves as before: add, then commit.",
          'git add README.md && … actually, one at a time: git add README.md, then git commit -m "day one"',
        ],
        teach:
          "that's the loop you'll run forever: edit → add → commit. Small commits, clear messages.",
        credit: ["git add", "git commit"],
        xp: 20,
      },
      {
        id: "log",
        desc: "Read the history (one line per commit)",
        check: (v) => ran(v, "git log"),
        hints: [
          "the history command; --oneline keeps it tight.",
          "type: git log --oneline",
        ],
        teach:
          "newest first, each with its id — those ids are save points you can return to.",
        credit: ["git log"],
        xp: 10,
      },
    ],
    outro: [
      '"A… habit?! I can\'t haunt a HABIT!" The Untracked unravels for good.',
    ],
    solution: [
      'echo "day one: survived" >> README.md',
      "git add README.md",
      'git commit -m "day one"',
      "git log --oneline",
    ],
  },
  {
    id: "v-branch",
    world: "versionia",
    enemy: ENEMIES.forkPhantom,
    intro: [
      'FORK PHANTOM: "You work on main like it\'s 1999. One slip and production burns."',
      "Make a safe parallel universe for the new login page.",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "app v1" > app.txt',
        "git add .",
        'git commit -m "base"',
      ]),
    objectives: [
      {
        id: "mkbranch",
        desc: "Create AND switch to a branch named feature/login",
        check: (v) => onBranch(v, "feature/login"),
        hints: [
          "one command can create and move in one go.",
          "git switch -c <name>   (older spelling: git checkout -b <name>)",
          "type: git switch -c feature/login",
        ],
        teach:
          "a branch is just a movable label on a commit — cheap to make, safe to break.",
        credit: ["git switch"],
        xp: 15,
      },
      {
        id: "workonit",
        desc: "Create login.txt and commit it here with message containing 'login'",
        check: (v) => onBranch(v, "feature/login") && hasCommit(v, "login"),
        hints: [
          "same cycle as always, just on this branch: file → add → commit.",
          'echo "login page" > login.txt, then git add ., then git commit -m "login page"',
        ],
        teach: "this commit exists only on feature/login — main hasn't moved.",
        credit: ["git add", "git commit"],
        xp: 20,
      },
      {
        id: "goback",
        desc: "Switch back to main and look around (ls)",
        check: (v) => onBranch(v, "main") && ran(v, "ls"),
        hints: [
          "git switch main — then ls to see the working tree change under you.",
        ],
        teach:
          "login.txt vanished! Not lost — it lives on the other branch. Switching branches swaps your files.",
        credit: ["git switch"],
        xp: 15,
      },
    ],
    outro: [
      'FORK PHANTOM: "…safe experiments? My whole brand, ruined." It forks itself into nothing.',
    ],
    solution: [
      "git switch -c feature/login",
      'echo "login page" > login.txt',
      "git add .",
      'git commit -m "login page"',
      "git switch main",
      "ls",
    ],
  },
  {
    id: "v-nav",
    world: "versionia",
    enemy: ENEMIES.forkPhantom,
    intro: [
      'The phantom splits into a dozen flickering copies. "Which branch is REAL? Even you don\'t know!"',
      "Master the map: list, create, delete.",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "app" > app.txt',
        "git add .",
        'git commit -m "base"',
        "git switch -c feature/login",
        'echo "login" > login.txt',
        "git add .",
        'git commit -m "login page"',
        "git switch main",
      ]),
    objectives: [
      {
        id: "list",
        desc: "List all branches and spot where you are",
        check: (v) => ran(v, "git branch"),
        hints: [
          "the bare branch command lists; the * marks your spot.",
          "type: git branch",
        ],
        teach:
          "the * is you. Every branch is a parallel copy of the project's story.",
        credit: ["git branch"],
        xp: 10,
      },
      {
        id: "spike",
        desc: "Create a branch named spike/idea and commit idea.txt on it (msg contains 'idea')",
        check: (v) => branchExists(v, "spike/idea") && hasCommit(v, "idea"),
        hints: [
          "switch -c again — then the usual cycle.",
          'git switch -c spike/idea … echo "wild idea" > idea.txt … git add . … git commit -m "idea"',
        ],
        teach:
          "spikes are throwaway branches for experiments — name them so everyone knows.",
        credit: ["git switch", "git commit"],
        xp: 20,
      },
      {
        id: "tidy",
        desc: "Back on main, delete spike/idea — the experiment is over",
        check: (v) => onBranch(v, "main") && !branchExists(v, "spike/idea"),
        hints: [
          "you can't delete the branch you're standing on.",
          "git switch main, then git branch -d spike/idea",
        ],
        teach:
          "dead branches are clutter — delete fearlessly, commits you merged are already safe.",
        credit: ["git branch"],
        xp: 15,
      },
    ],
    outro: [
      "Every phantom copy snaps back into one — and that one bows out. You know where you are now.",
    ],
    solution: [
      "git branch",
      "git switch -c spike/idea",
      'echo "wild idea" > idea.txt',
      "git add .",
      'git commit -m "idea"',
      "git switch main",
      "git branch -d spike/idea",
    ],
  },
  {
    id: "v-ff",
    world: "versionia",
    enemy: ENEMIES.mergeWraith,
    intro: [
      'MERGEWRAITH: "Branches apart foreverrrr… nothing ever ships…"',
      "A finished quickfix branch is waiting. Bring it home to main.",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "app" > app.txt',
        "git add .",
        'git commit -m "base"',
        "git switch -c quickfix",
        'echo "fixed the typo" > fix.txt',
        "git add .",
        'git commit -m "quickfix"',
        "git switch main",
      ]),
    objectives: [
      {
        id: "merge",
        desc: "Merge quickfix into main",
        check: (v) => onBranch(v, "main") && fileExists(v, "fix.txt"),
        hints: [
          "stand on the branch that RECEIVES, then merge the other one in.",
          "type: git merge quickfix",
        ],
        teach:
          "'Fast-forward' — main simply caught up. No new commit needed when histories haven't diverged.",
        credit: ["git merge"],
        xp: 20,
      },
      {
        id: "tidy",
        desc: "Delete the merged quickfix branch",
        check: (v) => !branchExists(v, "quickfix"),
        hints: ["git branch -d quickfix — its commits are in main now."],
        teach:
          "merge, then tidy. The history keeps everything; the branch list stays readable.",
        credit: ["git branch"],
        xp: 10,
      },
    ],
    outro: [
      'The wraith thins slightly. "fast…forward? no… the OTHER kind will finish you."',
    ],
    solution: ["git merge quickfix", "git branch -d quickfix"],
  },
  {
    id: "v-conflict",
    world: "versionia",
    enemy: ENEMIES.mergeWraith,
    intro: [
      "MERGEWRAITH at full power: two branches changed the SAME line of slogan.txt.",
      '"<<<<<<< your hopes ======= my chaos >>>>>>> — DROWN in my markers!"',
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "ship fast, break things" > slogan.txt',
        "git add .",
        'git commit -m "base slogan"',
        "git switch -c feature/tagline",
        'echo "ship safe, fix things" > slogan.txt',
        "git add .",
        'git commit -m "safety tagline"',
        "git switch main",
        'echo "ship fast, fix things" > slogan.txt',
        "git add .",
        'git commit -m "speed tagline"',
      ]),
    objectives: [
      {
        id: "collide",
        desc: "Merge feature/tagline into main and face the conflict",
        check: (v) => v.git.conflict !== null,
        hints: [
          "you're on main — merge the feature branch in and brace.",
          "type: git merge feature/tagline",
        ],
        teach:
          "CONFLICT is not an error — it's git refusing to guess which change you meant to keep.",
        credit: ["git merge"],
        xp: 15,
      },
      {
        id: "inspect",
        desc: "Look inside slogan.txt at the conflict markers",
        check: (v) => v.git.conflict !== null && ran(v, "cat slogan.txt"),
        hints: ["cat slogan.txt — read the battlefield before swinging."],
        teach:
          "<<<<<<< HEAD is your side, >>>>>>> is theirs, ======= is the fence. Your job: replace all of it with the truth.",
        xp: 10,
      },
      {
        id: "resolve",
        desc: "Fix slogan.txt (one clean line, no markers) and stage it",
        check: (v) =>
          v.git.conflict === null && v.git.index["slogan.txt"] !== undefined,
        hints: [
          "overwrite the file with the version you actually want, then add it.",
          'echo "ship safe AND fast" > slogan.txt, then git add slogan.txt',
        ],
        teach:
          "staging a conflicted file is how you tell git 'resolved — I choose this'.",
        credit: ["git add"],
        xp: 20,
      },
      {
        id: "conclude",
        desc: "Commit to conclude the merge",
        check: (v) => headHasParents(v, 2),
        hints: [
          'git commit -m "merge tagline" — this commit gets TWO parents.',
        ],
        teach:
          "a merge commit stitches both histories together — the wraith's power source, now yours.",
        credit: ["git commit", "git merge"],
        xp: 25,
      },
    ],
    outro: [
      "The markers drain out of the air like old ink.",
      'MERGEWRAITH: "resolved…? by HAND?? impossible…" — gone.',
    ],
    solution: [
      "git merge feature/tagline",
      "cat slogan.txt",
      'echo "ship safe AND fast" > slogan.txt',
      "git add slogan.txt",
      'git commit -m "merge tagline"',
    ],
  },
  {
    id: "v-boss",
    world: "versionia",
    enemy: ENEMIES.historyEater,
    intro: [
      "The district archive is EMPTY. HISTORY-EATER v9 licks a commit off its claws.",
      '"No shared history, no teamwork. No teamwork, no humans in MY marketplace."',
      "Rebuild the team's remote and force this thing to choke on a synchronized timeline.",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "the plan" > plan.txt',
        "git add .",
        'git commit -m "the plan v1"',
      ]),
    objectives: [
      {
        id: "remote",
        desc: "Connect this repo to the team server: add a remote named origin (any url)",
        check: (v) => v.git.remote !== null,
        hints: [
          "a remote is a bookmark to a shared copy.",
          "type: git remote add origin github.local:dev/resistance.git",
        ],
        teach:
          "'origin' is just the conventional name for the main shared copy.",
        credit: ["git remote"],
        xp: 15,
      },
      {
        id: "push",
        desc: "Publish main to origin (first push sets the upstream)",
        check: (v) => v.git.remote?.branches["main"] !== undefined,
        hints: [
          "plain push will refuse — it doesn't know where this branch lives yet.",
          "-u remembers the destination for next time.",
          "type: git push -u origin main",
        ],
        teach:
          "pushed. Teammates can see your commits now — and one of them just pushed too…",
        credit: ["git push"],
        onDone: (v) =>
          v.git.teammatePush("main", "mona: barricade notes", {
            "barricade.txt": "hold the line",
          }),
        xp: 20,
      },
      {
        id: "work",
        desc: "Commit your defense plans (edit plan.txt, message contains 'defense')",
        check: (v) => hasCommit(v, "defense"),
        hints: [
          'echo "counterattack at dawn" >> plan.txt … add … git commit -m "defense plans"',
        ],
        teach:
          "meanwhile the remote moved — your next push is about to learn something important.",
        credit: ["git add", "git commit"],
        xp: 15,
      },
      {
        id: "sync",
        desc: "Your push will be rejected — integrate the team's work (pull), then push",
        check: (v) =>
          v.git.remote?.branches["main"] === v.git.branches["main"] &&
          headHasParents(v, 2) &&
          fileExists(v, "barricade.txt"),
        hints: [
          "try git push and READ the rejection — it tells you the fix.",
          "git pull merges the teammate's commit into yours; then push again.",
          "sequence: git push (rejected) → git pull → git push",
        ],
        teach:
          "rejected ≠ broken. Pull first, merge, push — that's the daily rhythm of a team.",
        credit: ["git pull", "git push"],
        xp: 30,
      },
    ],
    outro: [
      "HISTORY-EATER v9 tries to swallow the timeline — and chokes on a merge commit.",
      '"TWO parents?! synchronized?! humans aren\'t supposed to COORDINATE—" ERROR. ERROR.',
      "The archive lights flicker back on. Versionia's history is safe.",
    ],
    solution: [
      "git remote add origin github.local:dev/resistance.git",
      "git push -u origin main",
      'echo "counterattack at dawn" >> plan.txt',
      "git add plan.txt",
      'git commit -m "defense plans"',
      "git push",
      "git pull",
      "git push",
    ],
  },
  {
    id: "v-rebase",
    world: "versionia",
    enemy: ENEMIES.timeTangler,
    intro: [
      "Deep under the district: the Replay Chamber, where timelines are re-woven.",
      "THE TIME TANGLER guards it, draped in merge bubbles like party streamers.",
      "Untangle this repo: pick the hotfix across, then straighten the feature's history.",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "v1" > release.txt',
        "git add .",
        'git commit -m "base release"',
        "git switch -c hotfix",
        'echo "plugged" > leak.txt',
        "git add .",
        'git commit -m "hotfix: patch the leak"',
        "git switch main",
        "git switch -c feature/ui",
        'echo "panel" > panel.txt',
        "git add .",
        'git commit -m "ui: new panel"',
        'echo "polish" >> panel.txt',
        "git add .",
        'git commit -m "ui: polish panel"',
        "git switch main",
        'echo "docs" > docs.txt',
        "git add .",
        'git commit -m "main: ship docs"',
      ]),
    objectives: [
      {
        id: "survey",
        desc: "Survey the tangle: read main's history, then the hotfix branch's (git log <branch>)",
        check: (v) => ran(v, "git log") && ran(v, "git log hotfix"),
        hints: [
          "git log --oneline shows where YOU are; git log <branch> --oneline shows any other timeline.",
          "run both: git log --oneline, then git log hotfix --oneline",
        ],
        teach:
          "a revision is anything git can resolve: a commit id, or a branch name meaning its tip.",
        credit: ["git log"],
        xp: 15,
      },
      {
        id: "pick",
        desc: "The leak is urgent: cherry-pick the hotfix commit onto main",
        check: (v) => onBranch(v, "main") && reachableFrom(v, "main", "hotfix"),
        hints: [
          "cherry-pick copies ONE commit onto where you stand — no full merge needed.",
          "a branch name works as the revision: it means that branch's newest commit.",
          "type: git cherry-pick hotfix",
        ],
        teach:
          "cherry-pick = surgical transplant. The original commit stays on its branch, untouched.",
        credit: ["git cherry-pick"],
        xp: 25,
      },
      {
        id: "rebase",
        desc: "Straighten feature/ui: switch to it and rebase onto main",
        check: (v) =>
          onBranch(v, "feature/ui") &&
          v.git.isAncestor(
            v.git.branches["main"],
            v.git.branches["feature/ui"],
          ),
        hints: [
          "rebase replays YOUR commits on top of the target — same changes, straighter story.",
          "git switch feature/ui, then git rebase main",
        ],
        teach:
          "rebased: your work now begins where main ends. Golden rule — never rebase commits others already pulled.",
        credit: ["git rebase"],
        xp: 30,
      },
      {
        id: "land",
        desc: "Land it: back on main, merge feature/ui — watch it fast-forward",
        check: (v) =>
          onBranch(v, "main") &&
          v.git.branches["main"] === v.git.branches["feature/ui"],
        hints: [
          "git switch main, then git merge feature/ui — no merge bubble this time.",
        ],
        teach:
          "rebase + fast-forward merge = the linear history your teammates can actually read.",
        credit: ["git merge"],
        xp: 20,
      },
    ],
    outro: [
      "The Tangler's streamers pull taut into one clean, straight thread.",
      '"linear…? readable…? who ARE you people…" — it unravels politely.',
    ],
    solution: [
      "git log --oneline",
      "git log hotfix --oneline",
      "git cherry-pick hotfix",
      "git switch feature/ui",
      "git rebase main",
      "git switch main",
      "git merge feature/ui",
    ],
  },
  {
    id: "v-vault",
    world: "versionia",
    enemy: ENEMIES.detachedHead,
    intro: [
      "An iron vault sunk into the chamber wall. Drifting before it: a head. Just a head.",
      'THE DETACHED HEAD: "The passphrase sleeps in a timeline nobody walks. FIND it. SPEAK it. Or join me."',
      "(optional vault — no lesson here, only treasure and applied knowledge. Hints cost your grade nothing… but where's the fun?)",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "sealed" > vault.txt',
        "git add .",
        'git commit -m "the vault stands sealed"',
        "git switch -c relic",
        'echo "an old key" > key.txt',
        "git add .",
        'git commit -m "relic: the passphrase is open-sesame-1859"',
        "git switch main",
      ]),
    objectives: [
      {
        id: "find",
        desc: "The passphrase hides in a timeline named 'relic'. Read its history without leaving main.",
        check: (v) => ran(v, "git log relic"),
        hints: [
          "a branch name works anywhere a commit id does — even in git log.",
          "type: git log relic --oneline",
        ],
        teach:
          "you read another branch's story without switching to it. Historians do this all day.",
        credit: ["git log"],
        xp: 15,
      },
      {
        id: "speak",
        desc: "SPEAK the passphrase: create a branch named exactly what the relic commit told you",
        check: (v) => branchExists(v, "open-sesame-1859"),
        hints: [
          "the passphrase is inside the relic commit's message. Branch names are speech here.",
          "type: git switch -c open-sesame-1859",
        ],
        teach:
          "the HEAD shudders — someone finally READ the history instead of guessing.",
        credit: ["git switch"],
        xp: 25,
      },
      {
        id: "take",
        desc: "Take the key home: get the relic commit onto main (you learned this in the Replay Chamber)",
        check: (v) => onBranch(v, "main") && fileExists(v, "key.txt"),
        hints: [
          "one commit, copied across timelines — no merge required.",
          "git switch main, then git cherry-pick relic",
        ],
        teach: "cherry-pick: the vault's own trick, used against it.",
        credit: ["git cherry-pick"],
        xp: 30,
      },
    ],
    outro: [
      'THE DETACHED HEAD: "named… reachable… remembered…" It attaches to your branch and dissolves, at peace.',
      "The vault door swings open. Help yourself.",
    ],
    solution: [
      "git log relic --oneline",
      "git switch -c open-sesame-1859",
      "git switch main",
      "git cherry-pick relic",
    ],
  },
  {
    id: "v-skirmish-recon",
    world: "versionia",
    enemy: ENEMIES.buggle,
    intro: [
      'A Buggle skitters into your path and flashes a badge. "bzzt. POP QUIZ."',
      "Field skirmish — prove your radar works and it powers down.",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "street notes" > notes.txt',
        "git add .",
        'git commit -m "patrol notes"',
      ]),
    objectives: [
      {
        id: "status",
        desc: "Radar on: check this repo's status",
        check: (v) => ran(v, "git status"),
        hints: [
          "the command you'll run a hundred times a day.",
          "type: git status",
        ],
        credit: ["git status"],
        xp: 6,
      },
      {
        id: "log",
        desc: "Read its history, one line per commit",
        check: (v) => ran(v, "git log"),
        hints: ["history, compact.", "type: git log --oneline"],
        credit: ["git log"],
        xp: 6,
      },
    ],
    outro: ['The Buggle buzzes, almost disappointed. "bzzt. carry on." It powers down.'],
    solution: ["git status", "git log --oneline"],
  },
  {
    id: "v-skirmish-commit",
    world: "versionia",
    enemy: ENEMIES.glitch,
    intro: [
      "A Glitch flickers into your path waving an unsaved file like a hostage.",
      "scratch.txt sits naked in the working tree. Save it properly — the Glitch loses its leverage.",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "base" > app.txt',
        "git add .",
        'git commit -m "base"',
        'echo "half-finished idea" > scratch.txt',
      ]),
    objectives: [
      {
        id: "stage",
        desc: "Stage scratch.txt for the next commit",
        check: (v) => v.git.index["scratch.txt"] !== undefined,
        hints: [
          "include it in your next save point.",
          "type: git add scratch.txt",
        ],
        credit: ["git add"],
        xp: 7,
      },
      {
        id: "commit",
        desc: "Commit it (message containing 'saved')",
        check: (v) => hasCommit(v, "saved"),
        hints: ['type: git commit -m "saved the scratch"'],
        credit: ["git commit"],
        xp: 8,
      },
    ],
    outro: [
      'The Glitch gra̴bs at the file — it\'s already in history. "n̵o̵ ̵f̵a̵i̵r̵." It fizzles out.',
    ],
    solution: ["git add scratch.txt", 'git commit -m "saved the scratch"'],
  },
];

// ---------------------------------------------------------------- levels

const W = "versionia";

/** shared fight legends: wandering Syndicate bots carry field skirmishes */
const BUGGLE = {
  kind: "bot",
  bot: "buggle",
  range: 4,
  fight: "v-skirmish-recon",
} as const;
const GLITCH = {
  kind: "bot",
  bot: "glitch",
  range: 3,
  fight: "v-skirmish-commit",
} as const;

export const VERSIONIA_LEVELS: LevelData[] = [
  {
    id: "v1",
    world: W,
    name: "First Day Jitters",
    music: "world",
    backdrop: "versionia",
    intro: [
      "Versionia, the Git District. Lost work drifts through the streets like fog.",
      'A recruiter\'s note: "Clear the district and the Version Guild will vouch for you."',
    ],
    map: [
      "################################################################",
      "#...o...........^^....................o...#....................#",
      "#...............^.......o.................#....................#",
      "########.#####################.############..######............#",
      "###!##!#.###!##!##!##!##!##!##.##!##!##!###..##!!##.......o....#",
      "###!##!#.###!##!##!##!##!##!##.##!##!##!###..######............#",
      "########.#####################.############....................#",
      "#.....|...........................|.......#..o...........*.....#",
      "#...........,.o..........u.....,..........#.......b............#",
      "#...P.s...............,.............,.....#...**...............#",
      "#........,.......................c........A....................#",
      "#....,....................................#.............,...X..#",
      "#..............,...........,........o.....#......,.............#",
      "#.................|.....,.................#....................#",
      "############.#############.################.........**.........#",
      "#...................&.....................#....................#",
      "#....&...........................&.....o..#............o.......#",
      "#...............^^^^^^....................#.......&&...........#",
      "#...............^^^^^^t.....b.............#....................#",
      "#..o............^^^^^^....................#....o...............#",
      "#....................................&....#..................o.#",
      "#........&....................o...........#....................#",
      "#.........................................#....................#",
      "################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: BUGGLE,
      A: { kind: "encounter", encounterId: "v-untracked" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "← parents' house | Version Guild (through the arch) →",
          "WASD/arrows walk · E reads & talks · wandering bots pick fights — beat one and it powers down for the day",
          "Side streets are optional. Coins hide there. So do bots.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "THE POND OF LOST WORK — NO FISHING",
          "every coffee-spilled laptop and chewed USB stick in town drains here.",
          "what was never committed cannot be refunded. — Parks Dept.",
        ],
      },
      u: {
        kind: "npc",
        npc: "neighbor",
        text: [
          'A NEIGHBOR, sweeping pale residue off her stoop: "Third spill this week. The pond keeps rising."',
          '"Don\'t stand in the puddles, dear. That\'s somebody\'s thesis."',
        ],
      },
    },
  },
  {
    id: "v2",
    world: W,
    name: "The Cycle Path",
    music: "world",
    backdrop: "versionia",
    intro: [
      "The guild test: prove the edit→add→commit loop is muscle memory, not luck.",
      "The path out of town forks past the underpass. Both prongs are worth walking.",
    ],
    map: [
      "####################################################################",
      "#.............##############..................^^^..................#",
      "#.............##############.....g..o....o....^^^..................#",
      "#.............##############..................^^^..................#",
      "#..........o..##############......##########..^^^..o...............#",
      "#...o.........##############......##########..^^^..................#",
      "#.............##############.....&####!#####.o^^^.............&....#",
      "#.......&.....##############......##########..^^^...&..............#",
      "#.............##############..o...##########..^^^..................#",
      "#.............##############..................^^^........o.........#",
      "#.............#............#........,.........^^^..................#",
      "#.............#.........,..#..................###..........,.......#",
      "#...P.s...,.........c......A...f......b.....,..B......b........X...#",
      "#.............#.........,..#..................###..................#",
      "#.............#............#.......,..........^^^..................#",
      "#.............##############..................^^^............o.....#",
      "#.............##############......o...........^^^....o.............#",
      "#.....&.......##############..................^^^..................#",
      "#.............##############.o................^^^.........&........#",
      "#........o....##############..................^^^..................#",
      "#.............##############..&...............^^^..................#",
      "#.............##############..................^^^......&........o..#",
      "#.............##############..................^^^..................#",
      "#.............##############..................^^^..................#",
      "#.............##############..................^^^..................#",
      "####################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: BUGGLE,
      g: GLITCH,
      A: { kind: "encounter", encounterId: "v-cycle" },
      B: { kind: "encounter", encounterId: "v-branch" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "THE CYCLE PATH — guild proverb: commit early, commit often,",
          "write messages your future self can read.",
          "(the gutter ahead brims with changes nobody ever committed. the bridge is guarded.)",
        ],
      },
      f: {
        kind: "sign",
        text: [
          "⑂ THE PATH FORKS",
          "main road: east, over the gutter bridge.",
          "scenic loop: north — longer, prettier, strictly optional. like a good spike branch.",
        ],
      },
    },
  },
  {
    id: "v3",
    world: W,
    name: "The Merge Caves",
    music: "tense",
    backdrop: "caves",
    intro: [
      "Below the district, histories diverge and collide. The MergeWraith nests here.",
      "Three tunnels down. The caves reward poking into corners — carefully.",
    ],
    map: [
      "################################################################",
      "################################################################",
      "##.............################################.o....o...#######",
      "##.............################################........o.#######",
      "##..P.s..................####################.................##",
      "##.......................####################..............o..##",
      "##.............########..####################..o.......b......##",
      "##.........o...########..####################.................##",
      "##.............########.A####################.....^^..........##",
      "#######################..####################.....^^^.........##",
      "#######################..####################.................##",
      "#######################..####################.................##",
      "#######################..####################............,....##",
      "##################.............o...##########.................##",
      "##################........c........##########.................##",
      "############.........u.................D........c.............##",
      "############.M..........b..............#......................##",
      "############...o............^^.....##########.................##",
      "##################.o........^......##########........**.......##",
      "##################.................##########.o.............o.##",
      "#############################################.................##",
      "#############################################.................##",
      "####################################################..##########",
      "####################################################E###########",
      "####################################################..##########",
      "####################################################..##########",
      "############################################...b.............###",
      "############################################..o..........X...###",
      "############################################.....o...........###",
      "################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GLITCH,
      A: { kind: "encounter", encounterId: "v-nav" },
      D: { kind: "encounter", encounterId: "v-ff" },
      E: { kind: "encounter", encounterId: "v-conflict" },
      X: { kind: "exit" },
      u: {
        kind: "npc",
        npc: "spelunker",
        text: [
          'A VERY CALM SPELUNKER: "Been down here since the Great Conflict of v0.9. The markers… you stop seeing the markers after a while."',
          '"Tip from the deep: read the battlefield before you swing. cat the file. ALWAYS cat the file."',
          '"And the purple pools? Old conflict residue. Still corrosive. Walk around."',
        ],
      },
      M: {
        kind: "sign",
        text: [
          "THE LOST BRANCH MEMORIAL",
          "for every branch deleted unmerged: gone --force, not forgotten.",
          "(fresh flowers. someone still visits.)",
        ],
      },
      s: {
        kind: "sign",
        text: [
          "Two truths entered. One file remains.",
          "(the wraith wrote this. ignore the drama — read the markers.)",
        ],
      },
    },
  },
  {
    id: "v4",
    world: W,
    name: "The Empty Archive",
    music: "boss",
    backdrop: "archive",
    intro: [
      "The team archive — stripped bare. Claw marks where the shared history used to be.",
      "Something enormous is still chewing, somewhere past the stacks.",
    ],
    map: [
      "##############################################################",
      "#.........#...........o.........................#............#",
      "#.........#.............................o.......#............#",
      "#.........#..=====.========.========.========...#............#",
      "#.........#....o........^^......................#............#",
      "#..P.s....#.............^......b................#............#",
      "#............=====.========.========.========c..#.........o..#",
      "#.........#......................o..............#............#",
      "#.........#.....................................#...o........#",
      "#.........#..=====.========.========.========...#............#",
      "#.........#................................o....#............#",
      "#.........#...b.................................#.....**.....#",
      "#...&.....#.....................................#............#",
      "#.........######.#####################.######.c.Z........X...#",
      "#.........#.....................................#............#",
      "#.........#......o...........o..................#............#",
      "#.........#.....................................#............#",
      "#.........#..==.=======.========.========.===...#............#",
      "#..,......#.....................................#.......o....#",
      "#.........#.........**...........^^.............#............#",
      "#............................................#.##............#",
      "#.........#..==.=======.========.========.===#.##..o.........#",
      "#.....o...#..................................#n##............#",
      "#.........#...............b........**........####............#",
      "#.........#...............................o.....#............#",
      "#.........#..o..................................#............#",
      "#.........#.....................................#............#",
      "##############################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GLITCH,
      Z: { kind: "encounter", encounterId: "v-boss" },
      X: { kind: "exit" },
      n: {
        kind: "npc",
        npc: "archivist",
        text: ['THE ARCHIVIST: "shh. the shelves are listening."'],
      },
      s: {
        kind: "sign",
        text: [
          "EVACUATION NOTICE: HISTORY-EATER v9 sighted in the stacks.",
          "Remember your training: remote, push, pull, push.",
          "The dark pools are shredded history — what it couldn't finish. Don't touch.",
        ],
      },
    },
  },
  {
    id: "v5",
    world: W,
    name: "The Replay Chamber",
    music: "tense",
    backdrop: "caves",
    intro: [
      "Below the archive: a chamber of concentric rings where history is re-woven.",
      "Intermediate arts — cherry-pick and rebase. Never on shared commits.",
    ],
    map: [
      "########################################################",
      "#......................................................#",
      "#.........................o............................#",
      "#..o................................................o..#",
      "#.......&.......................................&......#",
      "#.........####################################.........#",
      "#.........#.............o............^^......#.........#",
      "#.........#...&..................b........&..#.........#",
      "#.........#..................................#.........#",
      "#.........#.........################.........#..########",
      "#.........#.........#..............#...o.....#..#.....##",
      "#......c..#.........#..o...........#.........#..#.o.o.##",
      "#..P.s....R.........#......X.......#.........#..V..e..##",
      "#.........#.........#..............#.........#..#.....##",
      "#.........#.........#...........o..#.........#..#.o.o.##",
      "#.........#.....o...#..............#.........#..#.....##",
      "#.........#.........#######.########.........#..########",
      "#.........#..................................#.........#",
      "#.........#..&...b............o..........&...#.........#",
      "#.........#..................................#.........#",
      "#.........####################################.........#",
      "#..............................................&.......#",
      "#..o................^^......................b.......o..#",
      "#............................o.........................#",
      "#......................................................#",
      "########################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GLITCH,
      R: { kind: "encounter", encounterId: "v-rebase" },
      V: { kind: "encounter", encounterId: "v-vault" },
      X: { kind: "exit" },
      e: {
        kind: "sign",
        text: [
          "THE VAULT LEDGER, final entry:",
          '"day 4,380: still sealed. the ghost outside keeps muttering about being unreachable.',
          'we are keeping the coins. — the management"',
        ],
      },
      s: {
        kind: "sign",
        text: [
          "REPLAY CHAMBER RULES:",
          "1. copies, not moves. 2. straight beats tangled.",
          "3. NEVER re-weave a timeline someone else already pulled.",
        ],
      },
    },
  },
];
