#!/usr/bin/env bash
###############################################################################
# usage-report.sh — Copilot usage metrics + premium-request report (READ-ONLY)
#
#   *** SANDBOX ONLY / REQUIRES EXPLICIT APPROVAL ***
#   Run only against a disposable sandbox org, or with written approval
#   from the customer org owner AND the named spend owner. Usage reports
#   can contain per-user data — handle output under the customer's data
#   policy (D4) and never paste it into decks or tickets unredacted.
#
# Usage:   ./usage-report.sh YOUR-ORG [YYYY] [MM]
# Needs:   gh (org owner / billing manager grade access), jq, curl.
# APIs:    GET /orgs/{org}/copilot/metrics/reports/organization-28-day/latest
#          GET /orgs/{org}/copilot/metrics/reports/users-28-day/latest
#          GET /organizations/{org}/settings/billing/premium_request/usage
#          (enterprise variants: /enterprises/YOUR-ENTERPRISE/copilot/metrics/…)
#          Paths verified 2026-12-14. History: the beta /copilot/usage API was
#          deprecated 2025-02; the GA /copilot/metrics endpoint SUNSET
#          2026-04-02 and was replaced by these reports endpoints, which
#          return signed download links to NDJSON files.
###############################################################################
set -euo pipefail

ORG="${1:-YOUR-ORG}"
YEAR="${2:-$(date -u +%Y)}"
MONTH="${3:-$(date -u +%m)}"

if [ "$ORG" = "YOUR-ORG" ]; then
  echo "Replace YOUR-ORG with the approved sandbox org name." >&2
  exit 1
fi

echo "Target org: $ORG  (billing period: ${YEAR}-${MONTH})"
printf 'Type the org name to confirm you have explicit approval to query it: '
read -r CONFIRM
if [ "$CONFIRM" != "$ORG" ]; then
  echo "Confirmation mismatch — aborting without calling any API." >&2
  exit 1
fi

API_VERSION="X-GitHub-Api-Version: 2026-03-10"

echo
echo "== 28-day org metrics report (signed NDJSON download links) =="
gh api -H "$API_VERSION" \
  "/orgs/${ORG}/copilot/metrics/reports/organization-28-day/latest" |
  jq '{report_start_day, report_end_day, links: (.download_links | length)}'

echo
echo "== Fetching first NDJSON link and summarizing engagement =="
LINK=$(gh api -H "$API_VERSION" \
  "/orgs/${ORG}/copilot/metrics/reports/organization-28-day/latest" |
  jq -r '.download_links[0] // empty')
if [ -n "$LINK" ]; then
  # Links are pre-signed and short-lived; fetch with plain curl, not gh api.
  curl -sfL "$LINK" | head -5
else
  echo "(no download link returned — org may have no report yet; reports exist from 2025-10-10 onward)"
fi

echo
echo "== Premium-request usage, ${YEAR}-${MONTH} (allowance vs billed) =="
echo "   If this 404s, the org may be on AI-credit metering — try:"
echo "   gh api \"/organizations/${ORG}/settings/billing/ai_credit/usage?year=${YEAR}&month=${MONTH}\""
gh api -H "$API_VERSION" \
  "/organizations/${ORG}/settings/billing/premium_request/usage?year=${YEAR}&month=${MONTH}" |
  jq '{
    items: (.usageItems | length),
    gross_requests: ([.usageItems[].grossQuantity] | add),
    billed_requests: ([.usageItems[].netQuantity] | add),
    billed_usd: ([.usageItems[].netAmount] | add)
  }'

echo
echo "Done. Read-only run complete — feed the numbers into the governance review."
