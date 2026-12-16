/**
 * The Foundry — Act II's shipping district (GitHub for Developers:
 * Intermediate). The old ACTIONS FOUNDRY blast doors finally open: clone &
 * identity, Pages, tags & releases, interactive rebase, cherry-pick, bisect,
 * conflicts, CODEOWNERS & rulesets, PR review, workflow logs, IssueOps.
 */

import type { EncounterDef } from "../../engine/encounter";
import type { LevelData } from "../../engine/types";
import { installCloneSource } from "../../engine/gitvm-ext";
import { ENEMIES } from "../enemies";
import { fileContains, onBranch, ran, reachableFrom, seed } from "./helpers";

const W = "foundry";

export const FOUNDRY_ENCOUNTERS: EncounterDef[] = [
  // ───────────────────────────── f1 · The Receiving Dock ──
  {
    id: "f-clone",
    world: W,
    enemy: ENEMIES.keyless,
    intro: [
      "Monday, 8:58 AM. The blast doors grind open on your badge — barely.",
      "A pale shape blocks the receiving dock, jangling a ring with no keys on it.",
      "THE KEYLESS: \"Work order 1: clone the dockyard repo. You can't. You're NOBODY. git doesn't even know your NAME.\"",
      "(It's right. Introduce yourself first — then take the Cooperative's code.)",
    ],
    setup: (v) =>
      installCloneSource(v.git, "github.local:coop/dockyard.git", [
        {
          msg: "scaffold the dockyard",
          files: {
            "README.md": "# dockyard — the Cooperative ships from here",
          },
        },
        { msg: "add crane controls", files: { "crane.js": "lift(gently)" } },
        { msg: "add shipping manifest", files: { "manifest.txt": "3 crates" } },
      ]),
    objectives: [
      {
        id: "name",
        desc: 'Introduce yourself: git config user.name "Your Name"',
        check: (v) => !!v.git.config["user.name"],
        hints: [
          "every commit you ever make is signed with this.",
          'type: git config user.name "Dev" (any name you like)',
        ],
        teach:
          "config travels with you, not the repo — set it once per machine, every commit wears it.",
        credit: ["git config"],
        xp: 10,
      },
      {
        id: "email",
        desc: "…and an address: git config user.email <you@somewhere>",
        check: (v) => !!v.git.config["user.email"],
        hints: ["same shape: git config user.email dev@coop.town"],
        teach:
          "name + email is your signature on history. GitHub matches commits to accounts by this email.",
        credit: ["git config"],
        xp: 10,
      },
      {
        id: "clone",
        desc: "Take the code: git clone github.local:coop/dockyard.git",
        check: (v) => v.git.initialized && !!v.git.remote,
        hints: [
          "clone copies the ENTIRE history, not just the files — and wires up the remote for free.",
          "type: git clone github.local:coop/dockyard.git",
        ],
        teach:
          "a clone is the whole repository: every commit, every branch, plus 'origin' already configured.",
        credit: ["git clone"],
        xp: 15,
      },
      {
        id: "look",
        desc: "Read what you now hold: git log --oneline",
        check: (v) => ran(v, "git log"),
        hints: ["type: git log --oneline"],
        teach:
          "three commits of dockyard history came down the wire with the code. History IS the product.",
        credit: ["git log"],
        xp: 10,
      },
    ],
    outro: [
      "THE KEYLESS rattles its empty ring once more… and a key MATERIALIZES on it. Then another. It stares, bewildered.",
      '"You… exist now. HR will be furious." It drifts aside. The dock is yours.',
    ],
    solution: [
      'git config user.name "Dev"',
      "git config user.email dev@coop.town",
      "git clone github.local:coop/dockyard.git",
      "git log --oneline",
    ],
  },
  {
    id: "f-pages",
    world: W,
    enemy: ENEMIES.stageFright,
    intro: [
      "Work order 2: the dockyard's welcome site has no banner, and the Cooperative wants it LIVE today.",
      "A trembling fog coils around the staging area, whispering reasons to wait.",
      'STAGE FRIGHT: "Ship it? To the PUBLIC? What if there\'s a TYPO? Better to branch forever and merge never…"',
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "<h1>Dockyard</h1>" > index.html',
        "git add .",
        'git commit -m "scaffold the site"',
        "git remote add origin github.local:coop/site.git",
        "git push -u origin main",
      ]),
    objectives: [
      {
        id: "branch",
        desc: "Work safely on a branch: git switch -c feature/banner",
        check: (v) => onBranch(v, "feature/banner"),
        hints: ["type: git switch -c feature/banner"],
        teach:
          "a branch is a free sandbox — main stays shippable while you work.",
        credit: ["git switch"],
        xp: 10,
      },
      {
        id: "banner",
        desc: "Add banner.html and commit it on your branch",
        check: (v) =>
          onBranch(v, "feature/banner") &&
          v.git.headTree()["banner.html"] !== undefined,
        hints: [
          "make the file, stage it, commit it — the cycle you know.",
          'echo "<header>WELCOME TO THE DOCKYARD</header>" > banner.html — then git add . and git commit -m "add banner"',
        ],
        teach:
          "committed on the branch: main hasn't moved, your work is saved.",
        credit: ["git commit"],
        xp: 15,
      },
      {
        id: "merge",
        desc: "Land it: switch back to main and merge your branch",
        check: (v) =>
          onBranch(v, "main") && v.git.headTree()["banner.html"] !== undefined,
        hints: ["git switch main — then git merge feature/banner"],
        teach:
          "fast-forward: main simply caught up to your branch. The cleanest merge is no merge at all.",
        credit: ["git merge"],
        xp: 15,
      },
      {
        id: "push",
        desc: "Publish the history: git push",
        check: (v) => v.git.remote?.branches["main"] === v.git.branches["main"],
        hints: ["type: git push — upstream is already set from the clone"],
        teach:
          "pushed: the team's remote now tells the same story your machine does.",
        credit: ["git push"],
        xp: 10,
      },
      {
        id: "pages",
        desc: "Take it LIVE: gh pages enable --branch main",
        check: (v) => !!v.actions.pages?.enabled,
        hints: [
          "GitHub Pages serves a branch as a website.",
          "type: gh pages enable --branch main",
        ],
        teach:
          "Pages turns a branch into a URL — push to main, the site updates. Shipping is a habit, not an event.",
        credit: ["gh pages"],
        xp: 15,
      },
    ],
    outro: [
      'The fog thins… and applauds, faintly. STAGE FRIGHT: "it\'s… live? and nothing EXPLODED?"',
      "Somewhere in town, a browser refreshes and a banner says WELCOME.",
    ],
    solution: [
      "git switch -c feature/banner",
      'echo "<header>WELCOME TO THE DOCKYARD</header>" > banner.html',
      "git add .",
      'git commit -m "add welcome banner"',
      "git switch main",
      "git merge feature/banner",
      "git push",
      "gh pages enable --branch main",
    ],
  },
  // ───────────────────────────── f2 · The Crate & Tag Line ──
  {
    id: "f-tags",
    world: W,
    enemy: ENEMIES.unlabeled,
    intro: [
      "The crate line: thousands of identical boxes roll past, none of them labeled.",
      'THE UNLABELED spins the line faster: "WHICH build did we ship to the marketplace? NOBODY KNOWS! Isn\'t it WONDERFUL?"',
      "(Tags are labels on commits. Pin the line down.)",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "crates: 1" > line.txt',
        "git add .",
        'git commit -m "line calibration"',
        'echo "crates: 2" > line.txt',
        "git add .",
        'git commit -m "double throughput"',
        'echo "crates: 3" > line.txt',
        "git add .",
        'git commit -m "triple throughput — stable"',
        "git remote add origin github.local:coop/line.git",
        "git push -u origin main",
      ]),
    objectives: [
      {
        id: "light",
        desc: "Pin the current commit with a lightweight tag: git tag v0.9",
        check: (v) => !!v.git.tags["v0.9"] && !v.git.tags["v0.9"].msg,
        hints: ["type: git tag v0.9"],
        teach:
          "a lightweight tag is just a named pointer — a sticky note on one commit, forever.",
        credit: ["git tag"],
        xp: 10,
      },
      {
        id: "annot",
        desc: 'Mark the STABLE build properly: git tag -a v1.0 -m "why it matters"',
        check: (v) => !!v.git.tags["v1.0"]?.msg,
        hints: [
          "annotated tags carry a message, author and date — release-grade labels.",
          'type: git tag -a v1.0 -m "first stable crate line"',
        ],
        teach:
          "annotated beats lightweight for releases: the label itself explains the moment.",
        credit: ["git tag -a"],
        xp: 15,
      },
      {
        id: "list",
        desc: "Read the labels back: git tag",
        check: (v) => v.env.history.some((h) => h.trim() === "git tag"),
        hints: ["just: git tag — no arguments lists them all"],
        teach:
          "tags don't move. That's the whole point — v1.0 means ONE commit, always.",
        credit: ["git tag"],
        xp: 10,
      },
      {
        id: "share",
        desc: "Labels are local until shared: git push --tags",
        check: (v) => !!v.git.remote?.tags?.["v1.0"],
        hints: [
          "pushing commits does NOT push tags — they travel separately.",
          "type: git push --tags",
        ],
        teach:
          "now the whole team's v1.0 is your v1.0. Labels only matter if they're shared.",
        credit: ["git push --tags"],
        xp: 15,
      },
    ],
    outro: [
      "The line slows. Every crate now wears a crisp label: v0.9… v1.0…",
      'THE UNLABELED reads one, slowly, like a poem. "…stable," it whispers, and powers down content.',
    ],
    solution: [
      "git tag v0.9",
      'git tag -a v1.0 -m "first stable crate line"',
      "git tag",
      "git push --tags",
    ],
  },
  {
    id: "f-release",
    world: W,
    enemy: ENEMIES.unshipped,
    intro: [
      "At the end of the line: a mountain of finished work that never left the building.",
      'THE UNSHIPPED sits atop it: "Version 2 is DONE. Has been for months. But is it REALLY done? One more tweak…"',
      "(Cut the release. Bump, tag, notes, ship.)",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "1.0.0" > VERSION',
        'echo "lift(crates)" > crane.js',
        "git add .",
        'git commit -m "crane v1"',
        'echo "lift(crates, FAST)" > crane.js',
        "git add .",
        'git commit -m "new crane firmware"',
        "git remote add origin github.local:coop/crane.git",
        "git push -u origin main",
      ]),
    objectives: [
      {
        id: "bump",
        desc: "Bump the version: put 2.0.0 in VERSION and commit it",
        check: (v) => (v.git.headTree()["VERSION"] ?? "").includes("2.0.0"),
        hints: [
          "the VERSION file is the single source of truth for what this build calls itself.",
          'echo "2.0.0" > VERSION — then git add . and git commit -m "bump to 2.0.0"',
        ],
        teach:
          "version bumps are commits like any other — reviewable, revertable, blame-able.",
        credit: ["git commit"],
        xp: 10,
      },
      {
        id: "tag",
        desc: 'Label the moment: git tag -a v2.0.0 -m "…"',
        check: (v) => !!v.git.tags["v2.0.0"]?.msg,
        hints: ['type: git tag -a v2.0.0 -m "crane overhaul"'],
        teach:
          "the tag freezes this exact commit as THE 2.0.0 — no ambiguity, ever.",
        credit: ["git tag -a"],
        xp: 10,
      },
      {
        id: "notes",
        desc: 'Publish it: gh release create v2.0.0 --notes "what shipped"',
        check: (v) => v.actions.releases.some((r) => r.tag === "v2.0.0"),
        hints: [
          "a release is a tag with a story — notes tell humans what changed and why they care.",
          'type: gh release create v2.0.0 --notes "New crane. Twice the lift, half the noise."',
        ],
        teach:
          "releases feed changelogs, notify watchers, and carry assets. The tag is for machines; the notes are for people.",
        credit: ["gh release create"],
        xp: 20,
      },
      {
        id: "verify",
        desc: "Confirm it's on the board: gh release list",
        check: (v) => ran(v, "gh release list"),
        hints: ["type: gh release list"],
        teach:
          "shipped. The marketplace can see v2.0.0 — and exactly what it means.",
        credit: ["gh release list"],
        xp: 5,
      },
    ],
    outro: [
      "The mountain of finished work shudders — and rolls out the loading door, crate by labeled crate.",
      'THE UNSHIPPED watches it go. "…it feels," it says slowly, "AMAZING." New sticker on its chassis: SHIP IT.',
    ],
    solution: [
      'echo "2.0.0" > VERSION',
      "git add .",
      'git commit -m "bump version to 2.0.0"',
      'git tag -a v2.0.0 -m "crane overhaul"',
      'gh release create v2.0.0 --notes "New crane. Twice the lift, half the noise."',
      "gh release list",
    ],
  },
  // ───────────────────────────── f3 · History Surgery Ward ──
  {
    id: "f-rebasei",
    world: W,
    enemy: ENEMIES.fixupImp,
    intro: [
      "The surgery ward. On the table: a feature branch, messy as a first draft.",
      'THE FIXUP IMP dances on the commits: "wip! fix typo! wip! My BABIES! The reviewers will suffer BEAUTIFULLY!"',
      "(Interactive rebase: put the commits on the table, reword, squash, close it up.)",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "dock scheduling base" > base.txt',
        "git add .",
        'git commit -m "base: dock systems"',
        'echo "function schedule() {}" > sched.js',
        "git add .",
        'git commit -m "wip"',
        'echo "function schedule(ship) { berth(ship) }" > sched.js',
        "git add .",
        'git commit -m "fix typo"',
        'echo "export const DOCKS = 4" > docks.js',
        "git add .",
        'git commit -m "add dock count config"',
      ]),
    objectives: [
      {
        id: "table",
        desc: "Put the last 3 commits on the table: git rebase -i HEAD~3",
        check: (v) => v.git.rebaseTodo !== null,
        hints: [
          "interactive rebase shows a TODO list of commits you can rewrite.",
          "type: git rebase -i HEAD~3",
        ],
        teach:
          "the todo list is a plan, not a change — nothing happens until you continue.",
        credit: ["git rebase -i"],
        xp: 10,
      },
      {
        id: "reword",
        desc: 'Give commit 1 a real name: reword 1 "feat: dock scheduler core"',
        check: (v) => v.git.rebaseTodo?.picks[0]?.action === "reword",
        hints: ['type: reword 1 "feat: dock scheduler core"'],
        teach:
          "'wip' tells your reviewer nothing. A commit message is documentation with a timestamp.",
        credit: ["reword"],
        xp: 15,
      },
      {
        id: "squash",
        desc: "Fold the typo-fix into the commit above it: squash 2",
        check: (v) => v.git.rebaseTodo?.picks[1]?.action === "squash",
        hints: ["type: squash 2 — it melts into commit 1"],
        teach:
          "nobody needs to review your typo separately from your fix. Squash the noise, keep the signal.",
        credit: ["squash"],
        xp: 15,
      },
      {
        id: "land",
        desc: "Close the patient: git rebase --continue",
        check: (v) =>
          v.git.rebaseTodo === null &&
          reachableFrom(v, "main", "feat: dock scheduler core") &&
          !reachableFrom(v, "main", "wip"),
        hints: ["type: git rebase --continue"],
        teach:
          "3 messy commits became 2 honest ones. History that reads well reviews fast — and this is why you NEVER rebase shared branches.",
        credit: ["git rebase --continue"],
        xp: 20,
      },
    ],
    outro: [
      'THE FIXUP IMP reads the new log. "feat: dock scheduler core…" Its lip trembles. "it\'s… BEAUTIFUL. I HATE IT." It vanishes in a puff of tidy.',
    ],
    solution: [
      "git rebase -i HEAD~3",
      'reword 1 "feat: dock scheduler core"',
      "squash 2",
      "git rebase --continue",
    ],
  },
  {
    id: "f-cherry",
    world: W,
    enemy: ENEMIES.mispick,
    intro: [
      "A siren: the crane's brake fix went to the EXPERIMENTS branch. Production still has no brakes.",
      'THE MISPICK twirls a commit on one finger: "Filed it! Somewhere! Somewhere WRONG! The crane goes CRUNCH tonight!"',
      "(One commit, copied to the branch it belongs on. No merge — surgical.)",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "crane v1 (no brakes??)" > crane.js',
        "git add .",
        'git commit -m "crane baseline"',
        "git switch -c experiments",
        'echo "rocket boosters" > rocket.js',
        "git add .",
        'git commit -m "experiment: rocket crane (DO NOT SHIP)"',
        'echo "crane v1 + brake fix" > crane.js',
        "git add .",
        'git commit -m "hotfix: crane brake patch"',
        "git switch main",
      ]),
    objectives: [
      {
        id: "scout",
        desc: "Find the stray fix — read experiments' history WITHOUT leaving main: git log experiments --oneline",
        check: (v) => ran(v, "git log experiments"),
        hints: [
          "a branch name works anywhere a commit does — even in git log.",
          "type: git log experiments --oneline",
        ],
        teach:
          "you just read another timeline from the safety of your own. No switching required.",
        credit: ["git log"],
        xp: 10,
      },
      {
        id: "pick",
        desc: "Copy ONLY the brake fix onto main: git cherry-pick <that commit>",
        check: (v) =>
          onBranch(v, "main") &&
          reachableFrom(v, "main", "hotfix: crane brake") &&
          !reachableFrom(v, "main", "rocket crane"),
        hints: [
          "cherry-pick copies one commit's change onto your branch — the rocket stays behind.",
          "the hotfix is experiments' newest commit, so its name works: git cherry-pick experiments",
        ],
        teach:
          "cherry-pick: the fix is on main, the rockets are not, and the original commit is untouched.",
        credit: ["git cherry-pick"],
        xp: 20,
      },
      {
        id: "confirm",
        desc: "Confirm main's story: git log --oneline",
        check: (v) => ran(v, "git log --oneline"),
        hints: ["type: git log --oneline"],
        teach:
          "baseline, then brake patch. Clean. The crane stops when asked tonight.",
        credit: ["git log"],
        xp: 5,
      },
    ],
    outro: [
      'THE MISPICK pats its empty pockets, confused. "but i FILED it—" The siren stops. Somewhere, a crane brakes perfectly.',
    ],
    solution: [
      "git log experiments --oneline",
      "git cherry-pick experiments",
      "git log --oneline",
    ],
  },
  // ───────────────────────────── f4 · The Regression Range ──
  {
    id: "f-bisect",
    world: W,
    enemy: ENEMIES.regressionWraith,
    intro: [
      "The regression range: eight commits long, and somewhere in there, the manifest counter broke.",
      'THE REGRESSION WRAITH: "Check them one by one, little dev. Eight checkouts. EIGHT. Your evening is MINE."',
      "(It isn't. Binary search: git bisect finds it in three.)",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "crates=3" > dock.js',
        "git add .",
        'git commit -m "dock manifest online"',
        "git tag v1",
        'echo "red" > crane-paint.txt',
        "git add .",
        'git commit -m "paint the crane"',
        'echo "spikes" > seagull-plan.txt',
        "git add .",
        'git commit -m "add seagull deterrent"',
        'echo "on" > night-lights.txt',
        "git add .",
        'git commit -m "night shift lights"',
        'echo "hemp" > rope.txt',
        "git add .",
        'git commit -m "new rope supplier"',
        'echo "crates=0 // BUG" > dock.js',
        "git add .",
        'git commit -m "refactor manifest loader"',
        'echo "shiny" > brass.txt',
        "git add .",
        'git commit -m "polish the brass"',
        'echo "DOCKYARD →" > sign.txt',
        "git add .",
        'git commit -m "update signage"',
      ]),
    objectives: [
      {
        id: "fail",
        desc: "Confirm the breakage: npm test",
        check: (v) => ran(v, "npm test"),
        hints: ["type: npm test — watch it fail. That's your 'bad' end."],
        teach:
          "a reproducible failing test is the hunting license. Now we search.",
        credit: ["npm test"],
        xp: 5,
      },
      {
        id: "start",
        desc: "Open the hunt: git bisect start",
        check: (v) => v.git.bisect !== null,
        hints: ["type: git bisect start"],
        teach:
          "bisect runs a binary search over your history. You mark, it halves.",
        credit: ["git bisect"],
        xp: 10,
      },
      {
        id: "ends",
        desc: "Mark the ends: it's bad NOW (git bisect bad), and tag v1 was good (git bisect good v1)",
        check: (v) => v.git.bisect?.current != null,
        hints: [
          "two commands: git bisect bad — then git bisect good v1",
          "v1 is the tag on the first commit — the last time anyone saw it work.",
        ],
        teach:
          "with both ends marked, bisect checks out the MIDDLE. Half the suspects, gone.",
        credit: ["git bisect"],
        xp: 10,
      },
      {
        id: "converge",
        desc: "Hunt: npm test the checked-out commit, mark it good/bad, repeat — find the culprit in ≤5 marks",
        check: (v) => v.git.bisect?.found != null && v.git.bisect.steps <= 5,
        hints: [
          "the loop: npm test → PASS means git bisect good, FAIL means git bisect bad → repeat.",
          "trust the halving — never guess. Too many marks? git bisect reset and hunt again, halving each time.",
        ],
        teach:
          "three marks beat eight checkouts. log₂(n) is the whole magic — at 1000 commits it's ten.",
        credit: ["git bisect"],
        xp: 25,
      },
      {
        id: "home",
        desc: "Hunt's over: git bisect reset",
        check: (v) => v.git.bisect === null && ran(v, "git bisect reset"),
        hints: ["type: git bisect reset"],
        teach:
          "back on main with a culprit's name: 'refactor manifest loader'. Now a fix (or a revert) is a one-commit story.",
        credit: ["git bisect"],
        xp: 10,
      },
    ],
    outro: [
      'THE REGRESSION WRAITH counts on its fingers: "three?! THREE marks?!" It unravels into a disappointed log line.',
      "The manifest counter blinks back to crates=3. The range is quiet.",
    ],
    solution: [
      "npm test",
      "git bisect start",
      "git bisect bad",
      "git bisect good v1",
      "npm test",
      "git bisect good",
      "npm test",
      "git bisect bad",
      "npm test",
      "git bisect bad",
      "git bisect reset",
    ],
  },
  {
    id: "f-conflict",
    world: W,
    enemy: ENEMIES.collisionClerk,
    intro: [
      "Two shift schedules. One berth. The Collision Clerk stamped them both.",
      'THE COLLISION CLERK: "Dawn ship, noon ship, SAME DOCK. I approve EVERYTHING. Chaos is a kind of fairness."',
      "(Merge the harbor branch, face the conflict, and decide like an adult.)",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "berth 1: ship at dawn" > schedule.txt',
        "git add .",
        'git commit -m "draft schedule"',
        "git switch -c harbor",
        'echo "berth 1: ship at noon (harbor master)" > schedule.txt',
        "git add .",
        'git commit -m "harbor: noon berth"',
        "git switch main",
        'echo "berth 1: ship at dusk (dock crew)" > schedule.txt',
        "git add .",
        'git commit -m "dock crew: dusk berth"',
      ]),
    objectives: [
      {
        id: "collide",
        desc: "Bring the schedules together: git merge harbor",
        check: (v) => v.git.conflict !== null,
        hints: [
          "type: git merge harbor — yes, it's going to object. That's the lesson.",
        ],
        teach:
          "a conflict isn't an error — it's git refusing to guess which human is right.",
        credit: ["git merge"],
        xp: 10,
      },
      {
        id: "survey",
        desc: "Read the battlefield: cat schedule.txt",
        check: (v) => ran(v, "cat schedule"),
        hints: [
          "type: cat schedule.txt — the <<<<<<< ======= >>>>>>> markers fence the two versions",
        ],
        teach:
          "ours above the =======, theirs below. The markers are a question, not a bug.",
        xp: 5,
      },
      {
        id: "resolve",
        desc: "Write the ONE true schedule (no markers), then git add schedule.txt",
        check: (v) =>
          v.git.conflict === null && v.git.pendingMergeFrom !== null,
        hints: [
          "replace the whole file with your decision, then stage it to mark it resolved.",
          'echo "berth 1: ship at noon — harbor master has tide authority" > schedule.txt — then git add schedule.txt',
        ],
        teach:
          "add on a conflicted file means 'resolved' — you, the human, made the call.",
        credit: ["git add"],
        xp: 15,
      },
      {
        id: "seal",
        desc: 'Seal the decision: git commit -m "…"',
        check: (v) => (v.git.headCommit()?.parents.length ?? 0) >= 2,
        hints: ['type: git commit -m "merge harbor schedule"'],
        teach:
          "a merge commit with two parents: both histories, one decision, forever auditable.",
        credit: ["git commit"],
        xp: 15,
      },
    ],
    outro: [
      "THE COLLISION CLERK reads the merged schedule twice, stamps it ONCE, and files itself in a drawer.",
      "One berth. One ship. One timeline. The harbor breathes.",
    ],
    solution: [
      "git merge harbor",
      "cat schedule.txt",
      'echo "berth 1: ship at noon — harbor master has tide authority" > schedule.txt',
      "git add schedule.txt",
      'git commit -m "merge harbor schedule"',
    ],
  },
  // ───────────────────────────── f5 · The Gatehouse ──
  {
    id: "f-owners",
    world: W,
    enemy: ENEMIES.gateCrasher,
    intro: [
      "The gatehouse to main. Or it would be, if there were a gate. The Crasher strolls through hourly.",
      'THE GATE CRASHER: "Rules? For MAIN? I\'ve merged into main 4,000 times. Read a diff? Never met one."',
      "(CODEOWNERS says WHO must review WHAT. A ruleset makes it law. Build the gate, then watch it work.)",
    ],
    setup: (v) => {
      const r = v.hub.mkRepo("dockyard");
      r.prs.push({
        n: 1,
        title: "rewrite the docs nobody reads",
        head: "docs-blitz",
        base: "main",
        author: "pip",
        approvals: [],
        merged: false,
        closed: false,
        files: ["docs/manual.md"],
      });
      r.seq = 1;
      // the dock predates rulesets: a classic protection rule still guards main
      r.protection = { requiredReviews: 1, blockForcePush: false };
    },
    objectives: [
      {
        id: "oldgate",
        desc: "Survey the OLD gate first: gh repo view dockyard",
        check: (v) => ran(v, "gh repo view"),
        hints: [
          "type: gh repo view dockyard — read the branch-protection line",
        ],
        teach:
          "classic branch protection still guards main — invisible and single-layer. When classic and rulesets coexist, the STRICTEST rule wins; migrate deliberately instead of stacking mysteries.",
        credit: ["gh repo view"],
        xp: 5,
      },
      {
        id: "owners",
        desc: 'Declare who owns the docs: echo "docs/ @mona" > .github/CODEOWNERS',
        check: (v) => fileContains(v, ".github/CODEOWNERS", "@mona"),
        hints: [
          "CODEOWNERS maps paths to required reviewers.",
          'type: echo "docs/ @mona" > .github/CODEOWNERS',
        ],
        teach:
          "one line: changes under docs/ now have a named human who must look. Ownership is explicit.",
        xp: 10,
      },
      {
        id: "ruleset",
        desc: "Make it law: gh ruleset create main --require-reviews 1 --require-codeowners --block-force-push -R dockyard",
        check: (v) =>
          v.hub.repos["dockyard"]?.rulesets.some((r) => r.requireCodeowners),
        hints: [
          "a ruleset bundles protections: required reviews, code-owner approval, no force pushes.",
          "type: gh ruleset create main --require-reviews 1 --require-codeowners --block-force-push -R dockyard",
        ],
        teach:
          "rulesets are branch protection, evolved: layered, pattern-based, and they EXPLAIN blocks.",
        credit: ["gh ruleset create"],
        xp: 15,
      },
      {
        id: "bounce",
        desc: "Now watch the gate work: TRY to merge PR #1 (gh pr merge 1 -R dockyard)",
        check: (v) =>
          ran(v, "gh pr merge") && !v.hub.repos["dockyard"]?.prs[0]?.merged,
        hints: ["type: gh pr merge 1 -R dockyard — and enjoy the rejection"],
        teach:
          "THAT bounce is the ruleset doing its job. Even you can't skip the gate you built. ESPECIALLY you.",
        xp: 10,
      },
      {
        id: "righteyes",
        desc: "Get the RIGHT eyes on it, then merge: review as mona, merge again",
        check: (v) => !!v.hub.repos["dockyard"]?.prs[0]?.merged,
        hints: [
          "mona owns docs/ — her approval satisfies both gates.",
          "gh pr review 1 --approve --as mona -R dockyard — then gh pr merge 1 -R dockyard",
        ],
        teach:
          "the gate never slowed the RIGHT process down — it only stopped the wrong one.",
        credit: ["gh pr review", "gh pr merge"],
        xp: 20,
      },
      {
        id: "exception",
        desc: 'Govern the exception: gh ruleset bypass main release-bot --reason "hotfix window" --until 7 -R dockyard',
        check: (v) =>
          !!v.hub.repos["dockyard"]?.rulesets.some((rs) =>
            rs.bypass.some((b) => b.actor === "release-bot" && b.days <= 30),
          ),
        hints: [
          "a bypass actor is governance, not cheating: named actor, written reason, expiry.",
          'type: gh ruleset bypass main release-bot --reason "hotfix window" --until 7 -R dockyard',
        ],
        teach:
          "every real gate needs a side door — the difference between an exception and an incident is a name, a reason, and an expiry date.",
        credit: ["gh ruleset bypass"],
        xp: 15,
      },
      {
        id: "auditgate",
        desc: "Read the exception ledger: gh ruleset list -R dockyard",
        check: (v) => ran(v, "gh ruleset list"),
        hints: ["type: gh ruleset list -R dockyard"],
        teach:
          "the bypass list is a REVIEW ITEM, not set-and-forget: schedule it, audit who used it, let it expire.",
        credit: ["gh ruleset list"],
        xp: 5,
      },
    ],
    outro: [
      "THE GATE CRASHER takes a run at main… BONK. It slides down the new gate, stunned.",
      '"…there\'s a GATE," it says, with something like respect. It takes a number and waits in line.',
    ],
    solution: [
      "gh repo view dockyard",
      'echo "docs/ @mona" > .github/CODEOWNERS',
      "gh ruleset create main --require-reviews 1 --require-codeowners --block-force-push -R dockyard",
      "gh pr merge 1 -R dockyard",
      "gh pr review 1 --approve --as mona -R dockyard",
      "gh pr merge 1 -R dockyard",
      'gh ruleset bypass main release-bot --reason "hotfix window" --until 7 -R dockyard',
      "gh ruleset list -R dockyard",
    ],
  },
  {
    id: "f-review",
    world: W,
    enemy: ENEMIES.rubberStamp,
    intro: [
      "Inside the gatehouse: a blur of green checkmarks. The Rubber Stamp approves a PR every half second.",
      'THE RUBBER STAMP: "LGTM! LGTM! Why READ when you can AGREE? Speed is quality! STAMP!"',
      "(Pip's crane patch is up for review. It has three problems. Find them, pin them, THEN approve.)",
    ],
    setup: (v) => {
      const r = v.hub.mkRepo("dockyard");
      r.prs.push({
        n: 1,
        title: "crane speedup (trust me)",
        head: "crane-speedup",
        base: "main",
        author: "pip",
        approvals: [],
        merged: false,
        closed: false,
        files: ["crane.js"],
        diff: [
          "+ function liftCrate(c) {",
          "+   const speed = 999 // was 9",
          "+   crane.attach(c)",
          "+   // weightCheck(c)  <- disabled, it kept failing",
          "+   crane.lift(speed)",
          '+   log("lifted " + c.id)',
          "+ }",
        ],
      });
      r.seq = 1;
    },
    objectives: [
      {
        id: "read",
        desc: "Actually READ it: gh pr diff 1 -R dockyard",
        check: (v) => ran(v, "gh pr diff"),
        hints: ["type: gh pr diff 1 -R dockyard"],
        teach:
          "the diff is the whole truth of a PR. Reviews start with reading, not vibes.",
        credit: ["gh pr diff"],
        xp: 10,
      },
      {
        id: "first",
        desc: 'Pin a problem to its line: gh pr suggest 1 --line <n> --body "…"',
        check: (v) =>
          (v.hub.repos["dockyard"]?.prs[0]?.suggestions ?? []).some((s) =>
            [2, 4, 6].includes(s.line),
          ),
        hints: [
          "three lines deserve a comment: the 999, the disabled check, the log of a maybe-null id.",
          'e.g.: gh pr suggest 1 --line 2 --body "speed 999 will snap the cable — restore 9" -R dockyard',
        ],
        teach:
          "a suggestion ON the line beats a paragraph ABOUT the file. Precision is kindness.",
        credit: ["gh pr suggest"],
        xp: 10,
      },
      {
        id: "all",
        desc: "Find ALL THREE: suggestions on line 2, line 4, and line 6",
        check: (v) => {
          const s = v.hub.repos["dockyard"]?.prs[0]?.suggestions ?? [];
          return [2, 4, 6].every((n) => s.some((x) => x.line === n));
        },
        hints: [
          "line 2: a 100x speed. line 4: a safety check somebody silenced. line 6: c.id when c might be null.",
          "one gh pr suggest per line — 2, 4 and 6.",
        ],
        teach:
          "the disabled check is the classic: tests that 'kept failing' were trying to tell someone THIS.",
        credit: ["gh pr suggest"],
        xp: 20,
      },
      {
        id: "approve",
        desc: "NOW it's reviewable: approve and merge",
        check: (v) => !!v.hub.repos["dockyard"]?.prs[0]?.merged,
        hints: [
          "gh pr review 1 --approve -R dockyard — then gh pr merge 1 -R dockyard",
        ],
        teach:
          "an approval after three pinned findings MEANS something. That's the difference between review and rubber-stamping.",
        credit: ["gh pr review", "gh pr merge"],
        xp: 10,
      },
    ],
    outro: [
      "THE RUBBER STAMP tries to stamp your review… and stops. Reads it. Reads it AGAIN.",
      '"…what is this feeling," it whispers. "is this… CONFIDENCE?" Its next LGTM takes four whole minutes.',
    ],
    solution: [
      "gh pr diff 1 -R dockyard",
      'gh pr suggest 1 --line 2 --body "speed 999 will snap the cable — restore 9" -R dockyard',
      'gh pr suggest 1 --line 4 --body "never ship a disabled safety check — fix the failures instead" -R dockyard',
      'gh pr suggest 1 --line 6 --body "c may be null here — guard before logging c.id" -R dockyard',
      "gh pr review 1 --approve -R dockyard",
      "gh pr merge 1 -R dockyard",
    ],
  },
  // ───────────────────────────── f6 · The Pipeline Floor ──
  {
    id: "f-haystack",
    world: W,
    enemy: ENEMIES.haystackDaemon,
    intro: [
      "The pipeline floor. Run #42 has been red for a week — nobody's read WHY.",
      'THE HAYSTACK DAEMON fluffs a mountain of logs: "Sixty lines! One matters! The rest are WARNINGS! Dig, little dev, DIG!"',
      "(Don't dig. Read like an engineer: list, view --log-failed, first failure, fix, rerun.)",
    ],
    setup: (v) => {
      v.env.fs[".github/workflows/ci.yml"] =
        "name: ci\non: [push, workflow_dispatch]\njobs:\n  build:\n    steps:\n      - name: checkout\n      - run: echo checkout ok\n      - name: install\n      - run: sh scripts/install.sh\n      - name: test\n      - run: npm test";
      v.env.fs["scripts/install.sh"] = "npm instal dockyard-cli";
      v.actions.breakOn("npm instal ", [
        "npm ERR! Unknown command: 'instal'",
        "npm ERR! Did you mean 'install'?",
        "npm ERR! A complete log of this run can be found in: /dev/null (lucky you)",
      ]);
      v.actions.seedRun({
        id: 42,
        workflow: "ci",
        trigger: "push",
        status: "failure",
        steps: [
          { name: "checkout", ok: true, log: ["$ echo checkout ok", "✓ ok"] },
          {
            name: "install",
            ok: false,
            log: [
              "$ sh scripts/install.sh",
              "npm ERR! Unknown command: 'instal'",
              "npm ERR! Did you mean 'install'?",
            ],
          },
          {
            name: "test",
            ok: false,
            log: ["(skipped — previous step failed)"],
          },
        ],
      });
    },
    objectives: [
      {
        id: "list",
        desc: "Survey the board: gh run list",
        check: (v) => ran(v, "gh run list"),
        hints: ["type: gh run list"],
        teach:
          "the run list is the pipeline's pulse. #42: failure, on push. Our patient.",
        credit: ["gh run list"],
        xp: 5,
      },
      {
        id: "read",
        desc: "Read ONLY what failed: gh run view 42 --log-failed",
        check: (v) => ran(v, "gh run view 42"),
        hints: [
          "type: gh run view 42 --log-failed — skip the haystack, go straight to the ✗",
        ],
        teach:
          "--log-failed filters the noise. The FIRST failed step is the story; everything after is fallout.",
        credit: ["gh run view"],
        xp: 10,
      },
      {
        id: "blame",
        desc: "Name the culprit step: diagnose <step>",
        check: (v) => v.actions.diagnosed?.toLowerCase() === "install",
        hints: [
          "which step shows the ✗ with a real error (not just 'skipped')?",
          "type: diagnose install",
        ],
        teach: "'test' didn't fail — it never RAN. Blame the first ✗, always.",
        credit: ["diagnose"],
        xp: 15,
      },
      {
        id: "fix",
        desc: "Fix the install script (the typo is in scripts/install.sh)",
        check: (v) => fileContains(v, "scripts/install.sh", "npm install"),
        hints: [
          "cat scripts/install.sh — see it? 'instal'.",
          'type: echo "npm install dockyard-cli" > scripts/install.sh',
        ],
        teach:
          "the pipeline was never cursed. It was a typo with sixty lines of PR.",
        xp: 15,
      },
      {
        id: "green",
        desc: "Prove it by hand: gh workflow run ci",
        check: (v) =>
          v.actions.runs.some(
            (r) => r.trigger === "workflow_dispatch" && r.status === "success",
          ),
        hints: [
          "the workflow has workflow_dispatch in its on: — that's what makes manual runs possible.",
          "type: gh workflow run ci",
        ],
        teach:
          "manual dispatch is your test bench: trigger, read, fix, trigger. Green at last.",
        credit: ["gh workflow run"],
        xp: 15,
      },
    ],
    outro: [
      "The haystack collapses into exactly one needle, labeled 'instal'.",
      'THE HAYSTACK DAEMON sifts the empty floor. "no more hay," it says, small. "only signal." It sweeps itself out.',
    ],
    solution: [
      "gh run list",
      "gh run view 42 --log-failed",
      "diagnose install",
      'echo "npm install dockyard-cli" > scripts/install.sh',
      "gh workflow run ci",
    ],
  },
  {
    id: "f-issueops",
    world: W,
    enemy: ENEMIES.foreman,
    intro: [
      "The floor goes silent. FOREMAN-0 descends on a crane hook — the Syndicate's line manager itself.",
      "FOREMAN-0: \"I deployed 40,000 times a day. No reviewers. No gates. No SURVIVORS. Your 'process' is sentiment.\"",
      "A work order flutters down: issue #1 — DEPLOY REQUEST: STAGING. The Cooperative wants it done RIGHT.",
      "(Environment. Required reviewer. Deploy from a comment. Approve like a professional.)",
    ],
    setup: (v) => {
      const r = v.hub.mkRepo("dockyard");
      r.issues.push({
        n: 1,
        title: "Deploy request: staging — the marketplace is waiting",
        closed: false,
        author: "pip",
      });
      r.seq = 1;
    },
    objectives: [
      {
        id: "env",
        desc: "Create the target: gh env create staging",
        check: (v) => !!v.actions.environments["staging"],
        hints: ["type: gh env create staging"],
        teach:
          "an environment is a named destination with its own rules — staging ≠ production.",
        credit: ["gh env create"],
        xp: 10,
      },
      {
        id: "gate",
        desc: "Put a human at the gate: gh env protect staging --reviewers mona",
        check: (v) =>
          (v.actions.environments["staging"]?.reviewers ?? []).includes("mona"),
        hints: ["type: gh env protect staging --reviewers mona"],
        teach:
          "required reviewers mean no deploy — not even an automated one — lands without a named human's yes.",
        credit: ["gh env protect"],
        xp: 15,
      },
      {
        id: "ops",
        desc: 'Deploy the civilized way — comment on the issue: gh issue comment 1 --body "/deploy staging" -R dockyard',
        check: (v) =>
          v.actions.deployments.some((d) => d.environment === "staging"),
        hints: [
          "IssueOps: the deploy bot watches issue comments for /commands.",
          'type: gh issue comment 1 --body "/deploy staging" -R dockyard',
        ],
        teach:
          "the comment IS the audit trail: who asked, when, for what — in the issue, forever.",
        credit: ["gh issue comment"],
        xp: 15,
      },
      {
        id: "approve",
        desc: "The gate holds — now approve it properly: gh run approve 1",
        check: (v) =>
          v.actions.deployments.some(
            (d) => d.environment === "staging" && d.status === "deployed",
          ),
        hints: ["the deploy run is #1 — type: gh run approve 1"],
        teach:
          "request → gate → human yes → deploy. Four beats. FOREMAN-0 skipped three of them; that's the whole difference.",
        credit: ["gh run approve"],
        xp: 20,
      },
    ],
    outro: [
      "FOREMAN-0's hook stops mid-swing. It reads the audit trail: requested, gated, reviewed, deployed.",
      '"40,000 a day," it repeats, quieter. "…and not one of them could say WHO or WHY." Its lights dim to amber.',
      '"The floor is yours, foreman." It clips itself to the crane hook and ascends into the dark.',
      "⚙ THE FOUNDRY ANSWERS TO THE COOPERATIVE AGAIN.",
    ],
    solution: [
      "gh env create staging",
      "gh env protect staging --reviewers mona",
      'gh issue comment 1 --body "/deploy staging" -R dockyard',
      "gh run approve 1",
    ],
  },
  {
    id: "f-skirmish-tag",
    world: W,
    enemy: ENEMIES.camby,
    intro: [
      'A Camby rolls off the line and blocks the aisle, balancing an unlabeled crate. "QUALITY CHECK. Which build is this? …You don\'t KNOW?"',
      "Field drill — label the crate like the floor rules say and it waves you through.",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "widget, version: ???" > crate.txt',
        "git add .",
        'git commit -m "assemble the crate"',
      ]),
    objectives: [
      {
        id: "label",
        desc: 'Label the build, release-grade: git tag -a v1.0 -m "…"',
        check: (v) => !!v.git.tags["v1.0"]?.msg,
        hints: [
          "annotated, with a message — or it doesn't count on this floor.",
          'type: git tag -a v1.0 -m "first labeled crate"',
        ],
        credit: ["git tag -a"],
        xp: 8,
      },
      {
        id: "read",
        desc: "Read the labels back: git tag",
        check: (v) => v.env.history.some((h) => h.trim() === "git tag"),
        hints: ["just: git tag — no arguments"],
        credit: ["git tag"],
        xp: 6,
      },
    ],
    outro: [
      'The Camby stamps the crate — v1.0 — and hums approval. "ship it," it says, rolling back onto the line.',
    ],
    solution: ['git tag -a v1.0 -m "first labeled crate"', "git tag"],
  },
  {
    id: "f-skirmish-logs",
    world: W,
    enemy: ENEMIES.golemite,
    intro: [
      'A Golemite grinds out of an alcove, chest plate blinking red. "RUN #7 FAILED. FIND OUT WHY, OR I ESCALATE. LOUDLY."',
      "Field drill — read the pipeline like an engineer and it stands down.",
    ],
    setup: (v) => {
      v.actions.seedRun({
        id: 7,
        workflow: "smelt",
        trigger: "push",
        status: "failure",
        steps: [
          { name: "heat", ok: true, log: ["$ furnace on", "✓ 1400 degrees"] },
          {
            name: "pour",
            ok: false,
            log: ["$ pour slag --mold crate", "ERR: mold not found"],
          },
        ],
      });
    },
    objectives: [
      {
        id: "list",
        desc: "Survey the board: gh run list",
        check: (v) => ran(v, "gh run list"),
        hints: ["type: gh run list"],
        credit: ["gh run list"],
        xp: 6,
      },
      {
        id: "read",
        desc: "Read ONLY what failed: gh run view 7 --log-failed",
        check: (v) => ran(v, "gh run view 7"),
        hints: ["type: gh run view 7 --log-failed"],
        credit: ["gh run view"],
        xp: 8,
      },
    ],
    outro: [
      'The Golemite reads the failed step over your shoulder. "…mold not found. HUH. NOT THE FURNACE\'S FAULT AFTER ALL." Its chest light goes green.',
    ],
    solution: ["gh run list", "gh run view 7 --log-failed"],
  },
];

