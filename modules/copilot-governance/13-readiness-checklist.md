# 13 — Readiness Checklist

Go/no-go gates for each stage of the engagement. An unchecked box in a gate
blocks that gate — the honest move is to reschedule, not to pencil-whip it.

## Before the decision session

- [ ] Org/enterprise owner confirmed in the room (not a delegate without
      signing authority)
- [ ] Security lead, spend-accountable person, and at least one engineering
      lead confirmed
- [ ] Billing model identified: premium-request allowances or AI-credit
      metering (`05`)
- [ ] Enhanced billing platform status known (affects budgets + usage APIs)
- [ ] CSA has re-verified API endpoints against `15` within the last quarter
- [ ] Current Copilot state snapshot captured (the "before" of `14`):
      `GET /orgs/{org}/copilot/billing` output saved, customer-executed or
      customer-witnessed

## Before the pilot starts

- [ ] All twelve decision records (D1–D12) signed by their accountable owners
- [ ] Seat owner AND spend owner are named individuals; spend deputy named
- [ ] Budget created with the 50/75/90 alert ladder (or the adapted ladder
      from the D7 record), **before** the first seat ships
- [ ] Escalation path written with real names — rehearsed once, tabletop
- [ ] Responsible-use note (D11) sent to the pilot cohort; acknowledgments
      tracked; attestation ledger row written
- [ ] Overage behavior set per the D8 record (default: disabled)
- [ ] Attestation ledger initialized from
      `06-reference-code/attestation-ledger.csv`

## Before each expansion phase

- [ ] Previous phase's exit criteria met, with evidence linked (not recalled)
- [ ] Budget re-baselined from actuals; spend owner signed the new figure
- [ ] One full dormancy cycle executed: survey → notice → reply window →
      reclaim only the silent (D10)
- [ ] Policy state re-verified via API and diffed against the decision
      records; drift resolved or recorded as an exception
- [ ] UI-only settings (feature/model enablement) re-attested with a current
      screenshot

## Steady state (every governance review)

- [ ] Seat utilization reviewed (`seat-report.sh` or equivalent)
- [ ] Usage/engagement metrics reviewed (metrics reports API)
- [ ] Spend vs budget reviewed; any fired thresholds have closed ledger rows
- [ ] Exceptions reviewed; expired exceptions closed or escalated
- [ ] Attestation ledger current — no row older than its re-attestation
      window
- [ ] Next review scheduled before this one ends
