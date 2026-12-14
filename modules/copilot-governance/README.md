# GitHub Copilot Governance — Golden Path Module

A reusable enablement module for Cloud Solution Architects (CSAs) delivering a
**GitHub Copilot rollout governance** engagement on GitHub Enterprise Cloud.
It packages the decision framework, reference architecture, sandbox lab,
verification method, and reference automation a CSA needs to take a customer
from "someone quietly enabled Copilot for everyone" to a governed, phased,
budget-aware rollout with named owners.

> **Blueprint, not deployment.** Everything in this module is a **blueprint**
> pending customer owner authorization. Recommendations never authorize.
> No file here changes a customer system; the scripts in `06-reference-code/`
> are read-only reporting tools, placeholder-scrubbed, and gated behind
> explicit typed confirmation — and even those are for **disposable sandbox
> orgs only** until a customer owner approves a production run in writing.

## Who picks this up

A CSA who has never met the module's author. You should be able to run a
customer decision session, the hands-on lab, and a verification pass from this
folder alone. Start with `01-purpose-and-audience.md`, then read in numeric
order; the files are sequenced the way an engagement actually runs.

## How to deliver it

1. **Prepare (before the engagement):** read `01`–`05`. Re-verify the API
   surfaces against the sources in `15-maintenance-and-sources.md` — the
   Copilot admin APIs have churned repeatedly and this module records
   verification dates for every endpoint it uses.
2. **Discovery + decision session (half day):** run `04-decision-framework.md`
   against the catalog in `02-supported-decisions.md`. Every choice is tagged
   **Default** (reusable baseline) or **Adaptable** (organization-specific)
   with the trade-off stated. Capture outcomes as decision records.
3. **Hands-on lab:** run `07-sandbox-lab.md`. Track A is the in-game
   Governance Gauntlet (zero accounts, zero cost, fully client-side). Track B
   exercises the real APIs against a disposable sandbox org.
4. **Readiness + verification:** walk `13-readiness-checklist.md`, then use
   `14-verification.md` to capture before/after evidence and collect owner
   attestations for everything the API cannot prove.
5. **Hand over:** `12-customer-safe-summary.md` is the only file written to be
   left with the customer as-is; everything else is CSA working material.

## Deliverable map

| #   | File                                  | Deliverable                                                    |
| --- | ------------------------------------- | -------------------------------------------------------------- |
| 1   | `README.md`                           | Module overview, delivery instructions, this map               |
| 2   | `01-purpose-and-audience.md`          | Purpose, audience, scope boundaries                            |
| 3   | `02-supported-decisions.md`           | Decision catalog (Default vs Adaptable, trade-offs)            |
| 4   | `03-reference-architecture.md`        | Governance reference architecture + diagrams                   |
| 5   | `04-decision-framework.md`            | How to run the decision session; decision records              |
| 6   | `05-prerequisites-and-assumptions.md` | What must be true before delivery                              |
| 7   | `06-reference-code/`                  | Policy baseline, seat/usage/budget scripts, attestation ledger |
| 8   | `07-sandbox-lab.md`                   | Two-track lab: in-game Governance Gauntlet + sandbox org       |
| 9   | `08-synthetic-scenario.md`            | Northwind Works synthetic rollout scenario                     |
| 10  | `09-pitfalls-and-anti-patterns.md`    | Field-observed failure modes                                   |
| 11  | `10-roles-and-ownership.md`           | Seat vs spend ownership; phased rollout RACI                   |
| 12  | `11-security-and-governance.md`       | Data posture, token hygiene, audit, exceptions                 |
| 13  | `12-customer-safe-summary.md`         | Customer-facing one-pager                                      |
| 14  | `13-readiness-checklist.md`           | Actionable go/no-go checklist                                  |
| 15  | `14-verification.md`                  | Before/after evidence + owner attestation split                |
| 16  | `15-maintenance-and-sources.md`       | Verified sources, churn log, upkeep cadence                    |

## Ground rules baked into every file

- Nothing is a universal "correct" configuration. Defaults are starting
  points with stated trade-offs, adapted in the decision session.
- All sample data is synthetic (fictional **Northwind Works**, org slug
  `northwind-works`; the in-game lab uses the fictional org `coop`).
- All scripts use `YOUR-ORG` / `YOUR-ENTERPRISE` placeholders and refuse to
  run until the operator types the target org name to confirm approval.
- No customer identifiers, no secrets, no real email addresses — synthetic
  addresses only (for example `spend-owner@northwind.example`).
