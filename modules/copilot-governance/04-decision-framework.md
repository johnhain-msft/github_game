# 04 — Decision Framework

How to run the decision session that turns the catalog in
`02-supported-decisions.md` into signed decision records. Budget: half a day
with the roles from `10-roles-and-ownership.md` in the room. The CSA
facilitates and recommends; the customer owner decides. **A recommendation in
this module never authorizes anything** — a decision exists only when its
record names an accountable owner and that owner has signed it.

## Tagging discipline

- **Default** — a baseline this module proposes unchanged at every customer.
  Propose it, state its trade-off, and move on unless someone objects. If the
  room adopts a Default silently, record it anyway — silence is not evidence.
- **Adaptable** — a choice that is legitimately different per organization.
  Never present an Adaptable item as settled practice; present the options
  and their trade-offs and make the room pick. If you catch yourself saying
  "the correct setting is…" about an Adaptable item, stop — there isn't one.

## Session running order

Sequence matters: later decisions inherit earlier ones.

1. **Posture first (D2, D3, D4):** public-code matching, feature/model
   enablement, telemetry/retention stance. Security lead leads; counsel
   dependency for D2 is flagged, not resolved, in the room.
2. **People second (D1, D5, D6, D11):** enablement scope, who assigns seats,
   who answers for the bill, and the responsible-use note. Do not leave this
   block until **both** a seat owner and a spend owner are named people — not
   teams, not "TBD".
3. **Money third (D7, D8):** budget amount, thresholds, overage behavior, and
   the escalation path from `03-reference-architecture.md` with real names in
   the boxes. The escalation path must be written **before** any threshold can
   fire — writing it during an overspend is the anti-pattern this module
   exists to prevent.
4. **Motion last (D9, D10, D12):** phases with exit criteria, dormancy
   policy, review cadence and standing agenda.

## Decision record template

One record per decision, kept in the customer's repo of record:

```text
Decision:        D7 — Budget and alert thresholds
Status:          Decided (blueprint — pending owner execution)
Tag:             Default shape, Adaptable numbers
Choice:          $4,500/month org budget; alerts 50/75/90%; alert-only (no hard stop)
Trade-off accepted: alert-only protects developer flow; requires spend-owner
                 response SLA of 2 business days, which we accept.
Accountable owner: Spend owner (see roles doc)
Decided on:      <date>   Review by: <next governance review>
Evidence plan:   Budgets API state (API) + escalation-path doc merged (attestation)
Owner sign-off:  ____________________
```

## Worked example (Northwind Works, D2)

The room proposes allowing public-code matching because "the duplication
detector exists". The CSA's job is not to argue — it is to restate the
trade-off (**Default** is Blocked; Allowed moves the IP burden onto a review
process and a counsel sign-off that becomes attestation evidence), name the
owner who would sign that record (security lead plus counsel), and let them
decide with the cost visible. Northwind kept the Default; the record says why.

## Outputs

- Twelve decision records (D1–D12), each tagged, owned, and signed.
- The escalation path document with named people.
- An initialized attestation ledger (`06-reference-code/attestation-ledger.csv`)
  seeded with one row per decision whose evidence is attestation-based.
