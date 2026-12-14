# Golden Path Workbench — enablement modules

This folder is the **reusable enablement layer** of the GitHub Golden Path:
each governance domain is a self-contained module that a Cloud Solution
Architect who never met the author can pick up and deliver — explain the
target state, facilitate explicit customer decisions, run a safe hands-on
lab, produce an action plan with an accountable owner, and verify the
outcome.

Everything in here is a **blueprint, not a deployment**: modules recommend;
only a named customer owner authorizes.

## The module contract (16 deliverables)

Every `modules/<id>/` folder ships the full surface, one file per
deliverable, enforced by the module linter (`test/modules.test.ts`):

| #   | Deliverable                     | File                                  |
| --- | ------------------------------- | ------------------------------------- |
| 1   | Purpose and target audience     | `01-purpose-and-audience.md`          |
| 2   | Supported customer decisions    | `02-supported-decisions.md`           |
| 3   | Reference architecture diagram  | `03-reference-architecture.md`        |
| 4   | Decision framework              | `04-decision-framework.md`            |
| 5   | Prerequisites and assumptions   | `05-prerequisites-and-assumptions.md` |
| 6   | Reference code / IaC            | `06-reference-code/`                  |
| 7   | Hands-on sandbox lab            | `07-sandbox-lab.md` (→ the game)      |
| 8   | Synthetic scenario and data     | `08-synthetic-scenario.md`            |
| 9   | Pitfalls and anti-patterns      | `09-pitfalls-and-anti-patterns.md`    |
| 10  | Roles and operational ownership | `10-roles-and-ownership.md`           |
| 11  | Security and governance         | `11-security-and-governance.md`       |
| 12  | Customer-safe summary           | `12-customer-safe-summary.md`         |
| 13  | Readiness checklist             | `13-readiness-checklist.md`           |
| 14  | Before-and-after verification   | `14-verification.md`                  |
| 15  | Maintenance owner and sources   | `15-maintenance-and-sources.md`       |
| 16  | README with setup and reuse     | `README.md`                           |

## What the linter enforces

`npm test` runs the contract over every module listed in
`test/modules.test.ts`:

- all 16 deliverables present, titled, and substantive
- every decision tagged **Default** (reusable baseline) or **Adaptable**
  (organization-specific choice) — no universal "correct" configuration
- a rendered mermaid diagram in the reference architecture
- reference code uses `YOUR-ORG` / `YOUR-REPO` / `YOUR-ENTERPRISE`
  placeholders; every shell script gates execution behind an explicit typed
  confirmation (sandbox + approval first)
- the sandbox lab points at the in-game Governance Gauntlet
- verification covers **before and after** state; Copilot governance must
  separate API-collectible evidence from **owner attestation**
- guardrails: no secrets, no customer identifiers, synthetic emails only

## The lab surface

The hands-on lab is the game in this repo — a zero-backend, zero-account,
100% client-side simulator (`npm run dev`). No AI is required for the
governance curriculum (Acts I–II). Cleared labs export a **Governance
Action Plan** (trophy shelf → EXPORT ACTION PLAN): sandbox-verified
commands with placeholders applied, a before/after verification checklist,
and an ownership block (accountable owner, next step, review date).

## Adding a third module (no engine changes)

1. `mkdir modules/<new-id>` and write the 16 deliverables per the table.
2. Add `"<new-id>"` to `MODULES` in `test/modules.test.ts`.
3. `npm test` — the contract tells you exactly what's missing.
4. Optional: add game encounters for the domain under `src/game/worlds/`
   (content files only — the registry and engine stay untouched).

Launch modules: [`rulesets/`](rulesets/) ·
[`copilot-governance/`](copilot-governance/)
