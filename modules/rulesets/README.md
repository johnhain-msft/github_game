# Repository Rulesets — Golden Path Enablement Module

A reusable, field-ready module for guiding a customer from "our default branch is unprotected" to "we have owned, verified, documented branch protections via GitHub Repository Rulesets." It covers review requirements before merge, enterprise/organization/repository policy layering, migration from classic branch protection, bypass and exception governance, and verification of effective protections.

> **Blueprint, not deployment.** Everything in this module — every recommendation, script, payload, and Terraform example — is a **blueprint** pending explicit authorization from the customer's own resource owners. Nothing here authorizes a change. Recommendations are tagged **Default** (reusable baseline) or **Adaptable** (organization-specific choice); neither tag means "apply without asking." Scripts in `06-reference-code/` are placeholder-only, gated behind typed confirmation, and intended for disposable sandbox organizations.

## Who picks this up

A Cloud Solution Architect (CSA) delivering a governance engagement who did **not** author this module. You should be able to run a decision session, the hands-on lab, and a verification pass from this folder alone.

## How to deliver it

1. **Prepare (60–90 min).** Read `01` → `05` in order. Skim `09` (pitfalls) — these are the questions customers actually ask.
2. **Rehearse the lab.** Run Track A of `07-sandbox-lab.md` yourself: `npm install && npm run dev` at the repo root, play the Governance Gauntlet. Zero accounts, zero AI, fully client-side.
3. **Run the decision session.** Use `04-decision-framework.md` with the customer's platform, security, and engineering owners. Record every decision with owner, rationale, and review date (`10-roles-and-ownership.md` has the register template).
4. **Run the lab with the customer.** Track A for intuition; Track B (disposable sandbox org, explicit approval) for the real API surface.
5. **Hand over.** `12-customer-safe-summary.md` is shareable as-is. `13` is the gate; `14` is how the customer proves the controls work, before and after.

## Deliverable map

| #   | Deliverable                                 | File                                  |
| --- | ------------------------------------------- | ------------------------------------- |
| 1   | Module overview & reuse instructions        | `README.md` (this file)               |
| 2   | Purpose and audience                        | `01-purpose-and-audience.md`          |
| 3   | Supported decisions (Default vs Adaptable)  | `02-supported-decisions.md`           |
| 4   | Reference architecture (diagrammed)         | `03-reference-architecture.md`        |
| 5   | Decision framework                          | `04-decision-framework.md`            |
| 6   | Prerequisites and assumptions               | `05-prerequisites-and-assumptions.md` |
| 7   | Reference code & IaC                        | `06-reference-code/`                  |
| 8   | Sandbox lab (game + real-org tracks)        | `07-sandbox-lab.md`                   |
| 9   | Synthetic scenario (Northwind Works)        | `08-synthetic-scenario.md`            |
| 10  | Pitfalls and anti-patterns                  | `09-pitfalls-and-anti-patterns.md`    |
| 11  | Roles and ownership                         | `10-roles-and-ownership.md`           |
| 12  | Security and governance (bypass/exceptions) | `11-security-and-governance.md`       |
| 13  | Customer-safe summary                       | `12-customer-safe-summary.md`         |
| 14  | Readiness checklist                         | `13-readiness-checklist.md`           |
| 15  | Verification method (before/after)          | `14-verification.md`                  |
| 16  | Maintenance and sources                     | `15-maintenance-and-sources.md`       |

## Conventions

- **Default** = a reusable baseline that fits most organizations; the trade-off of adopting it is stated where it is tagged.
- **Adaptable** = a choice the customer must make; the module states the options and trade-offs, never a universal "correct" answer.
- All sample data is synthetic. The worked scenario uses the fictional company **Northwind Works** (`northwind-works`); the in-game lab uses the fictional org `coop` and repo `dockyard`.
- All reference code uses `YOUR-ORG` / `YOUR-REPO` / `YOUR-ENTERPRISE` placeholders and refuses to run without typed confirmation.

## Keeping it current

API endpoints, payload shapes, and Terraform schemas were verified against vendor docs on the date recorded in `15-maintenance-and-sources.md`. Re-verify them there before each engagement — rulesets are an actively evolving surface.
