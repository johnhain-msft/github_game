# Verification — Proving Effective Protections

A protection you have not watched reject something is a hope, not a control. Verification has two legs: **API diffing** (what the platform says is enforced, before and after) and **behavioral probes** (what actually happens when someone tries). Both run in the sandbox (`07`, Track B); the same method, run by the customer's own owners, later proves production.

## Leg 1 — before/after API diff

The source of truth is the **effective rules** endpoint, which returns the aggregation of every matching ruleset for one branch:

```bash
gh api -H "X-GitHub-Api-Version: 2022-11-28" \
  "/repos/YOUR-ORG/YOUR-REPO/rules/branches/main"
```

`06-reference-code/verify-protections.sh` wraps the full snapshot (run it with phase `before`, apply the change, run it with phase `after` — it diffs automatically). Each snapshot captures three views, because they can disagree:

| View                                | Endpoint                                               | Why it's needed                                                                                 |
| ----------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Effective rules for the branch      | `/repos/{owner}/{repo}/rules/branches/{branch}`        | The aggregated truth — what is actually enforced                                                |
| Ruleset inventory (incl. inherited) | `/repos/{owner}/{repo}/rulesets?includes_parents=true` | Which objects produce those rules, at which scope, in which enforcement state                   |
| Classic branch protection           | `/repos/{owner}/{repo}/branches/{branch}/protection`   | Invisible in the ruleset UI but still enforced; a 404 here is the _good_ outcome post-migration |

**Before:** capture all three _prior to any change_ — this is both your baseline and your rollback reference.
**After:** capture again, then read the diff critically: the after state must contain exactly the intended rules — nothing missing, and **nothing extra** (an unexpected extra rule usually means an org/enterprise ruleset or forgotten classic rule you didn't know about; see `09` P1).

The expected after-diff for the module's Default baseline: `deletion`, `non_fast_forward`, `pull_request` (with the decided approval count), and `required_status_checks` appearing for the target branch.

## Leg 2 — behavioral probes (simulated push / PR tests)

Run in the sandbox repo, after the ruleset is `active`. Each probe must be **seen to fail or succeed** and the terminal output filed in the evidence pack:

1. **Direct push rejected:** commit on a local `main`, `git push` → expect rejection citing the ruleset.
2. **Force push rejected:** `git push --force` → expect rejection from `non_fast_forward`. (This is the Northwind incident replayed on purpose — `08`.)
3. **Unapproved PR blocked:** open a PR, attempt merge with zero approvals → merge unavailable.
4. **Approved PR merges:** approval from a non-author (code owner, where D3 is on) → merge succeeds. Verifies the gate opens as designed — an over-tight gate is also a defect.
5. **Status-check gate** (where D4 is on): PR with the required context absent/red cannot merge; green → can.
6. **Bypass behaves as designed** (where D10 grants exist): a bypass-team member can merge via PR without approvals (in `pull_request` mode) but still **cannot** direct-push; the bypass event is then located in the audit log and reconciled per `11`.

## Evidence pack

The before/after JSON triplets, the diff output, terminal captures of each probe, and the audit-log extract for the bypass probe — attached to the decision record (`04` Step 4), with the snapshot dates. For production rollout, the customer's owners re-run both legs themselves; the CSA's sandbox evidence demonstrates the method, not the production state.
