#!/usr/bin/env bash
# Reverse a redemption.
# Usage:  ./refund.sh txn_7f31                       # full refund of the remainder
#         ./refund.sh txn_7f31 --amount 1500         # partial refund
#         ./refund.sh txn_7f31 --reason "return"
set -euo pipefail
source "$(dirname "$0")/_env.sh"
: "${JWT:?JWT not set — run 'source ./token.sh' first}"

TXN="${1:?usage: refund.sh <original_txn_id> [--amount <minor>] [--reason <text>]}"
shift

BODY="{\"original_txn_id\":\"$TXN\",\"pos_id\":\"POS-03\""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --amount) BODY="$BODY,\"amount\":{\"amount\":$2,\"currency\":\"EUR\"}"; shift 2 ;;
    --reason) BODY="$BODY,\"reason\":\"$2\"";                               shift 2 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done
BODY="$BODY}"

IDEM="$($UUID_CMD)"
curl -sX POST "$BASE/v1/redemption/refund" \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $IDEM" \
  -H 'Content-Type: application/json' \
  -d "$BODY"
echo
