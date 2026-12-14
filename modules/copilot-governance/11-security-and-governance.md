# 11 — Security and Governance

The security posture of the governance program itself: what data moves where,
who can see it, and how the module's own tooling avoids becoming the weakest
credential in the org.

## Data flows worth naming to the customer

- **Prompts and suggestions** flow between developer IDEs and GitHub's
  Copilot service under the plan's data terms. The D4 decision documents the
  retention posture in the customer's own words; the responsible-use note
  (D11) tells developers what must never enter a prompt (credentials,
  customer PII, embargoed material).
- **Usage and billing reports** (seats, metrics NDJSON, premium-request/
  AI-credit items) can contain **per-user data**. Handle report output under
  the customer's data policy: no unredacted pastes into tickets, decks, or
  chat; per-user views are for the seat owner's dormancy process and the
  spend owner's triage — not for performance management (pitfall 5 in `09`).
- **Content exclusions** (D4 Adaptable) keep named repos/paths out of Copilot
  context where regulation or contract demands; exclusions are a standing
  platform-lead maintenance item, reviewed at the governance checkpoint.

## Token hygiene for the reference scripts

- Use a **fine-grained PAT** with read-only organization billing/membership
  permissions; never a classic org-admin token. Shortest workable expiry;
  stored in a secret manager or (for `budget-watch.yml`) a repo/environment
  secret — never in a file, never in this module.
- The scripts are read-only by construction and print a banner saying so;
  they additionally refuse to run until the operator types the org name
  (`read -r` confirmation). This is defense against habit, not malice: the
  gate exists so nobody runs a customer org name on autopilot.
- Rotate the report token when the person operating it changes; the token is
  role equipment, not personal property.

## Governance of the governance

- **Exceptions:** any deviation from a signed decision record is an
  exception with a named accountable owner, a written rationale, an expiry
  date, and a row in the attestation ledger. Exceptions that outlive two
  review cycles become agenda items: either the decision changes or the
  exception dies.
- **Audit trail:** GitHub's org audit log covers seat and policy change
  events on the platform side; the decision records and attestation ledger
  cover the human side. Verification (`14`) stitches the two together.
- **Review checkpoint (D12):** the scheduled review is the only forum that
  changes policy. Drift found between reviews gets an out-of-cycle review,
  not a quiet fix — quiet fixes are how the next shadow rollout starts.
- **Blueprint boundary:** nothing in this module authorizes action. The CSA
  recommends; the customer's org owner authorizes; the ledger records. Any
  artifact here that appears to "do" something (the Actions workflow, the
  scripts) observes and notifies only.