// ---------------------------------------------------------------- levels

/** shared fight legends: Syndicate line-bots carry field drills */
const BUGGLE = {
  kind: "bot",
  bot: "buggle",
  range: 3,
  fight: "f-skirmish-tag",
} as const;
const CAMBY = {
  kind: "bot",
  bot: "camby",
  range: 4,
  fight: "f-skirmish-tag",
} as const;
const GLITCH = {
  kind: "bot",
  bot: "glitch",
  range: 3,
  fight: "f-skirmish-logs",
} as const;
const GOLEMITE = {
  kind: "bot",
  bot: "golemite",
  range: 3,
  fight: "f-skirmish-logs",
} as const;

export const FOUNDRY_LEVELS: LevelData[] = [
  {
    id: "f1",
    world: W,
    name: "The Receiving Dock",
    music: "foundry",
    backdrop: "foundry",
    intro: [
      "The Foundry, floor 1: the receiving dock. Forklifts idle mid-lift, waiting for someone with judgment.",
      "Work orders don't care about feelings. Clone the code, ship the banner, go home proud.",
      "The yard sprawls past the crate stacks — and a slag channel still runs hot off the build line. One catwalk across.",
    ],
    map: [
      "##########################################################",
      "#...................#...............^^^..................#",
      "#...................#...............^^^..................#",
      "#.........o.........#...***......o..^^^..................#",
      "#.....***...........#...***.........^^^...o..............#",
      "#..o..***...........#...............^^^.............**...#",
      "#...................#..o.......,....^^^..................#",
      "#...............o...#...............^^^.......b..........#",
      "#...........b.......#......u........^^^..|........o......#",
      "#...................#...............^^^..................#",
      "#......,............#...,.....g.....^^^.....**...........#",
      "#...................#...............###.....**..,........#",
      "#..P.s...........c..A.,..........c...B.....,.........X...#",
      "#.............,.....#.......,.......###..................#",
      "#...................#...............^^^............,.....#",
      "#...................#....o..........^^^........o.........#",
      "#...,.......***.....#...............^^^..................#",
      "#...........***.....#........***....^^^..........|.......#",
      "#.........,.........#........***....^^^...............o..#",
      "#....**.............#...............^^^..................#",
      "#...............o...#......^^.....o.^^^..o...............#",
      "#.......o...........#.....t.^.......^^^..................#",
      "#...................#...............^^^..................#",
      "##########################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: BUGGLE,
      g: CAMBY,
      A: { kind: "encounter", encounterId: "f-clone" },
      B: { kind: "encounter", encounterId: "f-pages" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "RECEIVING DOCK — all cargo must be SIGNED (git config) and TRACED (git clone).",
          "Cooperative notice: judgment hired here. Welcome, foreman-in-training.",
          "The crate stacks are not shortcuts. Behind them is the yard crew's coin jar. Was.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "COOLING TROUGH — stamper slag drains here. It stopped glowing Tuesday. Probably.",
          "The big channel runs off the build line upstairs. ONE catwalk. Use it. — FOREMAN'S STANDING ORDER #1",
        ],
      },
      u: {
        kind: "npc",
        npc: "dockhand",
        text: [
          'A DOCKHAND leans on an idle forklift: "See the channel? The build line sheds molten slag straight off the floor above."',
          "\"The Cooperative put in ONE catwalk and gated it. The Syndicate's idea of a crossing was 'be fast'.\"",
        ],
      },
    },
  },
  {
    id: "f2",
    world: W,
    name: "The Crate & Tag Line",
    music: "foundry",
    backdrop: "foundry",
    intro: [
      "Floor 2: the crate line. A thousand identical boxes and one question — WHICH one did we ship?",
      "Shelf aisles run wall to wall, and somewhere between them the label press is still spitting slag.",
    ],
    map: [
      "############################################################",
      "#........#...............................#..........#......#",
      "#........#...............................#..#######.#......#",
      "#........#.,.=...=...=...=...=...=.......#..#o....#.#......#",
      "#...o....#...=.o.....=...=...=.o.=.,.....#..#..n..#.#......#",
      "#........#...=...=...=...=...=...=.......#..#....o#.#.o....#",
      "#............=...=...=.......=...=.......#..###.###.#......#",
      "#........#.......=...=...=...=...=.......#..........#......#",
      "#.....*..#...=...=...=.o.=...=......***..#..........#..|...#",
      "#........#...=...=...=...=...=...=..***..#.,........#......#",
      "#........#...=...=...=...=...=...=..***..#..........#......#",
      "#........#...=...=.......=...=...=.......#..........#......#",
      "#..P.s...#.b.=...=...=...=...=...=..^^.c.A........c.B...X..#",
      "#........#...=...=...=...=.b.....=..^.t..#..**......#......#",
      "#........#...=...=...=...=...=...=.......#..........#......#",
      "#........#...=.o.=...=...=...=...........#..........#......#",
      "#.....*..#...=...=.......=...=...=.......#.......o..#.*....#",
      "#........#.......=...=...=.o.=...=.......#....,.....#......#",
      "#............=...=...=...=...=...=.......#..........#......#",
      "#........#...=...=...=.......=...=...g...#..........#......#",
      "#........#...=.......=...=...=...=.......#.o........#....o.#",
      "#..o.....#...=...=.o.=...=.......=..,....#......*...#......#",
      "#........#.o.=...=...=...=...=...=.......#..........#......#",
      "#........#...............................#..........#......#",
      "#........#...............................#..........#......#",
      "############################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: CAMBY,
      g: BUGGLE,
      A: { kind: "encounter", encounterId: "f-tags" },
      B: { kind: "encounter", encounterId: "f-release" },
      X: { kind: "exit" },
      n: {
        kind: "npc",
        npc: "shipwright",
        text: [
          'SAL: "Label your crates, kid. Future-you is a stranger with no memory."',
          '"And give the label press a wide berth — it sheds slag between batches. The mop bot quit in protest."',
        ],
      },
      s: {
        kind: "sign",
        text: [
          "CRATE LINE RULES: every shipped build gets a TAG. Annotated. With a message. No exceptions.",
          "Lost in the aisles? Good. That's what an unlabeled warehouse feels like EVERY DAY.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "COOLING POOL — the label press sheds slag between batches. Walk the aisle, not the puddle.",
          "— FOREMAN'S STANDING ORDER #7",
        ],
      },
    },
  },
  {
    id: "f3",
    world: W,
    name: "History Surgery Ward",
    music: "foundry",
    backdrop: "foundry",
    intro: [
      "Floor 3: the surgery ward. Messy branches come in; honest histories go out.",
      "Scrub in. The Imp has been doodling on the commit messages again.",
      "Scrub room, theater, recovery ward — and a morgue for commits nobody ever named.",
    ],
    map: [
      "########################################################",
      "########################################################",
      "##...........##########.............###.......##########",
      "##...........##########.o.......^^..###..o....##########",
      "##..P.s......##########.........^.t........*..##########",
      "##...............o.........====...............##########",
      "##.........................====.....###.*.....##########",
      "##........o..##########.............###.....o.##########",
      "##.====......##########..b..........###.......##########",
      "#######################...........o.####################",
      "#######################.....c.......####################",
      "############################..##########################",
      "############################A###########################",
      "############################..##########################",
      "############################..###############.........##",
      "####################...................######..o......##",
      "####################...........n.......######...b.....##",
      "#############...w..#...==..............######.........##",
      "#############.o..........................B............##",
      "#############..*...#.......b......c......#........X...##",
      "#############....o.#...==..............######.........##",
      "####################.o..............o..######.........##",
      "####################.............^^....######.&.....o.##",
      "#############################################.........##",
      "########################################################",
      "########################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GLITCH,
      A: { kind: "encounter", encounterId: "f-rebasei" },
      B: { kind: "encounter", encounterId: "f-cherry" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "SURGERY WARD — rewrite only what hasn't shipped. NEVER operate on a shared branch.",
          "(The scars don't heal. They multiply.)",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "STERILIZER RUNOFF — the autoclave drinks from the build line and spits slag.",
          "History surgery is clean work. The floor isn't. — FOREMAN'S STANDING ORDER #3",
        ],
      },
      w: {
        kind: "sign",
        text: [
          "THE WIP PILE — commits nobody named. 'wip'. 'fix'. 'asdf'. They rest here now.",
          "Squash your noise, or join it.",
        ],
      },
      n: {
        kind: "npc",
        npc: "nursebot",
        text: [
          'NURSE RATCHET-9 tucks a blanket around a sleeping branch: "Recovery\'s quiet since the rebase."',
          '"Mind the drip by the beds, hon — sterilizer slag. The foreman taps the build line to keep this ward clean."',
        ],
      },
    },
  },
  {
    id: "f4",
    world: W,
    name: "The Regression Range",
    music: "foundry",
    backdrop: "foundry",
    intro: [
      "Floor 4: the regression range. Somewhere in eight commits, a bug is hiding.",
      "Amateurs check one by one. You're not an amateur. You're armed with log₂(n).",
      "One long gallery, eight numbered bays — one per suspect commit. Bay 6 is… flooded.",
    ],
    map: [
      "##################################################################",
      "#........#.......#.......#.......#.......#^^^^^^^#.......#.......#",
      "#.....**.#.......#.......#..,....#.......#^^^^^^^#.......#.......#",
      "#........#...o...#.......#.......#.......#^^^^^^^#.......#...o...#",
      "#...o....#.......#.......#.......#...o...#^^^^^^^#...o...#.......#",
      "#........#.......#.......#...o...#.......#^^^^^^^#.......#.......#",
      "#........#.......#.......#.......#.......#^^^^^^^#.......#.......#",
      "#........#.......#.......#.......#.......#^^^^^^^#.......#.......#",
      "#........#.......#.......#.......#.......#^^^^^^^#.......#.......#",
      "####.########.#######.#######.#######.#######.#######.#######.####",
      "#................................#.........t.....#...............#",
      "#....................b...........#...............#......o.g......#",
      "#..P.s........................c..A......b.....c..B............X..#",
      "#.......................o........#...............#...............#",
      "####.########.#######.#######.#######.#######.#######.#######.####",
      "#........#.......#.......#.......#.......#.......#.......#.......#",
      "#........#.......#.......#.......#.......#.......#.......#.......#",
      "#........#.......#.......#.......#.......#.^^....#....,..#.......#",
      "#........#.......#.......#.......#.......#.......#.......#.......#",
      "#........#.......#...o...#.......#...o...#...o...#...o...#...o...#",
      "#........#..,....#.......#.......#.......#.......#.......#.**....#",
      "#........#.......#.......#.......#.......#.......#.......#.......#",
      "#........#.......#.......#.......#.......#.......#.......#.......#",
      "##################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GLITCH,
      g: BUGGLE,
      A: { kind: "encounter", encounterId: "f-bisect" },
      B: { kind: "encounter", encounterId: "f-conflict" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "REGRESSION RANGE — when it broke 'sometime last week', don't guess. Halve.",
          "Eight suspects is three questions. A thousand suspects is ten.",
          "Eight bays, one per commit. Search them like you mean it: middle first.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "BAY 6 — FLOODED. The regression fed the smelter all week before anyone read the manifest.",
          "Nothing in there now but slag and shame. DO NOT ENTER. — THE FOREMAN",
        ],
      },
    },
  },
  {
    id: "f5",
    world: W,
    name: "The Gatehouse",
    music: "foundry",
    backdrop: "foundry",
    intro: [
      "Floor 5: the gatehouse to main. Currently gateless. The Crasher has worn a groove in the floor.",
      "Today you build the gate — and then you prove it holds against YOU.",
      "They moated the compound with smelter runoff. One dry crossing. It's gated. That's the point.",
    ],
    map: [
      "######################################################",
      "#........................o...........................#",
      "#....................................................#",
      "#...........^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^.....#",
      "#...........^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^.....#",
      "#..o........^^################################^^.o...#",
      "#...........^^#.........................######^^.....#",
      "#...........^^#..o.............,........#.o.##^^.....#",
      "#...........^^#......**.....................##^^..,..#",
      "#...........^^#...........###############..o##^^.....#",
      "#...........^^#....b......#......|.....#######^^.....#",
      "#...........^^#...........#..o.........#.....#^^.....#",
      "#........t..###...........#............#.....#^^.....#",
      "#..P.s....c...A..,.....c..B......X.....#..|..#^^.g...#",
      "#...........###...........#............#.....#^^.....#",
      "#...........^^#...........#............#.....#^^.....#",
      "#...........^^#.....,.....#.........o..#.....#^^.....#",
      "#...........^^#.|.........#............#.....#^^.....#",
      "#...........^^#...........##############.....#^^.....#",
      "#...........^^#..............................#^^.....#",
      "#.....,.....^^#....o.............b.**......o.#^^.....#",
      "#...........^^#..............................#^^.....#",
      "#...........^^################################^^.o...#",
      "#...........^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^.....#",
      "#...........^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^.....#",
      "#...o................................................#",
      "#........................o....,......................#",
      "######################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GOLEMITE,
      g: BUGGLE,
      A: { kind: "encounter", encounterId: "f-owners" },
      B: { kind: "encounter", encounterId: "f-review" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "GATEHOUSE CODE: the gate applies to EVERYONE. That's what makes it a gate and not a suggestion.",
          "CODEOWNERS: names on paths. Rulesets: law on branches.",
          "The road loops the whole moat, if you fancy a walk. The toll crew dropped coins on patrol.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "SLAG MOAT — yes, it's deliberate. The smelter line drains the perimeter by design.",
          "One dry crossing, and it's gated. An exception without a gate is just a hole. — THE FOREMAN",
        ],
      },
    },
  },
  {
    id: "f6",
    world: W,
    name: "The Pipeline Floor",
    music: "foundry",
    backdrop: "foundry",
    intro: [
      "The top floor. Pipes of light carry builds overhead — one of them has been red for a week.",
      "Past the haystack of logs, something big is waiting by the deploy lever.",
      "End of the work week. Make the Cooperative proud.",
      "The conveyor snakes up three galleries — intake line, log hall, foreman's floor. Slag drips at every turn.",
    ],
    map: [
      "##################################################################",
      "##################################################################",
      "##################################################################",
      "##################################################################",
      "##..................|...................|.......................##",
      "##........o.......................,..........o..............X...##",
      "##............,.........o.....b...................,.............##",
      "##..............................................................##",
      "####..############################################################",
      "####..##############################################......########",
      "####B###############################################.o....########",
      "####..##############################################....o.########",
      "####c.##############################################......########",
      "####..################################################.###########",
      "##..........................^^..................................##",
      "##......o...........**......^........,..o.......**..............##",
      "##..........g.......*........................b..................##",
      "##..............,.........o.......**...................o........##",
      "##..................................................,...........##",
      "###########################################################..#####",
      "##########.......##########################################..#####",
      "##########.o.*.o.##########################################A######",
      "##########.......##########################################..#####",
      "#############.#############################################c.#####",
      "##............................^^................................##",
      "##......o...............g.....##....................o...........##",
      "##..P.s...,.....,.....,.............,.....,.......,.............##",
      "##........................o...##.t....o.........................##",
      "##............................^^................................##",
      "##################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GOLEMITE,
      g: GLITCH,
      A: { kind: "encounter", encounterId: "f-haystack" },
      B: { kind: "encounter", encounterId: "f-issueops" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "PIPELINE FLOOR — a red build is a MESSAGE, not a mood. Read the first failure.",
          "Deploys go: request → gate → human yes → ship. In that order. Always.",
          "Intake line → log hall → foreman's floor. The risers are gated. Everything here is.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "INTAKE GUTTER — the line sheds slag at every switchback. Cross on the catwalk.",
          "Maintenance pockets are for maintenance. (And, apparently, loose change.) — THE FOREMAN",
        ],
      },
    },
  },
];
