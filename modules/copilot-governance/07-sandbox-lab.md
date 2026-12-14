# 07 — Sandbox Lab: the Governance Gauntlet

Two tracks. Track A runs inside **Push to Start**, the 8-bit browser game in
this repository — the **Governance Gauntlet** is its Copilot-governance lab
surface: zero accounts, zero cost, zero AI backend required for this
district, 100% client-side. Track B exercises the real APIs against a
disposable sandbox org. Run A with the whole room; run B with whoever will
actually operate the reports afterwards.

## Track A — the in-game Governance Gauntlet (Push to Start)

### Setup (5 minutes, no accounts)

```bash
git clone <this repository>
cd <repo> && npm install && npm run dev
# open the printed localhost URL in a browser
```

Everything is simulated in the browser: the game ships a fictional GitHub-like
CLI inside a fictional org called **`coop`**. Nothing the players type touches
a real API.

### Where the lab lives

Act II district **The Spire** (enterprise governance floors). Two levels carry
the Copilot-governance curriculum:

- **People Ops** (Spire level 5) — encounter **The Seat Eater**
  (`s-dormant` in `src/game/worlds/spire.ts`): a licensed seat cold since
  spring. Players practice D10 end-to-end: `gh dormant list` (survey),
  `gh dormant notify` **both** dormant users (written notice first), re-check
  the list — one user replies ("parental leave, back Monday") — then
  `gh dormant remove` **only the silent one**. The lesson lands hard: notice
  is the mercy _and_ the paper trail.
- **The Boardroom** (Spire level 6) — encounter **Shadow Rollout**
  (`s-copilotgov`): a ghost enabling AI features "on every floor, for
  everyone, forever". Players roll Copilot out policy-first:
  `gh policy set copilot.enabled selected-teams` (D1),
  `gh policy set copilot.public-code blocked` (D2),
  `gh seats assign mona` / `gh seats assign pip` (named seats, D5), and
  `gh seats list` (the roster matches the bill). The Boardroom lab also
  covers the money half of the module — setting a budget threshold with a
  **named spend owner** and recording an **owner attestation** via the
  in-game `gh budget` and `gh attest` commands (D6, D7, and the evidence
  split from `14-verification.md`).

### Mapping the game's fiction to the engagement

| In-game (`coop`)                               | Real world (Northwind Works, `northwind-works`)                                                                            |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `gh policy set copilot.enabled selected-teams` | Org Copilot access policy → selected teams/users; verify via `GET /orgs/{org}/copilot/billing` → `seat_management_setting` |
| `gh policy set copilot.public-code blocked`    | Suggestions-matching-public-code → Blocked; verify via `public_code_suggestions` on the same endpoint                      |
| `gh seats assign` / `gh seats list`            | Team-based seat assignment; `seat-report.sh` in `06-reference-code/`                                                       |
| `gh dormant list / notify / remove`            | `last_activity_at` dormancy survey + written-notice process (D10)                                                          |
| `gh budget` (threshold + named spend owner)    | Budgets API + the written escalation path (D6/D7)                                                                          |
| `gh attest` (record the sign-off)              | A row in `attestation-ledger.csv` (D11, `14`)                                                                              |

### Facilitation notes

Budget 25–40 minutes for both encounters. Debrief prompts: _Who at your org
is the Seat Eater's next meal, and would they get notice first?_ — _Who would
the Shadow Rollout be in your org chart?_ — _Which of the five in-game
commands has no API equivalent, and what does that tell you about
attestation?_ (Answer: the acceptable-use/attestation step — the API can't
see it; that's why `14` exists.)

## Track B — real sandbox org (approval-gated)

**Hard requirements:** a **disposable sandbox org** created for this lab, and
**explicit written approval** from that org's owner before any call — even
though every script is read-only. Never point Track B at a customer
production org; that requires the owner-authorization flow in `14` instead.

1. Confirm prerequisites from `05` (`gh auth status`, `jq`, enhanced billing
   if available).
2. Assign 2–3 Copilot seats in the sandbox org via the UI (owner does this).
3. Run `06-reference-code/seat-report.sh <sandbox-org>` — each script stops
   and makes the operator type the org name to confirm approval before any
   API call.
4. Run `usage-report.sh <sandbox-org>`; expect thin or empty metrics (reports
   need activity and exist from 2025-10-10 onward) — the point is exercising
   the endpoint shapes, pagination, and the NDJSON download-link flow.
5. Run `BUDGET_USD=100 ./budget-alert-check.sh <sandbox-org>` and walk the
   printed escalation steps aloud, mapping each to a named person at the
   customer.
6. Tear the sandbox org down, or document that it holds no data worth keeping.
