# 12 — Customer-Safe Summary: Copilot Governance Blueprint

_This one-pager is written to be handed to the customer as-is. It contains no
CSA-internal material and no customer data._

## What this engagement produces

A governed GitHub Copilot rollout, decided by your owners and executed by
your teams. Concretely: twelve signed decision records, a reference
architecture for the governance loop, a budget with alert thresholds and a
**written escalation path that exists before any alert can fire**, a phased
rollout plan with named owners and exit criteria, and an attestation ledger
that records the evidence no API can produce.

## What gets decided (and by whom)

- **Policy posture** — who gets Copilot (named seats by default), whether
  suggestions matching public code are blocked, which features and models are
  enabled, and how telemetry/retention is communicated to developers. Owner:
  your security lead, authorized by your org owner.
- **People** — one named **seat owner** who assigns access, and one named
  **spend owner** who answers for the bill. These can be different people,
  and usually are; both are named, with a deputy for spend.
- **Money** — a monthly budget with a 50/75/90% alert ladder, overage
  disabled until a month of real usage has been reviewed, and an escalation
  path with your people's names in it.
- **Motion** — pilot → expansion → org-wide, each phase with exit criteria;
  dormant seats reclaimed only after written notice and a reply window;
  governance reviewed monthly at first, then quarterly.

## What the engagement explicitly does not do

- It does not change your systems. Every recommendation is a **blueprint
  pending your owner's authorization** — your administrators execute changes
  through your change process.
- It does not prescribe a universal "correct" configuration. Defaults are
  reusable baselines with stated trade-offs; organization-specific choices
  are decided in the session, by you.
- It does not provide legal advice; intellectual-property and data-retention
  positions are flagged for your counsel.

## How you'll know it worked

Before/after evidence for every machine-verifiable control (policy state,
seat roster, usage, spend) captured via GitHub's APIs, and a signed owner
attestation for everything the APIs cannot see (acceptable-use communication
sent, training completed, exception sign-offs) — kept in a ledger your
governance review walks every cycle.

## Included hands-on enablement

A sandbox lab with two tracks: a browser-based simulation (the Governance
Gauntlet — no accounts, no cost, nothing touches your tenant) for the whole
rollout team, and an API lab against a disposable sandbox organization for
the people who will operate the reports.
