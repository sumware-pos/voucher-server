#!/usr/bin/env bash
# Inspect a voucher.
# Usage:  ./check.sh                         # plain check
#         ./check.sh --lock 5                # POS: place a 5-minute check-lock
#         ./check.sh --pin 48213             # eCom: include the PIN
set -euo pipefail
source "$(dirname "$0")/_env.sh"
: "${JWT:?JWT not set — run 'source ./token.sh' first}"

BODY="{\"code\":\"$CODE\""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --lock) BODY="$BODY,\"lock_minutes\":$2"; shift 2 ;;
    --pin)  BODY="$BODY,\"pin\":\"$2\"";      shift 2 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done
BODY="$BODY}"

curl -sX POST "$BASE/v1/redemption/check" \
  -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' \
  -d "$BODY"
echo
