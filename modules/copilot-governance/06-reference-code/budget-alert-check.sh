#!/usr/bin/env bash
###############################################################################
# budget-alert-check.sh — month-to-date spend vs decided threshold (READ-ONLY)
#
#   *** SANDBOX ONLY / REQUIRES EXPLICIT APPROVAL ***
#   Run only against a disposable sandbox org, or with written approval
#   from the customer org owner AND the named spend owner. This script
#   reads billing data and prints a verdict; it never creates, edits, or
#   enforces a budget. Escalation on a fired threshold follows the written
#   path in 03-reference-architecture.md — a human spend owner decides.
#
# Usage:   BUDGET_USD=4500 ./budget-alert-check.sh YOUR-ORG
#          Optional: THRESHOLD_PCT=75 (default 75; D7 ladder is 50/75/90)
# Needs:   gh (org owner / billing manager grade access), jq.
# APIs:    GET /organizations/{org}/settings/billing/usage?year&month
#          GET /organizations/{org}/settings/billing/budgets
#          Paths verified 2026-12-14 (enhanced billing platform orgs only).
###############################################################################
set -euo pipefail

ORG="${1:-YOUR-ORG}"
BUDGET_USD="${BUDGET_USD:-0}"
THRESHOLD_PCT="${THRESHOLD_PCT:-75}"

if [ "$ORG" = "YOUR-ORG" ]; then
  echo "Replace YOUR-ORG with the approved sandbox org name." >&2
  exit 1
fi
if [ "$BUDGET_USD" = "0" ]; then
  echo "Set BUDGET_USD to the amount from the signed D7 decision record." >&2
  exit 1
fi

echo "Target org: $ORG  (budget: \$${BUDGET_USD}/mo, alert at ${THRESHOLD_PCT}%)"
printf 'Type the org name to confirm you have explicit approval to query it: '
read -r CONFIRM
if [ "$CONFIRM" != "$ORG" ]; then
  echo "Confirmation mismatch — aborting without calling any API." >&2
  exit 1
fi

API_VERSION="X-GitHub-Api-Version: 2026-03-10"
YEAR=$(date -u +%Y)
MONTH=$(date -u +%-m)

echo
echo "== Budgets configured on the platform (for cross-checking D7) =="
gh api -H "$API_VERSION" "/organizations/${ORG}/settings/billing/budgets" |
  jq '.budgets // . | map({id: .id?, amount: .budget_amount?, type: .budget_type?})' 2>/dev/null ||
  echo "(Budgets API unavailable — org may not be on the enhanced billing platform)"

echo
echo "== Month-to-date Copilot net spend, ${YEAR}-${MONTH} =="
MTD=$(gh api -H "$API_VERSION" \
  "/organizations/${ORG}/settings/billing/usage?year=${YEAR}&month=${MONTH}" |
  jq '[.usageItems[] | select(.product | test("copilot"; "i")) | .netAmount] | add // 0')
echo "Net Copilot spend to date: \$${MTD}"

PCT=$(jq -n --argjson m "$MTD" --argjson b "$BUDGET_USD" '($m / $b * 100) | floor')
echo "Budget consumed: ${PCT}%"

echo
if [ "$PCT" -ge "$THRESHOLD_PCT" ]; then
  echo "THRESHOLD FIRED (${PCT}% >= ${THRESHOLD_PCT}%)."
  echo "Next step is HUMAN, per the written escalation path:"
  echo "  1. Notify the named spend owner (see copilot-policy-baseline.yaml)."
  echo "  2. Spend owner triages within the decided SLA (default 2 business days)."
  echo "  3. Pull per-user evidence: ./usage-report.sh ${ORG} and ./seat-report.sh ${ORG}"
  echo "  4. Decision + evidence link recorded in attestation-ledger.csv."
  exit 2
else
  echo "OK: below the ${THRESHOLD_PCT}% alert threshold. Log the number for the review."
fi
