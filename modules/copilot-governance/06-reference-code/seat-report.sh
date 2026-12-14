#!/usr/bin/env bash
###############################################################################
# seat-report.sh — Copilot seat assignment + last-activity report (READ-ONLY)
#
#   *** SANDBOX ONLY / REQUIRES EXPLICIT APPROVAL ***
#   Run only against a disposable sandbox org, or with written approval
#   from the customer org owner AND the named spend owner. This script
#   reads seat and billing data; treat its output as confidential.
#
# Usage:   ./seat-report.sh YOUR-ORG [dormant_days]
# Needs:   gh (authenticated; classic scope manage_billing:copilot or
#          read:org), jq.
# APIs:    GET /orgs/{org}/copilot/billing          (seat summary + policy state)
#          GET /orgs/{org}/copilot/billing/seats    (per-seat, paginated)
#          Paths verified 2026-12-14 — see 15-maintenance-and-sources.md.
###############################################################################
set -euo pipefail

ORG="${1:-YOUR-ORG}"
DORMANT_DAYS="${2:-90}" # D10 default; adaptable per decision record

if [ "$ORG" = "YOUR-ORG" ]; then
  echo "Replace YOUR-ORG with the approved sandbox org name." >&2
  exit 1
fi

echo "Target org: $ORG  (dormancy threshold: ${DORMANT_DAYS}d)"
printf 'Type the org name to confirm you have explicit approval to query it: '
read -r CONFIRM
if [ "$CONFIRM" != "$ORG" ]; then
  echo "Confirmation mismatch — aborting without calling any API." >&2
  exit 1
fi

API_VERSION="X-GitHub-Api-Version: 2026-03-10"

echo
echo "== Seat summary + readable policy state =="
gh api -H "$API_VERSION" "/orgs/${ORG}/copilot/billing" |
  jq '{seat_management_setting, public_code_suggestions, seat_breakdown}'

echo
echo "== Seats: assignee, last activity, editor, pending cancellation =="
gh api -H "$API_VERSION" --paginate "/orgs/${ORG}/copilot/billing/seats" |
  jq -r '
    .seats[] |
    [ .assignee.login,
      (.last_activity_at // "never"),
      (.last_activity_editor // "-"),
      (.pending_cancellation_date // "-"),
      (.assigning_team.slug // "direct") ] |
    @tsv' |
  sort | column -t -s $'\t'

echo
echo "== Dormancy candidates (last activity > ${DORMANT_DAYS}d or never) =="
echo "   NOTE: candidates get WRITTEN NOTICE and a reply window before any"
echo "   removal (D10). This script never removes anyone."
CUTOFF=$(date -u -v-"${DORMANT_DAYS}"d +%Y-%m-%dT%H:%M:%SZ 2>/dev/null ||
  date -u -d "-${DORMANT_DAYS} days" +%Y-%m-%dT%H:%M:%SZ)
gh api -H "$API_VERSION" --paginate "/orgs/${ORG}/copilot/billing/seats" |
  jq -r --arg cutoff "$CUTOFF" '
    .seats[] |
    select((.last_activity_at == null) or (.last_activity_at < $cutoff)) |
    "\(.assignee.login)\t\(.last_activity_at // "never")"' |
  column -t -s $'\t'

echo
echo "Done. Read-only run complete — no seats were changed."
