# Readiness Checklist

Gate the engagement on these. Any unchecked box in a section means that phase is not done — do not paper over it in the summary. "Owner approval" always means the customer's resource owner, in writing, outside the terminal.

## Before the engagement (CSA prep)

- [ ] Read `01`–`05` and `09`; rehearsed Track A of the lab (`07`) end to end.
- [ ] Re-verified endpoints/payloads/Terraform schema per `15` (or confirmed verification date is < 90 days old).
- [ ] Confirmed customer plan supports the intended scopes (org rulesets? enterprise? evaluate mode?) per `05`.
- [ ] GHES engagement? Version-specific docs re-check done.

## Decision session (`04`)

- [ ] Forcing function written down verbatim.
- [ ] Repo tiers drawn by the customer's risk owners, not by the CSA.
- [ ] Every decision row has: choice, Default/Adaptable tag, owner (name + role), verbatim rationale, review date.
- [ ] Bypass grants (if any) each have mode, expiry, approver, and review cadence (`11`).
- [ ] Classic branch protection inventory exists; migration order agreed (D11).
- [ ] Communication plan for teams losing direct-push exists (D1/P9).

## Sandbox lab (`07`)

- [ ] Track A played with the customer (Gatehouse + Rubber Stamp + The Unreviewed).
- [ ] Disposable sandbox org exists; written owner approval for Track B on file.
- [ ] `gh auth status` shows sandbox identity only — no production credentials in the session.
- [ ] Track B steps 1–7 completed; evidence files captured.
- [ ] Teardown done (ruleset/repo/org deleted).

## Verification (`14`)

- [ ] BEFORE snapshot captured prior to any change.
- [ ] AFTER snapshot captured; diff shows exactly the intended rules and nothing else.
- [ ] Behavioral probes all passed and were witnessed: direct push rejected, force push rejected, unapproved PR blocked, approved PR merged.
- [ ] Classic-protection snapshot checked (coexistence state known, not assumed).
- [ ] Bypass demonstration (if in scope) found in the audit trail.

## Handoff

- [ ] Decision record + ownership register delivered to the customer (their property).
- [ ] Evidence pack attached to the decision record.
- [ ] `12-customer-safe-summary.md` shared with stakeholders.
- [ ] First bypass review and first control review dates are in the owners' calendars.
- [ ] CSA holds no customer credentials, no production access, and no customer data. Module folder still contains only synthetic examples.
