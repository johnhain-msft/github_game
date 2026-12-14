# Push to Start — Charter

This document is the founding prompt of the project, written to be sufficient — together
with the `retro-game-dev` skill family and the `Lift` playtest gate — to build the whole
game. Re-read it when making design calls; justify decisions against it.

## The ask (verbatim intent)

A polished 8-bit **side-scroller** where the overall goal is to **learn GitHub-related
skills**. The "combat" is applying git/GitHub knowledge in a built-in terminal. Distinct
**worlds that narratively make sense and can be played in any order** (people want to
learn different things). **Trophies/rewards** on completing a level, reviewable later
with summaries and replays, **without losing progress**. Story: a **junior developer
fresh out of college trying to get a job and move out** of their parents' house — player
names the character; avatar and all language are **gender-neutral**. Enemies are
**various forms of rogue AI trying to take over the software marketplace**, at varying
difficulty. **XP, level-ups, and powers.** Mastery-based unlocks: do a thing manually
enough times and you can **craft it into a castable "skill"**; craft enough skills and
you unlock the **"skill-writing skill" (Skill Forge)**; same ladder again for
**agents**. For GitHub-education topics, mastery moves you **from CLI commands to an
unlocked GUI** — the GUI is earned by demonstrating you know what it does. GitHub
**Actions labs come later**: ship a visibly **locked room with a "coming soon"** sign.
Built for a hackathon with permission from GitHub and Microsoft; Apache-2.0 licensed.

## Fixed decisions

- **Title**: _Push to Start_. Protagonist: the player-named "Dev" (they/them in all
  copy, avatar built from palette + hair/jacket variants, none gendered).
- **Story frame**: DevTown. The rogue-AI collective **the Nullware Syndicate** is
  strangling the software marketplace with broken automation. Each world is a district
  with a gig to win back. Clearing any world earns a **job-offer letter fragment**;
  the ending (move-out day) plays when all open worlds are cleared. Theme: humans
  wielding good tools (including AI) beat rogue automation — Copilot is a tool you
  master, the enemies are AI _misused_.
- **Worlds** (hub = DevTown street + the player's childhood bedroom as home base;
  any order, each self-contained, 4 levels each, boss at the end):
  1. **Versionia** — git fundamentals → branching → merging & conflicts → remotes.
  2. **Octo Tower** — repo/org administration: settings & visibility, collaborators &
     teams, branch protection & reviews, security hygiene.
  3. **Copilot Commons** — what Copilot is, prompt craft, context & custom
     instructions, agents. Aligned with the author's existing labs
     (git intermediate, GHEC administration, Everything Copilot).
  4. **Actions Foundry** — locked door, "COMING SOON", visible from the hub.
- **Combat**: walking into an encounter opens the **terminal overlay**. Objectives are
  validated against **simulated state machines** (GitVM for git, HubVM for GitHub
  admin, CopilotVM for prompt/Copilot play) — never against string-matching the
  command line alone where state can be checked. Completing an objective damages the
  enemy; repeated failed commands let the enemy strike (lose a heart); hearts out =
  retry the encounter at full hearts, no XP loss (learning game — losing is a lesson,
  not a punishment). Hints are always available, tiered, and cost only bonus XP.
- **Simulation honesty**: commands mirror real git/gh syntax wherever practical; any
  simplification is marked "(sim)" in the output and the lesson text names the
  real-world equivalent. The game must never silently teach a wrong command.
- **Progression**: XP → levels → powers (extra heart, double jump, hint discount,
  dash). Per-command mastery counters; at mastery 3 a command becomes **craftable**
  at the Skill Bench (hub) into a one-click terminal skill. 3 crafted skills unlock
  the **Skill Forge** (compose multi-command macros). 2 forged macros unlock
  **Agents** (an agent auto-clears a matching objective once per encounter). Each
  world's core-mastery set unlocks that world's **GUI panel** for later encounters.
- **Trophies**: per level — grade, stats (time, hearts lost, hints), the full
  command transcript, and lessons-learned summary; trophy shelf in the bedroom;
  **Replay** re-enters a completed level in sandbox mode (never regresses saved
  progress). Save = localStorage, autosave at scene boundaries, flag-guarded
  migrations.
- **Stack**: TypeScript + Vite + canvas, zero runtime deps, zero binary assets
  (ASCII sprites, procedural art, WebAudio chiptune), offline **single-file
  `dist/index.html`**, vitest + Playwright-driven playtests via `window.__app` /
  `window.__game` debug handles, seeded RNG everywhere.
- **Gates** (from the retro-game-dev sequence): campaign-graph validator from day
  one; every lesson solvable by a scripted command list (headless); every level
  completable by a scripted platformer policy (headless); loser-policy full run;
  condition/physics unit tests; real-browser attentive playthrough before "done";
  zero console errors.

## Out of scope (v1)

Real network calls of any kind; real GitHub auth; Actions world content; multiplayer;
mobile touch controls (keyboard-first, gamepad later).
