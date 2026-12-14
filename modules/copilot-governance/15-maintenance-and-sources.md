# 15 — Maintenance and Sources

The Copilot admin API surface is the fastest-churning part of this module.
Every endpoint named anywhere in these files was verified against the sources
below on **2026-12-14**. Re-verify **quarterly**, and always before a
delivery — a 404 in front of the customer costs more than the ten minutes of
checking.

## Verified sources (as of 2026-12-14)

| Topic                                                                                                                                                                                                                                                                                       | Source                                                                                               | Verified   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------- |
| Seat management endpoints (`/orgs/{org}/copilot/billing`, `…/billing/seats`, `selected_users`/`selected_teams`, `/orgs/{org}/members/{username}/copilot`; per-seat fields incl. `last_activity_at`; scopes `manage_billing:copilot` / `read:org`; API version header `2026-03-10`)          | https://docs.github.com/en/rest/copilot/copilot-user-management                                      | 2026-12-14 |
| Metrics **reports** endpoints (`/orgs/{org}/copilot/metrics/reports/organization-1-day`, `organization-28-day/latest`, `users-1-day`, `users-28-day/latest`, `repos-1-day`, `user-teams-1-day`; enterprise variants; signed NDJSON `download_links`; data from 2025-10-10, ~1 year history) | https://docs.github.com/en/rest/copilot/copilot-metrics                                              | 2026-12-14 |
| Billing usage report, usage summary, premium-request usage (`/organizations/{org}/settings/billing/usage`, `…/usage/summary`, `…/premium_request/usage`), AI-credit usage (`…/ai_credit/usage`) — note the literal `/organizations/` prefix                                                 | https://docs.github.com/en/rest/billing/usage                                                        | 2026-12-14 |
| Budgets API (`/organizations/{org}/settings/billing/budgets`, `…/budgets/{budget_id}`)                                                                                                                                                                                                      | https://docs.github.com/en/rest/billing/enhanced-billing                                             | 2026-12-14 |
| Beta `/copilot/usage` endpoint deprecation (Feb 2025)                                                                                                                                                                                                                                       | https://github.blog/changelog/2025-02-21-deprecation-of-beta-github-copilot-usage-api-endpoint/      | 2026-12-14 |
| Legacy metrics APIs closing down — GA `/copilot/metrics` sunset 2026-04-02; user-level engagement APIs sunset 2026-03-02                                                                                                                                                                    | https://github.com/orgs/community/discussions/191907                                                 | 2026-12-14 |
| Premium requests analytics + API GA                                                                                                                                                                                                                                                         | https://github.blog/changelog/2025-09-30-premium-requests-analytics-page-is-now-generally-available/ | 2026-12-14 |
| Pricing figures used in `08` (Business $19/user/mo; 300 premium requests/user/mo; $0.04 overage) and the transition of Business/Enterprise toward AI-credit metering beginning June 2026                                                                                                    | GitHub public pricing + changelog, cross-checked via web search                                      | 2026-12-14 |

## Churn log (why re-verification is non-negotiable)

- **2025-02** — beta `/orgs/{org}/copilot/usage` endpoints deprecated.
- **2025-09-30** — premium-request analytics page and usage API reach GA.
- **2025-10-10** — earliest data served by the metrics _reports_ endpoints.
- **2026-03-02 / 2026-04-02** — user-level engagement APIs, then the GA
  `/copilot/metrics` endpoint, sunset. The reports endpoints in this module
  are their replacement.
- **2026-06** — Business/Enterprise billing begins transitioning from
  per-seat + premium-request allowances to AI-credit metering; both the
  `premium_request` and `ai_credit` usage endpoints exist during the
  transition. Always ask which model the org is on (`05`).

## Maintenance procedure

1. Quarterly (or pre-delivery): fetch the four docs.github.com pages above;
   diff endpoint paths and payload fields against `03` and the scripts in
   `06-reference-code/`; update verification dates here.
2. Run the three `.sh` scripts against a CSA-owned sandbox org (approval
   gate included) and fix any 404/shape breaks before they reach a customer.
3. Re-check pricing and allowance numbers before reusing `08`'s arithmetic.
4. Check the Push to Start repo's Spire encounters (`s-copilotgov`,
   `s-dormant` in `src/game/worlds/spire.ts`) still match the Track A
   write-up in `07` — the game evolves too.
5. Record every maintenance pass as a dated entry appended below.

## Maintenance log

- **2026-12-14** — module authored; all endpoints and figures verified as
  listed above.
