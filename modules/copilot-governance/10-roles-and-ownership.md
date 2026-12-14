# 10 — Roles and Ownership

Governance fails at the seams between roles, so this module names every seam.
The central distinction: **seat ownership and spend ownership are different
jobs that may belong to different people** — one assigns access, the other
answers for the bill. Both must be named individuals (with the Northwind
Works cast as the worked example in `08`).

## Role table

| Role                           | Owns                                                                                                      | Does NOT own                                                   | Northwind example           |
| ------------------------------ | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | --------------------------- |
| Org/enterprise owner           | The authorizing signature on every decision record; UI-only policy toggles                                | Day-to-day seat or spend operations                            | Sam Okafor                  |
| **Seat owner** (platform lead) | Seat assignment via teams (D1/D5); dormancy survey, notices, reclamation (D10)                            | The budget, the invoice                                        | Priya Patel                 |
| **Spend owner**                | The Copilot bill; budget and thresholds (D7/D8); first recipient of every budget alert; triage within SLA | Who gets a seat                                                | Marcus Cole (deputy: named) |
| Security lead                  | Public-code posture (D2), feature/model roster (D3), telemetry statement (D4), exception reviews          | Rollout pacing                                                 | Dana Reyes                  |
| Engineering lead(s)            | Pilot cohort selection, adoption follow-through, responsible-use acknowledgment in their teams (D9/D11)   | Policy content                                                 | Lee Zhang                   |
| Billing manager                | Enhanced-billing platform access for report pulls                                                         | Decisions — reports only                                       | (finance delegate)          |
| Developers                     | Reviewing suggestions before committing; honoring the acceptable-use note                                 | Nothing in this table is delegated downward to them implicitly | pilot cohort                |

**Why seat vs spend matters:** when a threshold fires, the alert must reach
someone with authority over money (Marcus), who then pulls evidence from the
person with authority over the roster (Priya). Collapse the two roles without
naming a deputy and the escalation path has a single point of absence.

## Phased rollout ownership (D9)

Each phase has one accountable owner per workstream; the others are consulted,
never assumed.

| Workstream                  | Pilot                                      | Expansion                                   | Org-wide                          |
| --------------------------- | ------------------------------------------ | ------------------------------------------- | --------------------------------- |
| Policy posture (D2–D4)      | Security lead decides; owner signs         | Security lead re-affirms at exit review     | Quarterly re-attestation          |
| Seats & tooling (D1/D5/D10) | Seat owner assigns 10 named seats          | Seat owner runs first full dormancy cycle   | Seat owner, monthly survey        |
| Spend (D7/D8)               | Spend owner sets budget before phase start | Spend owner re-baselines from pilot actuals | Spend owner, standing review item |
| Adoption & comms (D11/D12)  | Engineering lead: note sent, acknowledged  | Engineering leads of joining teams          | Governance review board           |

## Handoffs that must be explicit

- **Alert → triage:** budget alerts route to the spend owner and deputy, not
  a shared inbox (anti-pattern 2 in `09`).
- **Evidence → decision:** seat/usage reports flow from seat owner to spend
  owner on request, within the triage SLA.
- **Decision → record:** whoever decides, the accountable owner signs, and
  the attestation ledger row is written the same day.
- **CSA → customer:** the CSA facilitates and recommends; every one of these
  roles is held by the customer. The module's blueprints become real only
  through the org owner's authorization — never through the CSA.
