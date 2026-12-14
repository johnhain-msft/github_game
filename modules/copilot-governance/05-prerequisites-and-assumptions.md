# 05 — Prerequisites and Assumptions

What must be true before a CSA schedules the decision session or the lab.
Verify each item; where an item fails, the module tells you what degrades.

## Customer-side prerequisites

- **GitHub Enterprise Cloud** with a Copilot Business or Copilot Enterprise
  plan (existing or planned). This module assumes GEC; GHES is out of scope.
- **Enhanced billing platform** enabled for the org/enterprise. The billing
  usage, premium-request/AI-credit, and Budgets endpoints in
  `06-reference-code/` exist only on the enhanced platform. If the customer
  is not on it, Track B of the lab shrinks to the seats and metrics scripts.
- **Decision-makers available:** an org (or enterprise) owner, a security
  lead, a person who can accept spend accountability, and at least one
  engineering lead. Without the owner in the room, the session produces
  drafts, not decisions — reschedule rather than pretend.
- **Billing model identified:** premium-request allowances vs AI-credit
  metering (orgs have been migrating since mid-2026). Ask billing/finance
  which model the org is on before quoting any numbers from `08`.
- **A disposable sandbox org** for lab Track B, plus written approval from
  its owner before any script runs against it. No sandbox org → Track B is
  demo-only (CSA screen-shares against their own sandbox) and Track A (the
  in-game Governance Gauntlet) carries the hands-on portion alone.

## CSA-side prerequisites

- `gh` CLI installed and authenticated (`gh auth status`) with scopes
  sufficient for read-only org billing queries: classic-PAT scope
  `manage_billing:copilot` or `read:org` for the seats endpoints; org-owner
  or billing-manager grade access for the enhanced-billing endpoints. Use a
  fine-grained token with the shortest workable expiry (see `11`).
- `jq` installed (the reference scripts parse JSON with it).
- Node.js 20+ and `npm` for lab Track A (`npm install && npm run dev` in the
  Push to Start repo — fully client-side, no accounts, no AI backend).
- The CSA has re-verified endpoint paths against
  `15-maintenance-and-sources.md` within the last quarter. The Copilot admin
  API surface has churned three times in two years; stale scripts fail
  confusingly in front of customers.

## Assumptions this module makes

- Seat counts in examples assume per-seat pricing with a metered premium
  component; all figures in `08-synthetic-scenario.md` are synthetic and
  dated, and must be re-priced from current GitHub list pricing at delivery.
- The customer wants named-seat governance. A customer who has already
  consciously chosen org-wide enablement can still use D2–D4, D6–D8, and
  D10–D12, but D1/D5 sections of the session become a revisit, not a setup.
- English-language artifacts; translate the responsible-use note (D11) into
  whatever the engineering org actually reads.
- Nothing here constitutes legal advice; D2 and D4 have explicit counsel
  dependencies that remain the customer's to resolve.
