# 03 — Reference Architecture

Copilot governance is a control loop, not a configuration. Policy flows down
(enterprise → organization → seat); evidence flows back up (usage, spend,
seat activity); a scheduled review checkpoint closes the loop and is the only
place policy changes originate. The second diagram shows the one path that
must exist **before** it is ever needed: what happens when a budget threshold
fires.

## Governance control loop

```mermaid
flowchart TD
  EP["Enterprise policy layer<br/>(feature/model enablement,<br/>public-code matching ceiling)"] --> OP["Organization policy<br/>(enablement scope, public-code<br/>setting, content exclusions)"]
  OP --> SA["Seat assignment<br/>(named seats via teams,<br/>seat owner holds the pen)"]
  SA --> DEV["Developers<br/>(responsible-use note<br/>received before activation)"]
  DEV --> TEL["Usage & spend telemetry<br/>(seats + last activity,<br/>metrics reports, billing usage,<br/>premium requests / AI credits)"]
  TEL --> RC{"Governance review checkpoint<br/>(monthly, then quarterly)"}
  RC -->|"policy adjustments"| OP
  RC -->|"seat reclamation w/ notice"| SA
  RC -->|"attestation ledger update"| AL["Attestation ledger<br/>(owner-signed evidence)"]
```

## Budget threshold escalation path

```mermaid
sequenceDiagram
  participant M as Budget monitor<br/>(Budgets API / scheduled check)
  participant SO as Spend owner
  participant PL as Platform lead (seat owner)
  participant GR as Governance review
  M->>SO: Threshold alert (50/75/90%)
  SO->>SO: Triage within 2 business days:<br/>real usage growth, or anomaly?
  SO->>PL: Request premium-request/seat breakdown<br/>(usage-report.sh, seat-report.sh)
  PL-->>SO: Per-user / per-model usage evidence
  alt Anomaly or runaway usage
    SO->>GR: Convene out-of-cycle review
    GR-->>SO: Decision: cap overage, adjust policy,<br/>or coach outlier teams
  else Expected growth
    SO->>GR: Note for next scheduled review<br/>(budget re-baseline proposal)
  end
  SO->>SO: Record decision + evidence link<br/>in attestation ledger
```

The escalation path is a **Default** in shape (alert → named spend owner →
triage → evidence pull → decision → ledger entry) and **Adaptable** in its
numbers (thresholds, triage SLA, who convenes the review).

## Evidence plane: the API surfaces this module uses

All endpoint paths verified against docs.github.com on 2026-12-14 (sources
and churn history in `15-maintenance-and-sources.md`). Note the two distinct
path prefixes: Copilot seat/metrics endpoints live under `/orgs/{org}/…`,
while enhanced-billing endpoints use the literal `/organizations/{org}/…`.

| Question                                     | Endpoint                                                                                                                                                                                                                        | Notes                                                                                                                                           |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Policy state (partial)                       | `GET /orgs/{org}/copilot/billing`                                                                                                                                                                                               | Returns `seat_management_setting`, `public_code_suggestions`, seat breakdown. Many feature/model toggles are UI-only — not in any REST payload. |
| Who holds a seat; is it used?                | `GET /orgs/{org}/copilot/billing/seats`                                                                                                                                                                                         | Per seat: `assignee`, `created_at`, `last_activity_at`, `last_activity_editor`, `pending_cancellation_date`, `plan_type`, `assigning_team`.     |
| One user's seat detail                       | `GET /orgs/{org}/members/{username}/copilot`                                                                                                                                                                                    |                                                                                                                                                 |
| Usage/engagement metrics                     | `GET /orgs/{org}/copilot/metrics/reports/organization-28-day/latest` (+ `organization-1-day`, `users-1-day`, `users-28-day/latest`, `repos-1-day`, `user-teams-1-day`; enterprise variants under `/enterprises/{enterprise}/…`) | Returns signed `download_links` to NDJSON reports. Replaced the GA `/copilot/metrics` endpoint, which sunset 2026-04-02.                        |
| Spend, itemized                              | `GET /organizations/{org}/settings/billing/usage`                                                                                                                                                                               | `usageItems[]`: `product`, `sku`, `quantity`, `unitType`, `pricePerUnit`, `grossAmount`, `discountAmount`, `netAmount`.                         |
| Premium request consumption                  | `GET /organizations/{org}/settings/billing/premium_request/usage`                                                                                                                                                               | Filters: `year`, `month`, `day`, `user`, `model`, `product`.                                                                                    |
| AI-credit consumption (post-transition orgs) | `GET /organizations/{org}/settings/billing/ai_credit/usage`                                                                                                                                                                     | Token-level fields (`tokenInput`, `tokenOutput`, …). Check which billing model the org is on.                                                   |
| Budgets and thresholds                       | `GET/POST /organizations/{org}/settings/billing/budgets`, `GET/PATCH/DELETE …/budgets/{budget_id}`                                                                                                                              | Enhanced billing platform orgs only.                                                                                                            |

What the API **cannot** show — acceptable-use communication actually sent,
training completed, counsel sign-off on D2, UI-only policy screenshots being
current — is owner-attestation territory, handled in `14-verification.md`.
