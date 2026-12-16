# Push to Start

An 8-bit top-down adventure (think old-school Zelda with Undertale's heart)
that teaches **git**, **GitHub administration**, and **GitHub Copilot** —
where the combat is a real terminal and the enemies are rogue AIs trying to
take over the software marketplace.

Built for a hackathon, with permission from GitHub and Microsoft.
Licensed under [Apache-2.0](LICENSE).

![Gameplay demo: the prologue quest beacons, Main Street, and the first terminal fight](docs/demo.gif)

_(~68-second loop: new game → quest beacons point the way → the Recruiter and
Mona on Main Street → the training drone teaches terminal combat (watch the
✎ NEW SKILL walkthrough appear the first time `git init` is expected) → then
into the districts: solving the Detached HEAD's puzzle vault with `git log` +
`cherry-pick`, looting it, meeting the ghost Archivist, and a glimpse of the
Prompt Sphinx guarding its own treasure.)_

## The pitch

You are a junior developer fresh out of college, trying to land a job and move
out of your parents' house. DevTown's marketplace is drowning in broken
automation from the **Nullware Syndicate** — rogue AIs of varying difficulty.
Walking into one opens the **terminal**: you defeat The Untracked with
`git init`, banish the MergeWraith by resolving a real merge conflict, and
shut down SLOPBOT 9000 with grounded, constrained prompting.

- **Three acts, seven districts** — a full curriculum (GitHub for Developers
  Intermediate, GitHub Enterprise Cloud Administration, and Everything GitHub
  Copilot), played as a town:
  - **Act I — land the job** (any order):
    - **Versionia** — the git cycle, branching, merging & conflicts, remotes,
      then rebase & cherry-pick in the Replay Chamber
    - **Octo Tower** — repo visibility, roles & teams, branch protection & PR
      reviews, security posture
    - **Copilot Commons** — explain/suggest, prompt craft, context & custom
      instructions, slash commands + human review
  - **Act II — do the job:**
    - **The Foundry** — clone & identity, Pages, tags & releases, interactive
      rebase, cherry-pick, a bisect binary-search duel, conflicts, CODEOWNERS
      & rulesets, PR review with line-pinned suggestions, reading CI logs,
      and an IssueOps deploy boss
    - **The Spire** — enterprise floors: webhooks, Actions settings & runner
      governance, rulesets & templates, REST + GraphQL, scripts, secret
      scanning & push protection, an audit-log detective case, people ops,
      dormant-user care, Copilot governance, and a 40MB secret buried in git
      history (vault: the App Bazaar)
  - **Act III — walk into the Syndicate** (requires a live Copilot):
    - **Agent Academy** — copilot-instructions & AGENTS.md, skills, YOUR OWN
      authored agents, MCP servers, plugins, the fifteen hook doors, agent
      memory, the coding agent + review loop, agentic workflows (vaults: LSP
      & A2A, Fabric)
    - **Nullware Citadel** — orchestration & swarm plans, spec-driven
      development & stacked PRs, SDLC gates & marketplace lockdown, the
      notification funnel, token budgets, agent evals — and the Orchestrator
      itself, rehabilitated, not destroyed
- **The Agent Forge**: author **agent cards** in the real `.github/agents`
  format (live file preview, quality meter), arm them with your macros and
  skills, then **deploy one to town** — a deterministic companion that
  follows you, fetches coins, scouts quest beacons, greets townsfolk,
  patrols for Syndicate bots, or dusts your room. Your cards also fight
  beside you and star in the Academy/Citadel labs — the orchestration and
  eval bosses grade YOUR roster.
- **Trophies with replays**: every cleared level saves a graded trophy —
  stats, lessons practiced, and the full command transcript — reviewable on
  the bedroom shelf. Replaying a level never loses progress; grades only
  improve.
- **XP, level-ups, powers** (extra hearts, faster walking, a coin magnet,
  a rubber duck) — and the **mastery ladder**: use a command 3× and you can craft it
  into a one-click **skill** at the Skill Bench; 3 skills unlock the **Skill
  Forge** (compose macros); 2 macros unlock **Agents** (a hired agent runs
  its macro at the start of every fight). Prove you know a district's
  commands by hand and its **GUI panel** unlocks — learn the CLI, earn the
  GUI.
- **Losing is a lesson**: knocked out = retry with fresh hearts, no XP lost.
  Hints are free and tiered. A teaching game never punishes learning.
- **Your room is the reward**: every cleared level unlocks a wearable
  cosmetic (wardrobe mirror) and a room decoration (placed on sight,
  rearrangeable) — plus a merchant in town selling extras for coins. The
  bedroom doubles as the trophy room: shelf, replays, decorations, moving
  boxes waiting for the ending.
- **Lessons are unskippable, provably**: an unbeaten Syndicate agent is a
  solid wall across the corridor. The test suite asserts the exit is
  unreachable while gates stand and reachable once they fall.
- **A street that answers back**: a recurring cast with dialogue staged
  against your progress — Mona, whose archived team's barricade notes you
  literally `git pull` in the Versionia boss fight; Dex, the classmate who
  licensed Syndicate agents (and slowly regrets it); Roy, the last human-run
  shop; Mom's notes on your bed, warming with every reference letter. Clear
  a district and the Syndicate posts an escalating threat notice on Main
  Street. The stakes have faces.
- **Puzzle vaults, locals & easter eggs**: every district hides an optional
  treasure vault guarded by a puzzle boss — the Detached HEAD, the Phantom
  Admin, the Prompt Sphinx — whose fights teach nothing new and instead make
  you APPLY what you've learned (read another branch's history, audit an
  access list, ask one perfect question). District locals (a ghost archivist,
  a terrified intern, a prompt gardener) react as their home district is
  freed, secret signs reward explorers, and the terminal answers the
  classics: try `vim`, `sl`, `git blame`, or `sudo make me a sandwich`.
