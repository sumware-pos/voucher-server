#!/usr/bin/env bash
# Sell a voucher, or recharge one.
# Usage:  ./load.sh                          # fixed-denomination sale (use the voucher's denomination)
#         ./load.sh --amount 3000            # flexible sale or recharge of €30
set -euo pipefail
source "$(dirname "$0")/_env.sh"
: "${JWT:?JWT not set — run 'source ./token.sh' first}"

BODY="{\"code\":\"$CODE\",\"pos_id\":\"POS-03\""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --amount) BODY="$BODY,\"amount\":{\"amount\":$2,\"currency\":\"EUR\"}"; shift 2 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done
BODY="$BODY}"

IDEM="$($UUID_CMD)"
curl -sX POST "$BASE/v1/redemption/load" \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $IDEM" \
  -H 'Content-Type: application/json' \
  -d "$BODY"
echo
