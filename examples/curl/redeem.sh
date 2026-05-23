#!/usr/bin/env bash
# Redeem value or trigger a promo.
# Usage:  ./redeem.sh --amount 2000          # value
#         ./redeem.sh                        # promo (no amount)
#         ./redeem.sh --amount 1500 --pin 48213
set -euo pipefail
source "$(dirname "$0")/_env.sh"
: "${JWT:?JWT not set — run 'source ./token.sh' first}"

BODY="{\"code\":\"$CODE\",\"pos_id\":\"POS-03\""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --amount) BODY="$BODY,\"amount\":{\"amount\":$2,\"currency\":\"EUR\"}"; shift 2 ;;
    --pin)    BODY="$BODY,\"pin\":\"$2\"";                                  shift 2 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done
BODY="$BODY}"

IDEM="$($UUID_CMD)"
RESP="$(curl -sX POST "$BASE/v1/redemption/redeem" \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $IDEM" \
  -H 'Content-Type: application/json' \
  -d "$BODY")"

echo "$RESP"
# Hint: capture txn_id from the response if you might refund it:
#   echo "$RESP" | sed -nE 's/.*"txn_id":"([^"]+)".*/\1/p'
