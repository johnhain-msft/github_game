# Synthetic Scenario — Northwind Works

**All data in this scenario is fictional.** Northwind Works, its people, incident, and repositories exist only to make the module concrete. Use it to rehearse a delivery or as an anonymized stand-in when a customer example would be inappropriate.

## The company

Northwind Works is a mid-size platform-engineering organization (~340 engineers) running a single GitHub org, slug **`northwind-works`**, on GitHub Enterprise Cloud. No enterprise-level rulesets exist; a scattering of classic branch protection rules exists, configured years ago by people who have since left. There is no inventory of them.

## The incident (the forcing function, Step 1 of `04`)

On a Friday release day, a senior engineer force-pushed to `main` on **`nw-checkout`** (the payments/checkout service) to "clean up" a botched rebase, silently discarding 11 merged commits — including a fraud-rule fix that then had to be re-shipped under incident conditions. Root cause review found: no force-push block on `nw-checkout` (its classic rule covered a long-renamed branch), merges with zero reviews were routine, and three former contractors still had write access. The platform team was asked to make "this can't happen again" true — without freezing delivery.

## The cast

| Person                                 | Role                      | Owns (per `10`)                       |
| -------------------------------------- | ------------------------- | ------------------------------------- |
| Priya Nair (priya@northwind.example)   | Platform engineering lead | Rulesets, their decision record       |
| Marcus Webb (marcus@northwind.example) | Security lead             | Bypass list, exception review cadence |
| Tomoko Sato (tomoko@northwind.example) | EM, checkout              | `nw-checkout` CODEOWNERS hygiene      |
| Dev Patel (dev@northwind.example)      | CI owner                  | Required status-check contexts        |

## The decision session outcome (worked example of `04`)

Tiering: ~120 service repos = Baseline; 14 repos that page on-call = Elevated; `nw-checkout` and `nw-ledger` = Critical.

| Control                            | Choice                                                                  | Tag       | Owner  | Rationale                                                                    | Review       |
| ---------------------------------- | ----------------------------------------------------------------------- | --------- | ------ | ---------------------------------------------------------------------------- | ------------ |
| Org floor (D1, D5, D6, 1 approval) | Org ruleset, all `nw-*` repos                                           | Default   | Priya  | "The incident repo wasn't covered because coverage was per-repo and manual." | 2027-03-14   |
| Approvals on Critical (D2)         | 2                                                                       | Adaptable | Priya  | "Checkout outages are board-visible."                                        | 2027-03-14   |
| Code-owner review (D3)             | `nw-checkout` only, after CODEOWNERS refresh                            | Adaptable | Tomoko | "Only repo whose CODEOWNERS we trust today."                                 | 2027-03-14   |
| Status checks (D4)                 | `ci/nw-build` + `ci/nw-test`, non-strict                                | Adaptable | Dev    | "Strict mode later; merge queue not yet adopted."                            | 2027-06-14   |
| Rollout (D9)                       | Evaluate 2 weeks → active                                               | Default   | Priya  | "Insights showed 9 would-be blocks; all were bad habits, not workflows."     | —            |
| Bypass (D10)                       | One team `nw-release-captains`, `pull_request` mode, expires 2027-02-01 | Adaptable | Marcus | "Release hotfix path while merge queue lands; expiry forces the revisit."    | monthly      |
| Classic rules (D11)                | Inventory, then delete per-repo after ruleset active + verified         | Default   | Priya  | "Two repos were double-covered and nobody could say why merges blocked."     | at migration |

## Artifacts

The `06-reference-code/` payloads with placeholders filled: `YOUR-ORG` → `northwind-works`, `YOUR-REPO` → `nw-checkout`, check context → `ci/nw-build`. The org floor is `org-ruleset-baseline.json` with `repository_name.include: ["nw-*"]`, `exclude: ["nw-sandbox-*"]`. `nw-checkout` additionally gets a repo-scope ruleset raising approvals to 2 with `require_code_owner_review: true`.

## The verification story (per `14`)

Before/after effective-rules diffs for `nw-checkout@main` showed `non_fast_forward`, `deletion`, and `pull_request` (2 approvals, code-owner) appearing in the after snapshot; the replayed force-push was rejected; an unapproved PR could not merge; the one bypass use in the pilot window appeared in the audit review Marcus runs monthly. The evidence pack plus the decision record above constituted the handoff — Northwind's owners, not the CSA, flipped production org settings.
