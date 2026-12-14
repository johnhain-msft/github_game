# Maintenance and Sources

Rulesets are an actively evolving GitHub surface — new rule types appear regularly (the repo-rules API already lists rule types that did not exist a year ago). Treat this module's technical claims as **perishable** and this file as its freshness label.

## Verified sources

All endpoint paths, payload shapes, aggregation semantics, and the Terraform schema in this module were verified against the following on **2026-12-14**:

| Claim area                                                                                                                                                                                                           | Source                                                                                                                                           | Verified   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| Repo ruleset endpoints, create payload (`name`/`target`/`enforcement`/`bypass_actors`/`conditions`/`rules`), rule types and `pull_request`/`required_status_checks` parameters, effective-rules endpoint             | docs.github.com — REST API: Repository rules (`/en/rest/repos/rules`, API version 2022-11-28)                                                    | 2026-12-14 |
| Org ruleset endpoints and repo-targeting conditions (name / id / property)                                                                                                                                           | docs.github.com — REST API: Organization rules (`/en/rest/orgs/rules`)                                                                           | 2026-12-14 |
| Enterprise ruleset endpoints (`/enterprises/{enterprise}/rulesets`) and org+repo targeting conditions                                                                                                                | docs.github.com — Enterprise Cloud REST API: enterprise rules (`/en/enterprise-cloud@latest/rest/enterprise-admin/rules`)                        | 2026-12-14 |
| Layering/aggregation ("rules … are aggregated", "most restrictive version … applies") and classic coexistence ("work alongside each other, and all applicable rules are enforced"); Team/Enterprise plan requirement | docs.github.com — About rulesets (`/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets`)        | 2026-12-14 |
| Evaluate mode semantics and scope limits                                                                                                                                                                             | docs.github.com — Enterprise Cloud rulesets docs (creating/managing rulesets pages)                                                              | 2026-12-14 |
| `github_repository_ruleset` schema (args, `conditions`, `bypass_actors`, `rules` incl. `pull_request` and `required_status_checks` sub-blocks)                                                                       | registry.terraform.io — integrations/github provider, `repository_ruleset` resource (provider repo docs, `docs/resources/repository_ruleset.md`) | 2026-12-14 |

## Re-verification protocol (before each engagement)

1. If the table above is **older than 90 days**, re-check every row before customer contact; otherwise spot-check the repo-rules REST page for new rule types and changed parameters.
2. Always re-check: plan entitlements (`05` matrix — pricing/packaging moves faster than APIs), evaluate-mode availability for the scopes you intend to demo, and the Terraform provider changelog if pinning a new major version.
3. GHES engagement: substitute the customer's `enterprise-server@<version>` docs for every row — feature gaps between GHES versions are large.
4. Update the Verified column dates **only after actually re-reading the source**, then update this file in the same PR as any content change it caused.

## Module maintenance

- **Owner:** the module maintainer listed in the repo (hackathon: the authoring team). Changes via PR; the repo's module-contract linter (`test/modules.test.ts`) mechanically enforces structure, placeholders, approval gates, and the no-customer-data rules.
- **Change triggers:** GitHub changelog entries on rulesets; provider major releases; any delivery where a CSA hit a doc gap (file an issue, cite the engagement anonymously).
- **Known watch items (as of 2026-12-14):** growing rule-type list (merge queue, file-path/size restrictions, code-scanning and Copilot-review rules) not yet covered by `02`'s decision set; `bypass_mode: "exempt"` appears in current API docs alongside `always`/`pull_request` — fold into `11` guidance once semantics are confirmed in the field.
- The in-game lab references (`07`) point at `src/game/worlds/foundry.ts` and `src/game/worlds/octotower.ts` — re-grep those files after game content changes, especially the Gatehouse bypass-exception objectives added 2026-12-14.
