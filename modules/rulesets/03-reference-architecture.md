# Reference Architecture

Two views: how ruleset scopes **compose into effective protections**, and how the composed rules **gate a merge**.

## Scope layering and aggregation

Rulesets can exist at three scopes. All rulesets whose conditions match a given branch are evaluated **together**: rules aggregate, and if the same rule is configured differently in several matching rulesets, the **most restrictive version applies**. Classic branch protection rules, if still present, are enforced **alongside** rulesets the same way — they join the aggregation but do not appear in the ruleset UI.

```mermaid
flowchart TD
    E["Enterprise ruleset<br/>scope: YOUR-ENTERPRISE<br/>conditions: org + repo targeting"]
    O["Organization ruleset<br/>scope: YOUR-ORG<br/>conditions: repo name / id / property + ref"]
    R["Repository ruleset<br/>scope: YOUR-REPO<br/>conditions: ref pattern (~DEFAULT_BRANCH)"]
    C["Classic branch protection<br/>(legacy — invisible in ruleset UI)"]

    E --> AGG
    O --> AGG
    R --> AGG
    C -. "still enforced while it exists" .-> AGG

    AGG{"Aggregation<br/>union of all matching rules<br/>most restrictive wins"}
    AGG --> EFF["EFFECTIVE RULES for refs/heads/main<br/>read them: GET /repos/{owner}/{repo}/rules/branches/{branch}"]

    BYP["Bypass actors<br/>named Team / Integration / Role<br/>mode: pull_request or always"]
    BYP -. "exempts a named actor<br/>from a specific ruleset" .-> AGG
```

Consequences worth stating in the room:

- A repository ruleset can **tighten** an org baseline (e.g. raise approvals 1 → 2) but can never loosen it.
- "Loosening" is only possible via **conditions** (a ruleset that doesn't match the repo/branch) or **bypass actors** (a named exemption) — both are visible, auditable choices, not silent overrides.
- Deleting a classic rule does not touch rulesets, and vice versa. During migration both contribute to the effective set — verify with the effective-rules endpoint, not by eyeballing either UI.

## The PR merge gate

With the module's **Default** baseline (1 approval, code-owner review where CODEOWNERS is sound, required status checks, force-push and deletion blocks):

```mermaid
flowchart TD
    DEV["Developer pushes branch,<br/>opens PR against main"] --> GATE{"Ruleset gate on refs/heads/main"}
    DIRECT["Direct push to main"] -->|"blocked: PR required"| REJ["Rejected"]
    FORCE["Force push to main"] -->|"blocked: non_fast_forward"| REJ

    GATE --> A{"required approvals met?<br/>(pull_request rule)"}
    A -- no --> WAIT["Merge blocked —<br/>review required"]
    A -- yes --> B{"code owner approved?<br/>(CODEOWNERS paths)"}
    B -- no --> WAIT
    B -- yes --> S{"required status checks green?<br/>(context + integration_id)"}
    S -- no --> WAIT
    S -- yes --> MERGE["Merge allowed"]

    BG["Bypass actor (break-glass)"] -. "pull_request mode:<br/>may bypass via PR, logged" .-> MERGE
```

## API surface (verified 2026-12-14; see `15` for sources)

| Scope               | Endpoints                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Repository          | `GET/POST /repos/{owner}/{repo}/rulesets` · `GET/PUT/DELETE /repos/{owner}/{repo}/rulesets/{ruleset_id}` · `GET …/rulesets/{ruleset_id}/history` |
| **Effective rules** | `GET /repos/{owner}/{repo}/rules/branches/{branch}` — the aggregated, active rules for one branch; the verification source of truth (`14`)       |
| Organization        | `GET/POST /orgs/{org}/rulesets` · `GET/PUT/DELETE /orgs/{org}/rulesets/{ruleset_id}`                                                             |
| Enterprise          | `POST /enterprises/{enterprise}/rulesets` · `GET/PUT/DELETE /enterprises/{enterprise}/rulesets/{ruleset_id}` · history endpoints                 |

Payload skeleton (full, runnable examples in `06-reference-code/`): `name`, `target` (`branch`/`tag`/`push`), `enforcement` (`disabled`/`evaluate`/`active`), `bypass_actors[]` (`actor_id`, `actor_type`, `bypass_mode`), `conditions.ref_name.include/exclude` (accepts `~DEFAULT_BRANCH`, `~ALL`), `rules[]` of typed objects (`pull_request`, `required_status_checks`, `non_fast_forward`, `deletion`, …). Org/enterprise rulesets add repository- and organization-targeting conditions.
