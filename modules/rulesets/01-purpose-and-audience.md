# Purpose and Audience

## Purpose

This module equips a CSA to help a customer **decide, pilot, and verify** GitHub Repository Rulesets as the mechanism for merge governance: review requirements before merge (required approvals, CODEOWNERS, required status checks), protection against destructive ref operations (force pushes, deletions), and a governed exception path (bypass actors).

The outcome of a delivery is not a deployed configuration. It is:

1. A **decision record** — every control chosen, tagged Default or Adaptable, with a named owner, a written rationale, and a review date.
2. A **verified pilot** in a disposable sandbox, with before/after evidence of effective protections.
3. A **blueprint** (JSON payloads, scripts, Terraform) the customer's own owners can authorize and apply.

## What this module covers

- Rulesets at **repository, organization, and enterprise scope**, how the layers stack, and which layer "wins" (they aggregate; the most restrictive rule applies).
- **Rulesets versus classic branch protection** — coexistence behavior, migration order, and the traps when both exist.
- **Bypass actors and exception governance** — named actors, written rationale, time-boxing, scheduled review, and auditing bypass usage.
- **Verification** — API diffing of effective rules before and after, plus behavioral tests (simulated pushes and PRs against the protected branch).

## What it deliberately does not cover

- Tag and push rulesets in depth (mentioned where relevant; the decision framework generalizes to them).
- GitHub Enterprise Server version differences (this module targets GitHub.com / Enterprise Cloud; flag GHES engagements for a docs re-check).
- Organization-wide security products (secret scanning, Dependabot policy) — separate modules.

## Audience

| Audience                                | How they use this module                                                   |
| --------------------------------------- | -------------------------------------------------------------------------- |
| **CSA (primary)**                       | Delivers the engagement end-to-end from this folder.                       |
| Customer platform engineering lead      | Co-owns the decision session; typically becomes the ruleset owner.         |
| Customer security lead                  | Owns bypass/exception governance and its review cadence.                   |
| Engineering managers / repo maintainers | Validate that defaults won't break daily workflow; own CODEOWNERS hygiene. |

Assumed CSA baseline: comfortable with `git`, the `gh` CLI, and reading REST/JSON; no prior rulesets expertise required — `03` and `09` carry that weight.
