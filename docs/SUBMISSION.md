# GitHub Golden Path Workbench — submission description

> Paste-ready project description. Repo: `johnhain-msft/github_game`.

Finding a governance gap is only the beginning — a CSA still has to explain
the target state, help stakeholders decide, provide a safe place to
practice, name an accountable owner, and prove the change worked. The
**GitHub Golden Path Workbench** turns that into a reusable, maintainable
format — and makes the "safe place to practice" genuinely fun.

## What we built

**Two complete launch modules — Repository Rulesets and GitHub Copilot
Governance — in a self-contained module format (`modules/`), each shipping
all 16 required deliverables**: purpose & audience, supported decisions,
reference architecture diagrams, a decision framework that tags every
choice **Default** (reusable baseline) or **Adaptable** (customer-specific,
with trade-offs), prerequisites, reference code (gh CLI, REST payloads,
Terraform) with placeholder substitution and explicit approval gates,
hands-on sandbox labs, a synthetic scenario (Northwind Works), pitfalls &
anti-patterns, roles & ownership, security considerations, a customer-safe
summary, a readiness checklist, a before-and-after verification method, and
maintenance ownership with cited sources.

**A module contract linter in CI** (`test/modules.test.ts`): every module
is automatically validated against the 16-deliverable contract — including
default-vs-adaptable tagging, placeholder and approval-gate checks on every
executable sample, and no-customer-data guardrails. Adding a third module
touches one folder and one list entry; the engine never changes.

**The Governance Gauntlet — the hands-on lab surface**: "Push to Start," a
zero-backend, zero-account, 100% client-side 8-bit adventure where the
combat is a real terminal. Deterministic simulated backends (a GitVM, a
GitHub/Enterprise sim with org policies, audit log, webhooks, seats, and a
queryable `gh api`, plus Actions and Copilot sims) teach the full
curriculum with **zero risk to real orgs and no AI required**. The rulesets
module's labs cover review requirements, CODEOWNERS, classic-vs-ruleset
coexistence traps, and **time-boxed bypass actors with written rationale**;
the Copilot module's labs cover policy-first rollout, named seats, **budget
thresholds with a named spend owner and escalation**, and an **Owner
Attestation Ledger** for evidence no API can collect. Where the simulation
simplifies, a dim `(sim)` line names the real-world path.

**A deterministic Action Plan exporter**: every cleared lab saves a graded
trophy with its full command transcript; one click exports a
**Governance Action Plan** — sandbox-verified commands with `YOUR-ORG` /
`YOUR-REPO` placeholders applied, a before/after verification checklist,
and an ownership block (accountable owner, next step, review date) —
clearly marked _blueprint, not deployment_.

## Guardrails, by design

No universal "correct" configuration (every control is Default vs
Adaptable with trade-offs) · no customer data (synthetic fixtures only,
CI-enforced) · no AI required for the core journey (the governance
curriculum is fully deterministic) · sandbox & explicit approval first
(the browser lab needs no credentials; real scripts require typed
confirmation) · blueprint ≠ deployed, recommend ≠ authorize (stamped on
every export and module README).

## Success criteria, demonstrated

A CSA who didn't author a module can run a decision session from the
decision framework, deliver the lab from a clean `npm run dev`, and walk
out with an owner, next step, and verification method from the exporter.
Both launch modules pass 100% of the completeness gate. The third-module
test is proven: the game itself added four districts and three simulated
backends without touching the engine — the module contract works the same
way.

## Judge quickstart

```sh
npm install
npm test        # 16-deliverable contract + 240+ sim/content tests
npm run dev     # the Governance Gauntlet (no accounts, no AI needed)
```

Start at `modules/README.md` for the module schema; each module's
`README.md` maps its files to the 16 deliverables.
