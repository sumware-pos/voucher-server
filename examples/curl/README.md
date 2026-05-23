# curl examples

Copy-pasteable shell scripts that exercise every Phase 2 endpoint.

## Quick start

```bash
export API_KEY="<your sandbox key>"
export BASE="https://sandbox.api.sumware.at"
export CODE="<a sandbox voucher code>"

source ./token.sh           # exchanges API_KEY → JWT (exports JWT)
./check.sh                  # inspect the voucher
./check.sh --lock 5         # POS: place a 5-minute store lock
./load.sh                   # fixed-denomination sale
./load.sh --amount 3000     # flexible sale or recharge
./redeem.sh --amount 2000   # partial value redemption → prints txn_id
./refund.sh txn_<id>        # reverse a redemption (omit amount for full)
./refund.sh txn_<id> --amount 1500 --reason "return"
```

## What is in each script

| Script | Endpoint |
|---|---|
| `_env.sh` | Sourced by the others; sets `BASE`, `CODE`, `UUID_CMD`. |
| `token.sh` | `POST /v1/auth/token` — caches JWT in the shell environment. |
| `check.sh` | `POST /v1/redemption/check`, optional `--lock` / `--pin`. |
| `load.sh` | `POST /v1/redemption/load`, optional `--amount`. |
| `redeem.sh` | `POST /v1/redemption/redeem`, optional `--amount` / `--pin`. |
| `refund.sh` | `POST /v1/redemption/refund`, optional `--amount` / `--reason`. |

The scripts deliberately stay shell-only — no `jq`, no Node, nothing
to install — so a quick test runs anywhere bash + curl are available.
On Windows use Git Bash or WSL.

## Reading the responses

A successful redemption returns a JSON body like:

```json
{
  "txn_id":        "txn_7f31",
  "voucher_ref":   "9d2f4a6f12c34c0eaba33d8c7b27cd11",
  "kind":          "payment",
  "redeemed":      { "amount": 2000, "currency": "EUR" },
  "balance_after": { "amount": 3000, "currency": "EUR" },
  "voucher_state": "partially_redeemed"
}
```

`txn_id` is the input to `refund.sh` if you want to reverse the
redemption.
