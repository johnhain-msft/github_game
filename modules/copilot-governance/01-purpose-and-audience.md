# 01 — Purpose and Audience

## Purpose

This module equips a CSA to guide a customer through the governance decisions
that must precede and accompany a GitHub Copilot rollout on GitHub Enterprise
Cloud: policy posture (public-code matching, feature and model enablement,
telemetry and data retention), seat assignment and reclamation, spend
ownership and budget thresholds, phased rollout ownership, adoption metrics,
and scheduled governance reviews. The output of a delivery is a set of signed
decision records and an attestation ledger — not a configured tenant. The
customer's own owners execute changes; this module tells them what to decide,
in what order, and how to prove afterwards that it happened.

## Primary audience

- **The delivering CSA.** Assumed fluent with GitHub administration and the
  `gh` CLI, but new to this module. Every recommendation carries its
  trade-off so you can defend it in the room without the author present.

## In the room (customer side)

- **Organization/enterprise owner** — the only person whose click makes any of
  this real. Decisions here are blueprints until this person authorizes them.
- **Spend owner** — answers for the Copilot bill (often finance or an
  engineering-operations director). May not be the person assigning seats;
  this module treats seat ownership and spend ownership as distinct roles.
- **Seat owner / platform lead** — assigns and reclaims seats.
- **Security lead** — owns the public-code-matching and telemetry posture.
- **Engineering leads** — own pilot selection and adoption follow-through.

## Explicitly out of scope

- **Not a deployment runbook.** No step in this module changes customer state.
- **Not legal advice.** IP and compliance positions on AI-generated code are
  flagged as decisions for the customer's counsel, never answered here.
- **Not GHES.** This module targets GitHub Enterprise Cloud; GitHub Enterprise
  Server has a different Copilot story and different APIs.
- **Not a Copilot adoption/productivity program.** Adoption metrics appear
  here only as governance review inputs; developer enablement coaching is a
  separate engagement.

## Engagement shape

Discovery → decision session (`02` + `04`) → hands-on lab (`07`) → readiness
check (`13`) → customer-executed changes → verification and attestation
(`14`) → scheduled governance reviews (cadence decided in `02`). A typical
first delivery is one to two days of CSA time spread over two weeks.
