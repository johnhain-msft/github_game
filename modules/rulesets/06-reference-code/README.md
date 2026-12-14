# Reference Code

Blueprint artifacts only — nothing here runs against a real org without placeholders replaced **and** typed confirmation **and** written owner approval (see `../05-prerequisites-and-assumptions.md`). Target a **disposable sandbox org**, never production.

| File                        | What it is                                                                                                                                                                                                                        |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `repo-ruleset-main.json`    | Repository-scope branch ruleset payload — the module's Default baseline (D1, D2, D5, D6) plus the common Adaptable rules, for `POST /repos/{owner}/{repo}/rulesets`.                                                              |
| `org-ruleset-baseline.json` | Organization-scope floor targeting repos by name pattern, with a break-glass bypass actor example, for `POST /orgs/{org}/rulesets`.                                                                                               |
| `create-ruleset.sh`         | Applies one of the JSON payloads via `gh api`. Gated: prints the target, requires typing the org name to proceed.                                                                                                                 |
| `verify-protections.sh`     | Snapshots **effective** rules for a branch before and after a change and diffs them; runs the behavioral push/PR test list from `../14-verification.md`. Read-only except for the optional simulated-push probe, and still gated. |
| `ruleset.tf`                | Terraform equivalent (`integrations/github` provider, `github_repository_ruleset`) — the recommended end-state so rulesets are themselves PR-reviewed.                                                                            |
| `CODEOWNERS.example`        | Starter CODEOWNERS showing path-to-team mapping for D3.                                                                                                                                                                           |

Payload shapes, endpoints, and the Terraform schema were verified against vendor docs on 2026-12-14 (`../15-maintenance-and-sources.md`). Re-verify before reuse.
