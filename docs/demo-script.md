# Demo script — GitHub Golden Path Workbench (v5, ~3:56 of a 5:00 cap)

Shot list + narration for the submission video (`docs/submission-demo.mp4`).
Game segments are a live Playwright-driven session (real game audio, narration
sidechain-ducks the bed); Workbench segments are real repo artifacts
pan-scrolled on screen; voiceover is edge-tts en-US-AndrewNeural.

## Shot 1 — the problem (slide, 11s) — s1

> Every governance engagement starts the same way. A gap. A worried platform
> team. And a Cloud Solution Architect rebuilding the same slides, the same
> labs, the same checklists, from scratch. Again. So we asked a different
> question. What if the safest place to practice GitHub governance was a
> place people actually wanted to be?

## Shot 2 — game title glimpse (live game, ~11s)

No narration; s1 finishes over the title screen.

## Shot 3 — what the Workbench IS (logo slide + two-pane slide, ~24s) — s2

Logo slide (no more "featuring Push to Start"), then the two-layer
architecture slide: THE WORKBENCH (modules, decision frameworks, reference
code, 46-test contract linter, action-plan exporter) vs PUSH TO START (the
hands-on lab). Bottom line: "practice in the game → ship from the Workbench."

> This is the GitHub Golden Path Workbench, and it is two things. The
> Workbench itself is the part a CSA reuses: self-contained governance
> modules, with decision frameworks, reference scripts, a contract linter,
> and an action-plan exporter. And inside it, the hands-on lab where teams
> practice those decisions safely, is a game. This... is Push to Start.

## Shot 4 — DevTown (live game, ~17s) — s3

> This is DevTown. Every district is a course, every level is a lab, and
> every enemy is a governance failure with a health bar. Forty-two levels of
> real git, GitHub administration, and Copilot governance, fully client-side.
> Zero accounts, zero risk, and no AI needed for the governance curriculum.

## Shot 5 — rulesets lab: the Gatehouse (live game, ~49s) — s4

> Act Two: the Foundry, where the rulesets module is a boss fight. The
> terminal IS the combat: the gold banner is your current objective, mistakes
> cost hearts, and hints are free. We survey the OLD gate first. Classic
> branch protection: invisible, single-layer. We declare CODEOWNERS, then
> make it law with a ruleset. And when we try to merge our own pull request?
> BOUNCED. Even admins go through the gate. Then the part most engagements
> skip: a bypass actor with a name, a written reason, and a seven day expiry.
> And wherever the simulation simplifies, an on-screen note names the real
> GitHub path, so the lesson transfers on Monday.

(The closing line was reworded in v5 — the previous "a dim sim line" read as
"dim sum" in TTS.)

## Shot 6 — Copilot governance: the Spire boardroom (live game, ~33s) — s5

> The Spire boardroom: Copilot governance, in the right order. WHO gets it is
> policy. Selected teams: decided once, auditable forever. The public code
> boundary: blocked. Seats go to names. Then the money: a budget, an eighty
> percent alert, and a named spend owner. Premium requests hit eighty-seven
> percent, and the alert fires BEFORE the invoice does. Last, the evidence no
> API can collect. The responsible-use message went out, so the owner signs
> the Attestation Ledger. Configuration you can diff. Conduct, you attest.

## Shot 7 — the exporter (live game: trophy shelf + action-plan slide, ~23s) — s6

> Every cleared lab is a graded trophy with its full command transcript. One
> click, and it becomes a Governance Action Plan. Sandbox verified commands
> with your org placeholders. A before and after verification checklist. And
> an ownership block. An owner. A next step. A verification method. The three
> things every engagement should end with.

## Shot 8 — the Workbench, demoed for real (~52s) — s7

New in v5: replaces the static slide montage. Four live pans over real repo
artifacts:

1. `modules/README.md` — the 16-deliverable contract table (~16s)
2. `modules/rulesets/04-decision-framework.md` — the D1–D11 decision table
   with Default/Adaptable tags (~11s)
3. `modules/rulesets/06-reference-code/create-ruleset.sh` — SANDBOX ONLY
   banner, placeholder refusal, typed confirmation gate (~10s)
4. terminal: `npx vitest run test/modules.test.ts` — the real 46-test run,
   holds on "Tests 46 passed (46)" (~15s)

> And here is the Workbench itself — the half built for reuse. It lives in
> the repo, not in the game. Each governance domain is one self-contained
> module: all sixteen required deliverables, one file each. The decision
> framework scripts the customer session, every choice tagged Default or
> Adaptable, because there is no universal correct configuration. Reference
> code ships with your-org placeholders and typed approval gates: blueprint,
> not deployment. And none of it runs on the honor system. A contract linter
> in CI, forty-six tests, makes an incomplete module unshippable. Adding a
> third module is one folder and one list entry. The game is where customers
> practice. The Workbench is what the next CSA ships.

## Shot 9 — close (end slide, ~16s) — s8

> A CSA who never met the authors can run the decision session, deliver the
> lab, and walk out with proof. That's the GitHub Golden Path Workbench.
> Blueprint, not deployment. Fun, not friction. Ready? Push to start.

## Recording notes

- Game segments reuse the v4 one-session live capture (`.playwright-mcp/rec/`,
  segments in `.playwright-mcp/build4/`); Workbench pans are full-page
  screenshots of `.playwright-mcp/wb/*.html` (real file contents) scrolled
  with an ffmpeg crop pan at 70–115 px/s.
- Assembler: `.playwright-mcp/build5/assemble.py` (segment table, vo offsets,
  sidechain duck 0.012/12, vo bus ×1.25, limiter 0.95).
- Narration texts + regeneration: `.playwright-mcp/build5/gen_vo.py`
  (edge-tts rate-limits bursts — it retries with 22s backoff).
- Keep the AI HUD dot out of frame-story: labs run with Copilot OFF — no AI
  needed for the governance curriculum; the live Copilot act is optional.
