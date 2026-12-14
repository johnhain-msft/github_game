#!/usr/bin/env bash
###############################################################################
# SANDBOX ONLY — BLUEPRINT ARTIFACT.                                         #
# Requires explicit approval from the target org's owner before use, even    #
# though the snapshot/diff path is read-only. Point only at a disposable     #
# sandbox org (e.g. a fork of YOUR-ORG/YOUR-REPO in a sandbox org).          #
###############################################################################
# Captures the EFFECTIVE rules for a branch (the aggregation of enterprise +
# org + repo rulesets AND classic branch protection) so a change can be
# proven with a before/after diff. See module doc 14-verification.md.
#
# Usage:
#   ./verify-protections.sh YOUR-ORG YOUR-REPO main before   # snapshot "before"
#   ./verify-protections.sh YOUR-ORG YOUR-REPO main after    # snapshot "after" + diff
set -euo pipefail

ORG="${1:?org required (e.g. YOUR-ORG)}"
REPO="${2:?repo required (e.g. YOUR-REPO)}"
BRANCH="${3:?branch required (e.g. main)}"
PHASE="${4:?phase required: before | after}"
OUTDIR="evidence/${ORG}-${REPO}-${BRANCH}"

echo "=============================================================="
echo " Snapshot of effective protections — ${ORG}/${REPO}@${BRANCH}"
echo " Phase: ${PHASE}. Sandbox orgs only; approval required."
echo "=============================================================="
printf 'Type the org name (%s) to confirm, anything else to abort: ' "$ORG"
read -r CONFIRM
[[ "$CONFIRM" == "$ORG" ]] || { echo "Aborted — confirmation did not match."; exit 1; }

mkdir -p "$OUTDIR"

# 1. EFFECTIVE rules for the branch — the source of truth. This endpoint
#    returns the aggregated result of every matching ruleset.
gh api -H "X-GitHub-Api-Version: 2022-11-28" \
  "/repos/${ORG}/${REPO}/rules/branches/${BRANCH}" \
  | jq 'sort_by(.type)' > "${OUTDIR}/effective-rules.${PHASE}.json"

# 2. Ruleset inventory at repo scope (includes inherited org rulesets).
gh api -H "X-GitHub-Api-Version: 2022-11-28" \
  "/repos/${ORG}/${REPO}/rulesets?includes_parents=true" \
  | jq 'sort_by(.id) | map({id, name, source_type, enforcement, target})' \
  > "${OUTDIR}/rulesets.${PHASE}.json"

# 3. Classic branch protection, if any — invisible in the ruleset UI but
#    still enforced (union of rules, most restrictive wins). 404 = none.
gh api -H "X-GitHub-Api-Version: 2022-11-28" \
  "/repos/${ORG}/${REPO}/branches/${BRANCH}/protection" \
  > "${OUTDIR}/classic-protection.${PHASE}.json" 2>/dev/null \
  || echo '{"classic_protection": "none"}' > "${OUTDIR}/classic-protection.${PHASE}.json"

echo "Snapshot written to ${OUTDIR}/*.${PHASE}.json"

if [[ "$PHASE" == "after" ]]; then
  echo ""
  echo "---- DIFF: effective rules, before -> after ----------------"
  diff -u "${OUTDIR}/effective-rules.before.json" \
          "${OUTDIR}/effective-rules.after.json" || true
  echo "---- DIFF: ruleset inventory, before -> after ---------------"
  diff -u "${OUTDIR}/rulesets.before.json" \
          "${OUTDIR}/rulesets.after.json" || true
  echo ""
  echo "Behavioral probes still required (14-verification.md):"
  echo "  - direct push to ${BRANCH} is rejected"
  echo "  - force push ('git push --force') to ${BRANCH} is rejected"
  echo "  - PR without approval cannot merge; with approval it can"
  echo "Run those by hand in the sandbox repo so each rejection is seen,"
  echo "read, and filed in the evidence pack."
fi