- **Original chiptune soundtrack, composed in code**: every track and jingle
  is written note-by-note in `src/ui/audio.ts` (WebAudio, zero audio files).
  Nothing sampled, nothing licensed, nothing borrowed — and a comment in the
  file makes originality a standing rule for contributors.
- Player-named protagonist; avatar (skin/hair/style/jacket + unlockable
  cosmetics) and all language are gender-neutral.

## The Golden Path Workbench — enablement modules

The game doubles as the **Governance Gauntlet**: the hands-on, zero-account,
zero-AI-required sandbox-lab surface of a reusable CSA enablement layer. The
documentation surfaces live in [`modules/`](modules/) — two complete launch
modules, **Repository Rulesets** and **Copilot Governance**, each shipping
all 16 challenge deliverables (purpose, supported decisions, reference
architecture, decision framework with every choice tagged **Default** vs
**Adaptable**, prerequisites, reference code with `YOUR-ORG` placeholders
and approval gates, sandbox lab, synthetic scenario, pitfalls, roles,
security, customer-safe summary, readiness checklist, before/after
verification, maintenance owner, and a reuse README).

- **Module contract linter** — `test/modules.test.ts` gates every module on
  all 16 deliverables plus guardrails (no customer data, no secrets,
  defaults-vs-choices tagging, approval-gated scripts). Adding a third
  module = one folder + one list entry; the engine never changes.
- **Action Plan exporter** — any trophy on the shelf exports a customer-ready
  **Governance Action Plan**: the lab's sandbox-verified commands with
  placeholders applied, a before/after verification checklist, and an
  ownership block (accountable owner, next step, review date). Blueprint,
  not deployment.
- **In-game governance depth** — the Gatehouse lab covers classic-vs-ruleset
  coexistence and **time-boxed bypass actors with written rationale**
  (`gh ruleset bypass`); the Boardroom covers **budget thresholds, a named
  spend owner** (`gh budget`), and an **Owner Attestation Ledger**
  (`gh attest`) for evidence no API can collect.

