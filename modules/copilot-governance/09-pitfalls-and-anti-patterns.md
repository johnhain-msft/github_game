# 09 — Pitfalls and Anti-Patterns

Field-observed failure modes, each with the countermeasure this module ships.
The first two are the ones that generate executive escalations.

## 1. The shadow rollout

Copilot enabled org-wide "to try it out", policy decided never. The bill
becomes the discovery mechanism. Countermeasure: D1 named seats + the
decision session happening **before** expansion — and the game's Boardroom
encounter exists precisely to make this failure memorable.

## 2. Budget alert with no written escalation path

A threshold fires; the alert lands in a shared inbox; three weeks of "whose
bill is this?" follow. Countermeasure: D6 names a spend owner (distinct from
the seat owner), D7 requires the escalation path written **before** any
threshold can fire, and `03` ships the path as a diagram with blanks for
real names.

## 3. Seat owner and spend owner assumed to be the same person

They can differ, and in most orgs they should: the person with the seat pen
rarely answers to finance. Leaving the distinction implicit means budget
alerts route to someone with no authority over money, or invoices route to
someone who can't see the roster. Countermeasure: `10-roles-and-ownership.md`
forces both names, plus a deputy for the spend owner.

## 4. Reclaiming dormant seats without notice

`last_activity_at` says 240 days; someone bulk-removes. One of those accounts
belonged to a person on parental leave, and the story that circulates is
"they deleted my access while I was out." Countermeasure: D10's
survey → written notice → reply window → remove-only-the-silent sequence (the
Seat Eater encounter, exactly).

## 5. Treating activity data as a performance metric

Per-user `last_activity_at` and per-user usage reports leak into management
dashboards as productivity scores. This poisons adoption and may violate the
customer's own works-council commitments. Countermeasure: D4's telemetry
statement says what reports are for; `usage-report.sh` warns about per-user
data handling in its banner.

## 6. Stale API scripts in front of the customer

The Copilot admin surface churned three times in two years: the beta
`/copilot/usage` endpoints (deprecated 2025-02), the GA `/copilot/metrics`
endpoint (sunset 2026-04-02), and the current metrics **reports** endpoints
with NDJSON download links. A script copied from a 2024 blog post 404s during
the demo. Countermeasure: verification dates on every endpoint in `03` and
`15`; re-verify quarterly.

## 7. Assuming the API can prove everything

Policy screenshots, acceptable-use notes, training completion, counsel
sign-offs — none of this is in any REST payload. Engagements that promise
"fully automated compliance evidence" quietly drop these controls.
Countermeasure: `14`'s explicit API-vs-attestation split and the ledger.

## 8. Overage surprise

Premium requests (or AI credits) billed silently past the included allowance
because overage defaulted on, or because the org migrated billing models
mid-quarter without anyone re-reading the invoice. Countermeasure: D8 Default
is overage **off** until a month of real data exists; `05` requires
identifying the billing model before quoting numbers.

## 9. The pilot that never ends

Ten seats, eighteen months, no exit criteria — governance theater.
Countermeasure: D9 phases carry named exit criteria and owners; the readiness
checklist (`13`) blocks expansion until they're met.

## 10. Presenting Defaults as "GitHub's recommendation" or universal truth

A Default in this module is a defensible baseline with a stated trade-off —
nothing more. Claiming universality destroys trust the first time a customer
finds a legitimate reason to deviate. Countermeasure: the tagging discipline
in `04`, and decision records that capture _why_ even when a Default is
adopted unchanged.
