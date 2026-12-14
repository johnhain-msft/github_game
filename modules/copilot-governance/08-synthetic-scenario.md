# 08 — Synthetic Scenario: Northwind Works

**All data in this file is synthetic.** Northwind Works is a fictional
company; `northwind-works` is a fictional org slug; every person, email
address (`@northwind.example`), seat, and dollar figure is invented for
rehearsal and lab use. Pricing figures reflect GitHub list pricing as
verified on 2026-12-14 and exist to make the arithmetic concrete — re-price
from current public pricing at every delivery, and confirm whether the org is
on premium-request allowances or AI-credit metering (`05`, `15`).

## The company

Northwind Works builds logistics software: 850 employees, 200 engineers, one
GitHub Enterprise Cloud enterprise with a primary org `northwind-works`,
Copilot Business. Trigger for the engagement: a well-meaning admin enabled
Copilot org-wide for a hack week and never turned it off — the bill arrived,
nobody could say who approved it, and the CFO asked a question nobody could
answer: _"Who owns this spend?"_ (This is the game's Shadow Rollout, wearing
a lanyard.)

## The cast

| Person      | Role in this module                             | Contact (synthetic)           |
| ----------- | ----------------------------------------------- | ----------------------------- |
| Priya Patel | Platform lead — **seat owner** (D5)             | priya.patel@northwind.example |
| Marcus Cole | Director, Eng Operations — **spend owner** (D6) | marcus.cole@northwind.example |
| Dana Reyes  | Security lead (D2, D3, D4)                      | dana.reyes@northwind.example  |
| Sam Okafor  | Org owner — the only authorizing signature      | sam.okafor@northwind.example  |
| Lee Zhang   | Engineering lead, pilot cohort (D9, D11)        | lee.zhang@northwind.example   |

Seat owner and spend owner are deliberately **different people** here: Priya
assigns seats; Marcus answers for the bill and receives every budget alert.

## The rollout plan (D9)

| Phase     | Seats | Duration | Exit criteria                                                                                            | Workstream owners                                   |
| --------- | ----- | -------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Pilot     | 10    | 6 weeks  | ≥70% weekly active seats; responsible-use note acknowledged by all 10; zero unresolved policy exceptions | Security: Dana · Platform: Priya · Engineering: Lee |
| Expansion | 50    | 8 weeks  | budget tracking within 90% of forecast for 2 consecutive months; dormancy process run once end-to-end    | same, plus Marcus on spend review                   |
| Org-wide  | 200   | ongoing  | quarterly review cadence established; attestation ledger current                                         | governance review board                             |

## The money (D7/D8, synthetic arithmetic)

- Copilot Business seat: $19/user/month. 200 seats ≈ $3,800/month at full
  rollout; pilot ≈ $190/month.
- Premium requests: 300 included per user per month on Business; overage
  $0.04 per request (after model multipliers) — **overage disabled** until
  the first governance review (D8 Default).
- Monthly budget (D7): **$4,500** — full-rollout seat cost plus ~18% headroom
  for metered usage. Alert ladder 50% / 75% / 90%, alert-only enforcement,
  spend-owner triage SLA 2 business days.
- Escalation rehearsal case: in expansion month 2, the 75% alert fires on day 19. Evidence pull shows one team's agentic workflows consuming premium
  requests at 6× the org median. Decision taken at an out-of-cycle review:
  coach the team on model selection, keep overage off, re-baseline next
  month's forecast; Marcus records the decision and evidence link in the
  attestation ledger. Nobody is surprised, because the path was written down
  during the decision session — months before the alert.

## Sample seat data (synthetic, for lab exercises)

| Login    | Last activity | Assigning team | Dormancy verdict (D10)                 |
| -------- | ------------- | -------------- | -------------------------------------- |
| priya-nw | 2 days ago    | platform       | active                                 |
| lee-nw   | 4 days ago    | pilot-squad    | active                                 |
| gus-nw   | 240 days ago  | pilot-squad    | notify → silent → reclaim with notice  |
| sue-nw   | 120 days ago  | logistics-core | notify → replied (on leave) → **keep** |

The `gus-nw`/`sue-nw` pair mirrors the game's Seat Eater encounter on
purpose: run the lab, then show this table — the room will recognize it.