See [`modules/README.md`](modules/README.md) for the schema and
[`docs/SUBMISSION.md`](docs/SUBMISSION.md) for the paste-ready challenge
description.

## Live Copilot mode (the Commons)

The Copilot Commons talks to the **real GitHub Copilot API** — you just chat
naturally ("hey, what does rebase actually do?") and the model answers in
character AND grades the training objective. No incantations, no canned text.

Requirements: Git, Node 20.19+ or 22.12+, and GitHub CLI.

```bash
git clone https://github.com/johnhain-msft/github_game.git
cd github_game
npm install
npm run build
gh auth login           # once, or use GITHUB_TOKEN
node play-ai.mjs
# open http://localhost:8731
```

The companion server tunnels through your existing `gh auth login` session
(or `GITHUB_TOKEN`) — no keys ever touch the browser. Without it, the Commons
gate is mist-sealed with instructions, and the game warns before linking that
conversations spend real Copilot quota (per-reply token counts are shown).
The other two districts are fully offline either way.

**No relaunch needed on local pages**: you can start `play-ai.mjs` while the
game is already open from `npm run dev` or the offline double-click build.
The game re-probes every few seconds; when the companion appears (default
`localhost:8731`, or `?ai=<port>` in the game URL for a custom `PTS_PORT`),
the AI dot lights up, a toast announces it, and the mist lifts in place. The
companion only answers pages on localhost / `file://`, and your token never
leaves the server process. A game served from a public `http(s)` origin never
probes localhost or `/ai/health`; its setup screen points to the local steps
above.

**Guided setup, in-game**: click the `AI ○` dot in the HUD (or walk into the
mist-sealed Commons gate) for a setup wizard with copy-paste commands —
clone, install, build, sign in, start the companion, and open the local URL.
On a local page the checklist ticks itself off live as each piece comes up:
companion detected → login detected → mist lifts. A hosted page instead shows
only the copy-paste local path and never starts a probe loop.

## Honest simulation

Terminal combat validates commands against real state machines — a simulated
git repository (commits, branches, three-way merges, conflicts, remotes), a
simulated GitHub (repos, roles, teams, protection, PRs, security toggles),
and — when no live Copilot is linked — a prompt-rubric engine for tests and
CI. Output mirrors real git/gh; anywhere the sim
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

Both double-click launchers serve the build at `http://localhost:8731` (the
plain one passes `--no-ai`), so your save lives at one origin no matter how
you start the game — opening `dist/index.html` directly still works, but a
`file://` page keeps its own separate localStorage.

Controls: **WASD/arrows** walk · **E** talk, read, enter · **M** travel map ·
in combat, type real commands; `hint` is always free and RETREAT (or ESC)
exits any fight — the gate waits, your XP stays.

## Architecture

- `src/engine/` — pure, DOM-free, seeded: top-down movement (fixed
  timestep, solid lesson-gates, BFS walkability proofs), tile maps, the
  shell + GitVM / HubVM / CopilotVM simulations, encounter runtime,
  progression + rewards.
- `src/game/` — content as data: worlds, levels (ASCII maps), encounters
  (objectives with state checks, tiered hints, teach lines, and a
  **solution script**), story, enemies, save persistence.
- `src/ui/` — canvas renderer, DOM terminal, modals, HUD, sprites,
  backdrops, chiptune audio.
- `test/` — the gates: every encounter must be solvable by its own solution
  script flawlessly; every level must be walkable to its exit by a
  BFS-driven player in the real sim, fighting every gate on the way
  (soft-lock proof + lessons-unskippable proof); the content graph must
  validate; movement and VM rules are pinned by unit tests.

Debug handles for automated playtesting: `window.__app` (enter any level,
inspect/validate content, read the save) and `window.__game` (the live sim).

## Content pipeline

A lesson is ~30 lines of data: objectives with `check(vms)` predicates
against the simulated state, hints from gentle to explicit, a `teach` line
for the payoff, and the solution script that the test suite replays to prove
the lesson is completable exactly as written. New worlds = new data files +
a registry entry; the Actions Foundry door is already on the street.
