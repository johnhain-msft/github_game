# Demo script — GitHub Golden Path Workbench (~4 min)

Shot list + narration for the submission video. Recording: Playwright-driven
browser at 1280×800, ffmpeg capture, voiceover overlaid per segment.

## Shot 1 — the problem (title card over repo README, ~25s)

> Finding a governance gap is only the beginning. A CSA still has to explain
> the target state, help stakeholders decide, give them a safe place to
> practice, name an accountable owner, and prove the change worked — usually
> by rebuilding slides, scripts, and labs from scratch. The Golden Path
> Workbench packages all of that into reusable modules — and makes the safe
> place to practice genuinely fun.

## Shot 2 — the module format (scroll modules/rulesets/, ~40s)

Show `modules/README.md` contract table, then `rulesets/04-decision-framework.md`
(Default vs Adaptable tags), then `06-reference-code/create-ruleset.sh`
(placeholders + typed confirmation gate).

> Each governance domain is one self-contained module: sixteen deliverables,
> one file each. Every choice is tagged Default or Adaptable — there is no
> universal correct configuration. Reference code ships with placeholders
> and explicit approval gates: blueprint, not deployment.

## Shot 3 — the contract linter (terminal: npm test, ~20s)

Run `npx vitest run test/modules.test.ts` — green scoreboard scrolls.

> A CI contract linter gates every module on all sixteen deliverables, plus
> guardrails: no customer data, no secrets, approval-gated scripts. Adding a
> third module is one folder and one list entry — the engine never changes.

## Shot 4 — the Governance Gauntlet: rulesets lab (game, ~75s)

New game → walk to the Foundry → the Gatehouse (Gate Crasher). Play the
solution: `gh repo view dockyard` (classic protection revealed) → CODEOWNERS
→ `gh ruleset create` → bounce the PR → review as mona → merge →
`gh ruleset bypass main release-bot --reason "hotfix window" --until 7` →
`gh ruleset list`.

> The hands-on lab is a game — one hundred percent client-side, no accounts,
> no AI, zero risk to real orgs. The Gatehouse teaches rulesets the way the
> field hits them: a legacy classic protection to migrate, CODEOWNERS made
> law, a PR that bounces off the gate you built — and exception governance:
> a bypass actor with a name, a written reason, and an expiry date. Where
> the simulation simplifies, a dim "sim" line names the real-world path.

## Shot 5 — Copilot governance lab (game: the Spire Boardroom, ~50s)

Play s-copilotgov: policy → public-code blocked → seats by name →
`gh budget set 100 --alert 80` → `gh budget owner mona` → `gh budget status`
(ALERT fires) → `gh attest record copilot-aup --owner mona`.

> Copilot governance, same treatment: policy before seats, seats by name —
> then money. A budget threshold with a named spend owner, an escalation
> path written down before the alert fires. And the part APIs can't prove —
> responsible-use communication — lands in an Owner Attestation Ledger,
> signed by a person.

## Shot 6 — the exporter (trophy shelf, ~30s)

Open trophy shelf → the Gatehouse trophy → REVIEW → EXPORT ACTION PLAN →
show the downloaded markdown.

> Every cleared lab is a graded trophy with its full command transcript —
> and one click turns it into a Governance Action Plan: sandbox-verified
> commands with your-org placeholders, a before-and-after verification
> checklist, and an ownership block. An owner, a next step, and a
> verification method — the three things every engagement should end with.

## Shot 7 — close (README + modules side by side, ~15s)

> Two launch modules, a contract that keeps them honest, a lab anyone can
> run, and an action plan at the end. The next CSA starts from a reviewed
> foundation — not from scratch. GitHub Golden Path Workbench.

## Recording notes

- Game segments: drive via Playwright MCP (force clicks, 18px interact
  reach), capture segments separately, `ffmpeg concat` + `amix` narration.
- Voiceover: per-shot audio files; pad video segments to narration length.
- Keep the AI HUD dot out of frame-story: these labs run with Copilot OFF
  to reinforce "no AI required."
