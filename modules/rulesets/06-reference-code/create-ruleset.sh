#!/usr/bin/env bash
###############################################################################
# SANDBOX ONLY — BLUEPRINT ARTIFACT.                                         #
# Running this changes GitHub state. It REQUIRES EXPLICIT APPROVAL from the  #
# owner of the target org (written, outside this terminal) and must only be  #
# pointed at a DISPOSABLE SANDBOX ORG. Never production. See module docs     #
# 05-prerequisites-and-assumptions.md and 11-security-and-governance.md.     #
###############################################################################
# Creates a ruleset from a JSON payload in this directory via the GitHub
# REST API (endpoints verified 2026-12-14; see 15-maintenance-and-sources.md).
#
# Usage:
#   ./create-ruleset.sh repo YOUR-ORG YOUR-REPO repo-ruleset-main.json
#   ./create-ruleset.sh org  YOUR-ORG          org-ruleset-baseline.json
set -euo pipefail

SCOPE="${1:?scope required: repo | org}"
ORG="${2:?org required (e.g. YOUR-ORG)}"

case "$SCOPE" in
  repo)
    REPO="${3:?repo required (e.g. YOUR-REPO)}"
    PAYLOAD="${4:?payload .json required}"
    ENDPOINT="repos/${ORG}/${REPO}/rulesets"
    TARGET_DESC="repository ${ORG}/${REPO}"
    ;;
  org)
    PAYLOAD="${3:?payload .json required}"
    ENDPOINT="orgs/${ORG}/rulesets"
    TARGET_DESC="ALL matching repos in org ${ORG}"
    ;;
  *)
    echo "scope must be 'repo' or 'org'" >&2; exit 1 ;;
esac

[[ -f "$PAYLOAD" ]] || { echo "payload not found: ${PAYLOAD}" >&2; exit 1; }
grep -q "YOUR-ORG\|YOUR-REPO\|YOUR-ENTERPRISE" "$PAYLOAD" && {
  echo "REFUSING: ${PAYLOAD} still contains YOUR-ORG/YOUR-REPO/YOUR-ENTERPRISE placeholders." >&2
  echo "Copy it, fill in sandbox values, and point at the copy." >&2
  exit 1
}

echo "=============================================================="
echo " You are about to CREATE a ruleset on: ${TARGET_DESC}"
echo " Endpoint: POST /${ENDPOINT}"
echo " Payload:  ${PAYLOAD}"
echo " Enforcement in payload: $(jq -r '.enforcement' "$PAYLOAD")"
echo ""
echo " This must be a DISPOSABLE SANDBOX org and you must hold the"
echo " owner's explicit approval. Recommendations never authorize."
echo "=============================================================="
printf 'Type the org name (%s) to confirm, anything else to abort: ' "$ORG"
read -r CONFIRM
[[ "$CONFIRM" == "$ORG" ]] || { echo "Aborted — confirmation did not match."; exit 1; }

gh api --method POST \
  -H "Accept: application/vnd.github+json" \
  -H "X-GitHub-Api-Version: 2022-11-28" \
  "/${ENDPOINT}" \
  --input "$PAYLOAD"

echo ""
echo "Created. Now run ./verify-protections.sh to capture the AFTER snapshot"
echo "and diff effective rules against your BEFORE snapshot (module doc 14)."
