# 06 — Reference Code

Read-only reporting and record-keeping artifacts for the Copilot governance
engagement. **Sandbox only until a customer owner approves otherwise in
writing.** Every script refuses to run until the operator types the target
org name, and every file ships with `YOUR-ORG` / `YOUR-ENTERPRISE`
placeholders — nothing here points at a real tenant out of the box.

| File                           | What it is                                                                                           |
| ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `copilot-policy-baseline.yaml` | The D1–D12 decision outcomes as a machine-readable baseline record                                   |
| `seat-report.sh`               | Seat assignments + last activity via the Copilot billing/seats API; flags dormancy                   |
| `usage-report.sh`              | Metrics reports API (28-day NDJSON links) + premium-request usage summary                            |
| `budget-alert-check.sh`        | Compares month-to-date metered spend against the decided threshold                                   |
| `budget-watch.yml`             | Scheduled GitHub Actions workflow version of the budget check; opens an issue when a threshold fires |
| `attestation-ledger.csv`       | The owner-attestation ledger template (control, owner, date, evidence link)                          |

Endpoint paths verified 2026-12-14 — see `../15-maintenance-and-sources.md`
before reusing; this API surface churns. Scripts require `gh` (authenticated)
and `jq`. All of them are read-only against the GitHub API; none of them
assign seats, change policy, or create budgets. Changing state is the
customer owner's job, done through their own change process.
