# Customer-Safe Summary — GitHub Repository Rulesets

_This one-pager is safe to share with customer stakeholders as-is. It contains no internal tooling detail, no customer data, and no commitments._

## What this engagement covers

GitHub Repository Rulesets are GitHub's current mechanism for protecting important branches: requiring pull-request reviews before merge (including code-owner review and passing CI checks), and blocking destructive operations such as force pushes and branch deletions. Rulesets can be defined per repository, per organization, or enterprise-wide; the layers combine, and the most restrictive rule applies — so an organization-level baseline cannot be silently weakened by an individual repository.

## What we will do together

1. **Decide** — a facilitated working session where your platform, security, and engineering leads choose the controls. Our recommendations come tagged as either a reusable **default** or an **organization-specific choice**, always with the trade-off stated. There is no universal "correct" configuration; there is the configuration your owners choose and can defend.
2. **Record** — every control gets a named owner, a written rationale, and a review date. Exceptions (bypass permissions) are named, justified, time-boxed, and scheduled for review.
3. **Pilot** — hands-on, first in a browser-based training sandbox (no accounts or data involved), then in a disposable sandbox organization you provide, with your owner's approval before any change.
4. **Verify** — we prove the protections work with before/after comparisons of the effective rules and live tests: a direct push is rejected, a force push is rejected, an unapproved pull request cannot merge, an approved one can.

## What we will not do

- We do not change anything in your production environment. Every artifact we produce is a **blueprint**; applying it is a decision for — and an action by — your own resource owners.
- We do not hold or request production administrative access.
- We do not take customer data into our materials; all examples are synthetic.

## What you have at the end

A signed decision record with ownership and review dates; verified, reusable configuration blueprints (API payloads and Terraform); an evidence pack showing the controls working in the sandbox; and a governance routine for exceptions that keeps the protections meaningful after we leave.
