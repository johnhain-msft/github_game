# Pitfalls and Anti-Patterns

Field-observed failure modes, ordered roughly by how often they burn an engagement. Each entry: the trap, why it happens, and the move.

## P1. Running classic branch protection and rulesets together indefinitely

When both exist on the same branch, **both are enforced**: the effective protection is the union of rules, and where they configure the same rule differently the most restrictive version wins. The trap is operational, not mechanical — **classic rules are invisible in the ruleset UI**, so admins stare at a ruleset that says "1 approval" while merges demand 2, and "fix" the wrong object. Move: treat coexistence as a migration window with an end date (D11): inventory classic rules first, bring the ruleset to active, verify effective rules via API (`14`), then delete the classic rule. Never delete classic first — that opens an unprotected gap.

## P2. Flipping straight to `active` without an evaluate pass

Day-one blocks land on workflows nobody mentioned in the session (release bots pushing tags, docs teams merging without CI). Move: D9 — `evaluate` first where the plan/scope supports it, review insights, then activate. If evaluate isn't available at that scope, pilot on low-traffic repos first.

## P3. Broad patterns + restrictive rules (`~ALL` foot-gun)

A `creation`/`update`/`pull_request` rule on `~ALL` refs blocks pushing feature branches at all. Move: restrictive rules on narrow patterns (`~DEFAULT_BRANCH`, `release/*`); keep `~ALL` for cheap universal rules only, if at all.

## P4. Required status check contexts that drift

CI job renamed → the old context never reports → every PR permanently blocked (or worse: a check that silently stopped existing still "passes" because it was never required). Also: unpinned contexts can be satisfied by any app that reports the right name — pin `integration_id`. Move: D4 ownership (`10` gives contexts a named owner), and make check renames a change-managed event.

## P5. Bypass sprawl

`OrganizationAdmin` with `bypass_mode: always` "temporarily, for the migration" is the control deleting itself. Each grant accretes; nobody remembers why. Move: `11` in full — named actors, PR-only mode, written rationale, expiry, scheduled review, usage audit. If the bypass list is growing, the rules are wrong or the culture is; find out which.

## P6. Enabling code-owner review against stale CODEOWNERS

Deleted teams or catch-all owners turn D3 into either unmergeable PRs or a meaningless gate. Move: CODEOWNERS hygiene (owner in `10`, starter in `06-reference-code/CODEOWNERS.example`) is a precondition, not a follow-up.

## P7. Strictness dials flipped all at once

`strict_required_status_checks_policy` + `require_last_push_approval` + `dismiss_stale_reviews_on_push` together on a busy repo can make merging practically impossible (every base update re-runs CI; every nit-fix push resets approval). Move: add dials one at a time, measure merge latency, keep the decision record honest about why each is on.

## P8. Requiring signatures before keys exist

`required_signatures` with no signing rollout strands every contributor instantly. Move: D7 ordering — key distribution and verification first, rule second, evaluate in between.

## P9. Org/enterprise rulesets landing unannounced

Mechanically fine (aggregation is by design — see `03`); organizationally a trust fire: repo teams discover blocks with no visible cause at repo scope. Move: D8's communication plan; the ruleset _name_ should say who owns it and where to read why (e.g. `platform-baseline — see go/ruleset-record`).

## P10. Treating the sandbox gate as the authorization

The `read -r` confirmation in the scripts proves the operator is awake. It does not substitute for the resource owner's written approval, and this module's recommendations never authorize anything. Move: `05`'s approval prerequisite is binary — no approval, no call.

## P11. No owner, no review date — rule rot

A ruleset nobody owns drifts from reality until an incident (or an auditor) finds it. This is the force-push incident's quieter sibling. Move: every control in the decision record carries owner + rationale + review date (`04` Step 4); `13` refuses handoff without them.

## P12. Confusing "most restrictive wins" with "repo teams can opt out"

Teams sometimes create a repo-level ruleset expecting it to _relax_ the org floor. It cannot — aggregation only tightens (`03`). Exceptions go through conditions or governed bypass actors, visibly. Move: say this in the decision session before the first team tries it.
