# Shared environment for the curl examples.
# Source it: `source ./_env.sh` before running any of the scripts.
#
#   BASE      - API base URL.
#   API_KEY   - your sandbox / production API key (server-side secret).
#   JWT       - cached redemption JWT; populated by token.sh.
#   CODE      - a sandbox voucher code to play with.

: "${BASE:=https://sandbox.api.sumware.at}"
: "${API_KEY:?API_KEY must be set — see docs/authentication/api-keys.md}"
: "${CODE:=A5F3BBFF967CD2F3}"

# uuidgen on macOS / Linux. On Windows-with-Git-Bash:  python -c "import uuid; print(uuid.uuid4())"
: "${UUID_CMD:=uuidgen}"
