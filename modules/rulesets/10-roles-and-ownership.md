# Roles and Ownership

Controls without owners rot (`09`, P11). This file provides the ownership model as an **Adaptable template** — the roles are placeholders for real names and the splits below are a starting shape, not an org chart mandate. Fill it during Step 4 of the decision session and keep it with the decision record.

## Control ownership table (adaptable template)

| Control area                                          | Accountable owner (Default shape)   | Consulted          | Cadence                                                                        |
| ----------------------------------------------------- | ----------------------------------- | ------------------ | ------------------------------------------------------------------------------ |
| Org/enterprise ruleset definitions (D1, D5, D6, D8)   | Platform engineering lead           | Security, EMs      | Review semi-annually; change via PR on the IaC repo                            |
| Repo-tier assignments (which repo is Critical)        | Engineering leadership / risk owner | Platform, Security | Review semi-annually                                                           |
| Bypass actor list and exception process (D10)         | **Security lead**                   | Platform           | **Scheduled bypass review; monthly during rollout, quarterly at steady state** |
| Bypass usage audit (who actually bypassed, when, why) | Security lead                       | Platform           | Same cadence as above; evidence per `11`                                       |
| CODEOWNERS accuracy per repo (D3 precondition)        | Repo maintainers / EM per repo      | Platform           | On team changes + quarterly sweep                                              |
| Required status-check contexts (D4)                   | CI/build owner                      | Platform           | On any CI pipeline rename — change-managed                                     |
| Classic-rule migration inventory (D11)                | Platform engineering lead           | Repo admins        | Until migration completes, then archived                                       |
| Enterprise layer (if used)                            | Enterprise owner                    | Org owners         | Annually, or on org onboarding                                                 |
| Decision record itself                                | Platform engineering lead           | All above          | Every control's own review date                                                |

Split rationale (why platform ≠ security): the team that _operates_ the gates should not also be the sole approver of _exceptions to_ the gates. Platform owns that rules exist and work; security owns that holes in them are rare, justified, and expiring. Small orgs may merge these — do it knowingly and write it down.

## Ownership register (one row per control — the handoff artifact)

| Control | Scope (org/repo/pattern) | Owner (name, role) | Rationale | Decided on | Last reviewed | Next review |
| ------- | ------------------------ | ------------------ | --------- | ---------- | ------------- | ----------- |
| —       | —                        | —                  | —         | —          | —             | —           |

Rules for the register:

1. **Owner is a person with a role, not a team alias alone** — aliases diffuse accountability; the role survives the person leaving.
2. **Rationale is written at decision time, verbatim from the room** (see `04` Step 4) — reconstructed rationale is fiction.
3. **Every row has a next-review date.** Bypass grants additionally carry an **expiry**, which is not the same thing: review asks "still right?"; expiry makes "nobody looked" fail safe.
4. Ruleset names should point back to this register (`09`, P9) so a blocked developer can find the why in one hop.
5. The register is customer property and lives with the decision record — in the customer's repo, ideally the same IaC repo that defines the rulesets, where changes to it get PR review too.
