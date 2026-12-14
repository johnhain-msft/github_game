# Security and Governance

The ruleset itself is the easy part; the governed hole in it — bypass actors and exceptions — is where engagements succeed or quietly fail. This file is the exception-governance blueprint plus the module's own security guardrails.

## Bypass actor governance

A bypass actor is a standing exemption from the control you just built. The REST shape (`actor_type`: `Team`, `Integration`, `User`, `RepositoryRole`, `OrganizationAdmin`, `DeployKey`; `bypass_mode`: `always` or `pull_request`) makes four governance properties possible — insist on all four:

1. **Named, narrow actors.** Grant to a specific `Team` or `Integration`, never to a whole `RepositoryRole` or `OrganizationAdmin` as a convenience. "Everyone who happens to be an admin may bypass" is not an exception policy; it is the absence of one (`09`, P5). **Default:** empty bypass list; at most one named break-glass team.
2. **Prefer `pull_request` mode over `always`.** PR-mode bypass still forces the change through a pull request — visible, diffable, revertable — and only waives the gates on it. Reserve `always` (direct-push bypass) for narrowly-scoped automation that demonstrably cannot work via PR, and write down why.
3. **Written rationale per grant.** Every bypass actor gets a row in the ownership register (`10`): who, why (verbatim), approved by whom, and the alternative that was rejected.
4. **Time-boxed by default.** Every grant carries an **expiry date** and a calendar entry to remove it. GitHub does not expire grants for you — the expiry is enforced by the review process, which is why it must be scheduled, owned (security lead, per `10`), and boring. An exception that has auto-renewed three times is a rule change wearing a disguise; promote it to a deliberate decision or remove it.

## Scheduled bypass review (the cadence that keeps the list honest)

**Default cadence:** monthly while rulesets are new, quarterly at steady state. **Adaptable:** regulated environments may need monthly forever. Each review answers, with evidence:

- **List drift:** does the current `bypass_actors` list (from `gh api` — see `14`) match the register? Anything unexplained is an incident, not a cleanup item.
- **Usage audit:** who actually exercised a bypass since last review? Pull the org audit log for ruleset-bypass events and reconcile each use against an incident/ticket reference. Zero recorded uses is also a finding — an unused grant is pure risk; remove it.
- **Expiries:** anything past expiry comes out now; anything near expiry gets a renew-or-remove decision with fresh rationale.

## Exception request flow (blueprint)

1. Requester opens a ticket: repo/pattern, actor, mode, duration, rationale, approver.
2. Security lead approves/denies; approval includes the expiry.
3. Platform applies the grant **via the IaC path** (below) — the grant itself is a PR.
4. Register updated in the same PR. 5. Expiry removal is a pre-created task, not a memory.

## Rulesets as code

**Default end-state:** ruleset definitions live in Terraform (`06-reference-code/ruleset.tf`) in a repo that is itself ruleset-protected. Changes to the controls then get the controls' own review treatment, the audit trail is git history plus PR approvals, and a bypass grant can never be a quiet UI click. Trade-off: UI edits now cause drift — pair with periodic `terraform plan` drift checks, and treat detected drift like list drift above. The ruleset history endpoints (`/rulesets/{id}/history`) provide the server-side change trail either way.

## Module self-governance (what keeps this module safe to reuse)

- **Blueprint boundary:** nothing here authorizes a change; owners do. Scripts refuse placeholder payloads, print their blast radius, and gate on typed org confirmation — seatbelts under the authorization, never instead of it (`09`, P10).
- **No customer data:** all examples synthetic (Northwind Works, `example.*` / `northwind.example` addresses); no tokens or credentials anywhere in the module — auth comes from the operator's own `gh auth` / `GITHUB_TOKEN` at runtime, in the sandbox.
- **Least privilege:** the CSA operates with sandbox-org rights only, never production admin (`05`).
- **Repo linter:** this repo's module contract test enforces the placeholder, approval-gate, no-secrets, and no-identifier rules mechanically on every change to this folder.
