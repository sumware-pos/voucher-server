#!/usr/bin/env bash
# Exchange an API key for a 15-minute redemption JWT.
# Usage:  source ./token.sh
# Side effect: exports JWT for the rest of the shell session.
set -euo pipefail
source "$(dirname "$0")/_env.sh"

RESP="$(curl -sX POST "$BASE/v1/auth/token" \
  -H 'Content-Type: application/json' \
  -d "{\"api_key\":\"$API_KEY\"}")"

# Parse {"access_token":"..."} without jq, using bash + sed.
JWT="$(printf '%s' "$RESP" | sed -nE 's/.*"access_token":"([^"]+)".*/\1/p')"

if [[ -z "$JWT" ]]; then
  echo "token.sh: unexpected response: $RESP" >&2
  exit 1
fi
export JWT
echo "JWT exported (${#JWT} chars)."
