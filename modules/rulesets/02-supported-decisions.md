# Supported Decisions

Every decision this module can facilitate, tagged **Default** (reusable baseline — adopt unless the customer has a reason not to, trade-off stated) or **Adaptable** (organization-specific — the module provides options and trade-offs, not an answer). No tag authorizes a change; see the README guardrail.

## D1. Protect the default branch with a branch ruleset

**Default.** Create a branch-target ruleset covering `~DEFAULT_BRANCH` in every production repository.
Trade-off: direct pushes to the default branch stop working for everyone, including admins without a bypass grant. Teams that hot-push to main must move to PRs — plan the communication.

## D2. Required approving reviews before merge

**Default:** `required_approving_review_count: 1` via the `pull_request` rule.
**Adaptable:** the count per repository tier (see `04`): 2 for critical repos is common; 0 (PR required, approval not) is a legitimate stepping stone for teams new to PRs.
Trade-off: each increment adds merge latency and reviewer load; too high a count in a small team produces rubber-stamping, not safety.

## D3. Require code-owner review

**Adaptable.** `require_code_owner_review: true` is high-value **only** where CODEOWNERS files are accurate and maintained. Enabling it against stale CODEOWNERS creates unmergeable PRs (owning team deleted) or meaningless gates (catch-all owners).
Default _precondition_: adopt CODEOWNERS hygiene first (`10` assigns an owner); then enable per-repo.

## D4. Required status checks

**Adaptable.** The `required_status_checks` rule needs the customer's actual CI check contexts — there is no universal set. Decide per repo: which contexts, whether `strict_required_status_checks_policy` (branch must be up to date with the base before merging) is worth the rebase/merge churn on busy repos, and pin `integration_id` so a rogue app cannot spoof a context name.
Trade-off of strict mode: stronger guarantee the tested state is the merged state, at the cost of re-running CI after every base-branch update (a merge queue mitigates this at scale).

## D5. Block force pushes

**Default:** `non_fast_forward` rule on. This is the control that would have prevented the classic "rewrote main" incident, and it has near-zero workflow cost on a PR-based flow.
Trade-off: history rewrites on the protected branch become impossible without a bypass — which is the point; genuine rewrites become governed break-glass events.

## D6. Block branch deletion

**Default:** `deletion` rule on for the default branch pattern. Trade-off: effectively none for a default branch; keep it **off** for broad patterns covering short-lived branches, or cleanup breaks.

## D7. Restrict creations / updates / linear history / signed commits

**Adaptable.**

- `creation` / `update` restrictions: useful for release-branch patterns managed by automation only; harmful if applied to `~ALL` (blocks normal work).
- `required_linear_history`: a style/tooling choice (forces squash or rebase merges); pairs with `allowed_merge_methods`.
- `required_signatures`: only after a signing-key rollout exists; enabling it first strands every unsigned contributor.

## D8. Where to place each rule: repository, organization, or enterprise scope

**Adaptable, with a Default shape.** Rules from all scopes **aggregate**; where the same rule differs, the **most restrictive version applies** — so a lower scope can tighten but never loosen an upper one.
Default shape: organization-level ruleset for the floor (D1, D5, D6 + 1 approval) targeted by repository name or custom property; repository-level rulesets to tighten critical repos (D2=2, D3, D4). Enterprise scope only where multiple orgs must share a floor and an enterprise owner exists to own it.
Trade-off: the higher the scope, the cheaper the consistency and the blunter the instrument — exceptions get harder, and repo teams lose visibility into "why is this blocked" unless you communicate.

## D9. Enforcement rollout: evaluate → active

**Default:** create new rulesets in `evaluate` enforcement, watch rule insights for would-have-blocked events, then flip to `active`. Note: evaluate mode is a paid-plan feature and is not available for every target/scope combination — verify availability on the customer's plan (`05`).
Trade-off: evaluate adds days to rollout; skipping it converts your unknowns into developer-facing blocks on day one.

## D10. Bypass actors

**Default:** an empty bypass list, plus at most one break-glass grant: a named team, `bypass_mode: "pull_request"` (bypass only via a PR, never for direct pushes) — not `always`, and not the `OrganizationAdmin` role wholesale.
**Adaptable:** which team, whether specific integrations (e.g. a release bot as an `Integration` actor) get grants, and the exception/time-boxing process — governed in `11-security-and-governance.md`.
Trade-off: every bypass grant is a hole in the control you just built; the governance cost of each grant (rationale, expiry, review) is deliberate friction.

## D11. Migration from classic branch protection

**Default:** migrate to rulesets; do not run both long-term. While both exist on the same branch they are **both enforced** (union of rules, most restrictive wins), and classic rules are invisible in the ruleset UI — a documented confusion source (`09`, P1).
**Adaptable:** migration order and window per repo. Safe order: create the equivalent ruleset (evaluate → active), verify effective rules via API (`14`), _then_ delete the classic rule — never delete first.

## Out-of-scope decisions this module will not make

Team structure, which repos are "critical" (the customer's risk owners decide using `04`'s tiering questions), and anything requiring production changes — blueprint only.
