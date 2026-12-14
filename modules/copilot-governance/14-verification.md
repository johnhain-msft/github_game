# 14 — Verification

How to prove the governed state exists — not that a meeting happened. The
method is **before/after evidence** for everything the API can see, plus a
signed **owner attestation** for everything it cannot. Keeping those two
evidence classes separate is the point of this file: an engagement that
blurs them either over-claims (calling an unverifiable control "verified")
or under-collects (skipping controls the API can't reach).

## Before/after method

1. **Before:** capture the baseline **before** any change is authorized.
   Customer-executed (or customer-witnessed) API snapshots, saved with
   timestamps: `GET /orgs/{org}/copilot/billing` (policy state + seat
   summary), the full seats list, current budgets, and month-to-date usage.
2. **Change:** the customer owner authorizes and their admins execute — the
   CSA never does. (Blueprint boundary, restated on purpose.)
3. **After:** re-run the identical snapshots **after** execution. Diff before
   vs after; every diff line must trace to a signed decision record, and
   every decision record with an API-visible effect must appear in the diff.
   A diff with no record is drift; a record with no diff is an unexecuted
   decision — both go on the next review's agenda.

## Evidence class 1 — what the API can collect

| Control                                      | Evidence source                                                                                    |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Enablement scope (D1/D5)                     | `GET /orgs/{org}/copilot/billing` → `seat_management_setting`                                      |
| Public-code posture (D2)                     | same endpoint → `public_code_suggestions`                                                          |
| Seat roster + activity (D10)                 | `GET /orgs/{org}/copilot/billing/seats` (per-seat `last_activity_at`, `pending_cancellation_date`) |
| Usage/engagement (D12)                       | `GET /orgs/{org}/copilot/metrics/reports/organization-28-day/latest` and sibling reports           |
| Spend, itemized (D7)                         | `GET /organizations/{org}/settings/billing/usage`                                                  |
| Premium-request / AI-credit consumption (D8) | `…/settings/billing/premium_request/usage` or `…/ai_credit/usage`                                  |
| Budget + thresholds exist (D7)               | `GET /organizations/{org}/settings/billing/budgets`                                                |

## Evidence class 2 — what requires a signed Owner Attestation

No REST payload will ever show these. The accountable owner **attests** in
writing, with a link to the artifact:

- **Acceptable-use communication sent** (D11) — the note itself plus the
  recipient list or acknowledgment export.
- **Training completion** (D11) — completion export for the cohort.
- **Exception sign-off** — rationale, owner, expiry for any deviation from a
  signed decision record.
- **UI-only policy state** (D3) — feature/model enablement screenshot, dated,
  re-attested each review cycle.
- **Counsel sign-off** (D2, when deviating from Blocked) and the telemetry/
  retention statement being published (D4).
- **The escalation path existing before any threshold fired** (D7) — merge
  date of the path document.

## Attestation Ledger template

Working copy: `06-reference-code/attestation-ledger.csv`. Markdown form:

| Control                                       | Owner             | Date       | Evidence link                        |
| --------------------------------------------- | ----------------- | ---------- | ------------------------------------ |
| D11 responsible-use note sent to pilot cohort | Platform lead     | YYYY-MM-DD | link to note + acknowledgment export |
| D11 training completion (pilot)               | Engineering lead  | YYYY-MM-DD | link to completion export            |
| D3 feature/model screenshot current           | Org owner         | YYYY-MM-DD | link to dated screenshot             |
| D7 escalation path written before first alert | Spend owner       | YYYY-MM-DD | link to merged doc                   |
| Exception EX-001 (describe)                   | Accountable owner | YYYY-MM-DD | link to rationale + expiry           |

An attestation is a signature, not a checkbox: the named owner signs the row,
and re-attests on the cadence the decision record sets. Rows older than their
re-attestation window are findings, raised at the governance review.
