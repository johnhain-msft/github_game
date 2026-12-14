# Prerequisites and Assumptions

## Plan and licensing

| Capability                                        | Requires                                                    | Note                                                                                                                |
| ------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Repo/org rulesets on **public** repos             | Broadly available                                           | Verify current plan matrix at engagement time (`15`).                                                               |
| Rulesets on **private** repos; org-level rulesets | GitHub Team or Enterprise plan                              | Confirmed against vendor docs 2026-12-14.                                                                           |
| **Enterprise-level** rulesets                     | GitHub Enterprise (Cloud)                                   | Created by enterprise owners; REST under `/enterprises/{enterprise}/rulesets`.                                      |
| `evaluate` enforcement ("rule insights" dry-run)  | Paid-plan feature; **not available for every target/scope** | Verify availability for the customer's plan and the specific scope before promising an evaluate-first rollout (D9). |

GHES engagements: endpoint and feature availability differ by version — re-verify every claim in `03` against the customer's GHES version docs before the session.

## Access and permissions

- **Repository rulesets**: repository admin (or a role with ruleset management permission).
- **Organization rulesets**: organization owner (or a custom role granted ruleset management).
- **Enterprise rulesets**: enterprise owner.
- `gh` CLI authenticated as a user with the above on the **sandbox** org only. The CSA must never hold, borrow, or be granted production-org admin for this engagement — that is the guardrail, not an inconvenience.

## Tooling

- A current `gh` CLI (`gh --version`, then `gh auth status`) with scopes sufficient for repo administration on the sandbox org.
- `jq` and `diff` for the verification scripts in `06-reference-code/`.
- Terraform ≥ 1.5 with the `integrations/github` provider if the customer wants the IaC path (recommended end-state; see `11`).
- Node.js 18+ to run the Track A game lab (`07`).

## Customer-side prerequisites

- A **disposable sandbox organization** for Track B. Not a production org with a "test" repo in it — a separate org that can be deleted afterwards.
- Written (email/ticket) approval from the sandbox org's owner before any state-changing API call. The scripts gate on typed confirmation, but the authorization must exist outside the terminal.
- An inventory of existing classic branch protection rules (D11) — `gh api repos/{owner}/{repo}/branches/{branch}/protection` per protected branch, or an export from the org.
- CODEOWNERS status per candidate repo, if D3 is in scope.

## Assumptions this module makes

1. PR-based workflow is the target state; teams pushing directly to default branches will migrate (D1's communication cost is real and is the customer's to plan).
2. CI exists and emits stable check contexts if D4 is in scope; flaky checks become flaky merges.
3. The customer owns the decision record and all credentials; the CSA facilitates and verifies, holding production access to nothing.
4. All examples here are synthetic (Northwind Works, `YOUR-ORG` placeholders); nothing in this folder contains or should ever contain customer identifiers.

If an assumption fails, stop and renegotiate scope — do not improvise around a missing sandbox org or absent owner approval.
