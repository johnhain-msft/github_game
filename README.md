# Push to Start

An 8-bit side-scroller that teaches **git**, **GitHub administration**, and
**GitHub Copilot** — where the combat is a real terminal and the enemies are
rogue AIs trying to take over the software marketplace.

Built for a hackathon, with permission from GitHub and Microsoft. Private
while under judging.

## The pitch

You are a junior developer fresh out of college, trying to land a job and move
out of your parents' house. DevTown's marketplace is drowning in broken
automation from the **Nullware Syndicate** — rogue AIs of varying difficulty.
Walking into one opens the **terminal**: you defeat The Untracked with
`git init`, banish the MergeWraith by resolving a real merge conflict, and
shut down SLOPBOT 9000 with grounded, constrained prompting.

- **Three districts, any order** (people want to learn different things):
  - **Versionia** — the git cycle, branching, merging & conflicts, remotes
  - **Octo Tower** — repo visibility, roles & teams, branch protection & PR
    reviews, security posture
  - **Copilot Commons** — explain/suggest, prompt craft, context & custom
    instructions, slash commands + human review
  - **Actions Foundry** — locked door, _coming soon_ (CI/CD labs land here)
- **Trophies with replays**: every cleared level saves a graded trophy —
  stats, lessons practiced, and the full command transcript — reviewable on
  the bedroom shelf. Replaying a level never loses progress; grades only
  improve.
- **XP, level-ups, powers** (extra hearts, faster run, double jump, rubber
  duck) — and the **mastery ladder**: use a command 3× and you can craft it
  into a one-click **skill** at the Skill Bench; 3 skills unlock the **Skill
  Forge** (compose macros); 2 macros unlock **Agents** (a hired agent runs
  its macro at the start of every fight). Prove you know a district's
  commands by hand and its **GUI panel** unlocks — learn the CLI, earn the
  GUI.
- **Losing is a lesson**: knocked out = retry with fresh hearts, no XP lost.
  Hints are free and tiered. A teaching game never punishes learning.
- Player-named protagonist; avatar and all language are gender-neutral.

## Honest simulation

Terminal combat validates commands against real state machines — a simulated
git repository (commits, branches, three-way merges, conflicts, remotes), a
simulated GitHub (repos, roles, teams, protection, PRs, security toggles),
and a prompt-rubric engine. Output mirrors real git/gh; anywhere the sim
simplifies, it prints a dim `(sim)` note naming the real-world equivalent —
the game never silently teaches a wrong command.

## Play

```bash
npm install
npm run dev      # dev server
npm test         # engine + content + completability proofs (vitest)
npm run build    # offline single-file build → dist/index.html
```

`dist/index.html` is the whole game: one file, zero network, zero assets
(ASCII-authored sprites, procedural backdrops, WebAudio chiptune). Saves to
localStorage with flag-guarded migrations.

Controls: **A/D** move · **W/space** jump · **S** drop through platforms ·
**E** interact · **M** travel map · in combat, type real commands; `hint` is
always free.

## Architecture

- `src/engine/` — pure, DOM-free, seeded: platformer physics (fixed
  timestep, coyote time, jump buffering), tile maps, the shell + GitVM /
  HubVM / CopilotVM simulations, encounter runtime, progression.
- `src/game/` — content as data: worlds, levels (ASCII maps), encounters
  (objectives with state checks, tiered hints, teach lines, and a
  **solution script**), story, enemies, save persistence.
- `src/ui/` — canvas renderer, DOM terminal, modals, HUD, sprites,
  backdrops, chiptune audio.
- `test/` — the gates: every encounter must be solvable by its own solution
  script flawlessly; every level must be completable by a dumb
  run-right-and-jump policy (soft-lock proof); the content graph must
  validate (links, placements, geometry); physics and VM rules are pinned
  by unit tests.

Debug handles for automated playtesting: `window.__app` (enter any level,
inspect/validate content, read the save) and `window.__game` (the live sim).

## Content pipeline

A lesson is ~30 lines of data: objectives with `check(vms)` predicates
against the simulated state, hints from gentle to explicit, a `teach` line
for the payoff, and the solution script that the test suite replays to prove
the lesson is completable exactly as written. New worlds = new data files +
a registry entry; the Actions Foundry door is already on the street.
