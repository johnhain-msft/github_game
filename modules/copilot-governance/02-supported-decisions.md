# 02 — Supported Decisions

The catalog of decisions this module supports. Each entry is tagged
**Default** (a reusable baseline the CSA can propose everywhere) or
**Adaptable** (an organization-specific choice the room must make), with the
trade-off stated. There is no universal correct configuration; a Default is a
defensible starting point, not an answer. Every decision becomes a decision
record (template in `04-decision-framework.md`) signed by the accountable
owner named in `10-roles-and-ownership.md`.

## D1 — Enablement scope: who gets Copilot at all

- **Default:** enable for **selected teams/users** (named seats), never
  org-wide "everyone" at the start. Trade-off: slightly more admin work per
  seat versus a bill and a data posture you can actually enumerate. The
  Copilot billing API reports `seat_management_setting`, so this choice is
  machine-verifiable.
- **Adaptable:** org-wide enablement for small, homogeneous orgs where seat
  curation costs more than it saves. Trade-off: you lose the roster-matches-
  bill property and dormant-seat reclamation becomes the only cost control.

## D2 — Suggestions matching public code

- **Default:** **Blocked**. Trade-off: a small reduction in suggestion volume
  in exchange for a materially simpler IP conversation with counsel. The
  current state is readable from `GET /orgs/{org}/copilot/billing`
  (`public_code_suggestions`), so drift is detectable.
- **Adaptable:** Allowed — only when the customer's counsel has signed off in
  writing and code referencing/duplication-detection review is part of their
  process. That sign-off is attestation evidence, not API evidence.

## D3 — Feature and model enablement

- **Default:** GA features only; preview/beta features **off**; the model
  roster limited to a named list the security lead has reviewed. Trade-off:
  developers lose early access to new models and features; governance gains a
  stable, reviewable surface.
- **Adaptable:** broader model/feature enablement for orgs with an AI review
  board that meets frequently enough to keep pace. Trade-off: review load.
  Note: most feature/model toggles are **UI-only** (enterprise/org policy
  pages) and are not fully readable via the REST API — verification of this
  decision relies on screenshots plus owner attestation (see `14`).

## D4 — Telemetry, prompt/suggestion data, and retention posture

- **Default:** document — in the customer's own words — what their Copilot
  plan retains (prompts, suggestions, engagement telemetry) and who at the
  customer can access usage reports; distribute that statement with the
  responsible-use communication (D11). Trade-off: a day of writing versus
  recurring works-council/privacy escalations mid-rollout.
- **Adaptable:** stricter postures (for example excluding specific repos from
  Copilot via content exclusion) where regulation demands. Trade-off: content
  exclusion maintenance becomes a standing platform task.

## D5 — Seat assignment authority

- **Default:** one named **seat owner** (platform lead) assigns seats via
  team membership, so joining the rollout is a team add, not a billing act.
  Trade-off: a single bottleneck role versus an auditable single pen.
- **Adaptable:** delegated per-department assignment in large orgs. Trade-off:
  faster local decisions, harder monthly reconciliation of roster vs bill.

## D6 — Spend ownership (distinct from seat ownership)

- **Default:** name a **spend owner** who answers for the Copilot bill and is
  the first recipient of every budget alert — explicitly allowed to be a
  different person from the seat owner, and usually is. Trade-off: naming two
  owners takes one more conversation now and removes the "whose bill is
  this?" stall when a threshold fires.
- **Adaptable:** in small orgs both roles may land on one person. Trade-off:
  fine until that person is on leave the week the budget alert fires —
  require a named deputy.

## D7 — Budget and alert thresholds

- **Default:** a monthly budget covering seats plus metered usage, with alert
  thresholds at **50% / 75% / 90%**, created via the Budgets API or billing
  UI **before** the first expansion phase, and an escalation path written
  down before any threshold ever fires (see `03` for the flow). Trade-off:
  none worth defending against; the only cost is the meeting to set it.
- **Adaptable:** amounts, thresholds, and whether budgets stop usage or only
  alert. Trade-off: hard stops protect the bill but can halt a team mid-task;
  alert-only protects flow but requires a spend owner who actually responds.

## D8 — Premium requests / AI-credit overage behavior

- **Default:** overage **disabled** until the first governance review has
  seen one full month of real usage data. Trade-off: users who exhaust the
  included allowance fall back to base models for the rest of the month —
  friction, but bounded spend while consumption patterns are unknown.
- **Adaptable:** overage enabled with a budget cap for teams whose work is
  premium-model heavy. Trade-off: unbounded-feeling flexibility that makes
  the premium-request usage report (see `06-reference-code/usage-report.sh`)
  a weekly read instead of a monthly one. Note the billing model itself is in
  transition (premium requests → AI credits, mid-2026 onward); verify which
  model the customer org is on before this conversation (`15`).

## D9 — Rollout phasing and ownership

- **Default:** three phases — pilot (~10 seats, 4–6 weeks), expansion (~25%
  of engineers), org-wide — each with named exit criteria and a named owner
  per workstream: security lead (policy posture), platform lead (seats,
  tooling), engineering leads (adoption). Trade-off: slower than flipping the
  switch; in exchange every expansion is a decision with evidence, not a drift.
- **Adaptable:** phase sizes, duration, and exit criteria. Trade-off: shorter
  pilots produce thinner metrics for the expansion decision.

## D10 — Dormant seat reclamation

- **Default:** monthly dormancy survey using `last_activity_at` from the
  seats API; threshold 90 days; **written notice with a 14-day reply window
  before any seat is removed**. Trade-off: you carry a dormant seat up to one
  extra cycle; in exchange you never delete the CFO on sabbatical.
- **Adaptable:** thresholds and notice period. Trade-off: aggressive
  reclamation saves seat-months and reliably generates the one angry
  escalation that sets adoption back a quarter.

## D11 — Responsible-use communication to developers

- **Default:** a short acceptable-use note (what Copilot may be used for,
  what must never be pasted into prompts, how suggestions must be reviewed,
  where to ask questions) sent **before** seat activation, with completion
  tracked. Trade-off: delays first-seat day by however long the note takes to
  write. Evidence that it was sent is **attestation**, not API data (`14`).
- **Adaptable:** format (email, training module, signed policy), and whether
  acknowledgment is required per developer. Trade-off: heavier formats give
  stronger evidence and slower onboarding.

## D12 — Adoption metrics and governance review cadence

- **Default:** monthly governance review in the first quarter, quarterly
  after; standing agenda: seat utilization (seats API), engagement and
  feature usage (metrics reports API), spend vs budget (billing usage +
  premium-request/AI-credit reports), exceptions granted, attestation ledger
  review. Trade-off: one recurring hour versus rediscovering all of this
  during a billing dispute.
- **Adaptable:** cadence and metric set. Trade-off: less frequent reviews
  widen the window in which drift and overspend accumulate unobserved.
