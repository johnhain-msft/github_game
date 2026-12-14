# Decision Framework

A 60–90 minute facilitated session that converts `02-supported-decisions.md` into a signed decision record. Required in the room: platform engineering lead, security lead, at least one engineering manager who ships daily. The CSA facilitates; **the customer decides**. Recommendations in this module never authorize anything — every row of the output record names a customer owner who does.

## Step 1 — Establish the forcing function (10 min)

Ask, in order:

1. What incident or audit finding brought us here? (Write it down verbatim — it becomes the rationale for the Default floor.)
2. What is merged into your default branches today without review? Who can force-push?
3. Do classic branch protection rules exist? Where? Who owns them? (If "we don't know" — that is finding #1; D11 applies.)

## Step 2 — Tier the repositories (15 min)

Tiering is **Adaptable** — the customer's risk owners draw the lines. A reusable three-tier shape:

| Tier                 | Test question                                              | Typical controls                                                               |
| -------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Baseline (all repos) | "Is it a production repo at all?"                          | D1, D5, D6, 1 approval (D2 **Default**)                                        |
| Elevated             | "Does a bad merge page someone?"                           | + required status checks (D4), CODEOWNERS review where hygiene exists (D3)     |
| Critical             | "Does a bad merge make the news or the regulator's inbox?" | + 2 approvals, strict status checks, consider linear history / signatures (D7) |

## Step 3 — Walk the decision table (30 min)

For each row: present the **Default**, state its trade-off, ask "does this break anything you do on purpose?", record the choice. Where tagged **Adaptable**, present options and force a named owner to pick — do not let "we'll decide later" leave the room without an owner and a date.

| #     | Decision (from `02`)                          | Tag                                    | Prompt for the room                                                                                    |
| ----- | --------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| D1    | Ruleset on default branch                     | **Default**                            | Any team that pushes straight to main today? Name them; plan their migration.                          |
| D2    | Approval count per tier                       | **Default** 1 / **Adaptable** per tier | Review capacity: who reviews, within what SLA?                                                         |
| D3    | Code-owner review                             | **Adaptable**                          | Is CODEOWNERS accurate anywhere today? Who will own its hygiene (see `10`)?                            |
| D4    | Required status checks                        | **Adaptable**                          | Which CI contexts are stable enough to make blocking? Strict up-to-date mode: worth the churn?         |
| D5/D6 | Force-push / deletion blocks                  | **Default**                            | Who force-pushed last, and why? That "why" becomes a break-glass case, not a standing hole.            |
| D7    | Linear history / signatures / creation limits | **Adaptable**                          | Merge-style preference; signing-key rollout status.                                                    |
| D8    | Scope placement                               | **Adaptable**                          | Who may own an org-level ruleset? Does an enterprise owner exist, and do multiple orgs need one floor? |
| D9    | Evaluate-first rollout                        | **Default**                            | Plan check: is evaluate mode available at this scope on your plan? How long will you watch insights?   |
| D10   | Bypass actors                                 | **Default** empty + break-glass        | Who is on the break-glass team? Expiry date? Review cadence (see `11`)?                                |
| D11   | Classic migration                             | **Default** migrate                    | Inventory first; per-repo order: ruleset evaluate → active → verify (`14`) → delete classic.           |

## Step 4 — Record it (15 min)

One row per decision. This table _is_ the engagement artifact; `14`'s evidence pack attaches to it.

| Control                           | Choice | Tag       | Owner (name, role) | Rationale (verbatim from the room) | Decided | Review date |
| --------------------------------- | ------ | --------- | ------------------ | ---------------------------------- | ------- | ----------- |
| e.g. D2 approvals, payments repos | 2      | Adaptable | —                  | —                                  | —       | —           |

Rules for the record:

- **Every control has an owner, a rationale, and a review date.** An unowned control is scheduled rot (`09`, P12).
- Review dates: 90 days for first-time controls, 6–12 months once stable. Bypass grants always get an expiry, not just a review (see `11`).
- The record is customer property. The CSA leaves with the sanitized summary (`12`), not the record.

## Step 5 — Close the loop

Agree the pilot plan: which sandbox org (Track B prerequisites in `07`), who authorizes the pilot API calls, and the verification evidence the owners want to see before any production rollout is even scheduled. Everything downstream of this session remains a blueprint until those owners say otherwise.
