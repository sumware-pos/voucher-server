# Quickstart

The minimum end-to-end: swap an API key for a JWT, check a sandbox
voucher, redeem €5 of it, refund what we just redeemed.

## 0. What you need

- A sandbox `API_KEY` from your SUMWARE contact.
- A sandbox `CODE` from `sandbox.api.sumware.at/_seeded.csv` — pick a
  fixed-denomination €50 voucher.
- `curl`, or any HTTP client.

## 1. Get a JWT

::: code-group

```bash [curl]
curl -sX POST https://sandbox.api.sumware.at/v1/auth/token \
  -H 'Content-Type: application/json' \
  -d "{\"api_key\":\"$API_KEY\"}"
```

```js [node]
const r = await fetch('https://sandbox.api.sumware.at/v1/auth/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ api_key: process.env.API_KEY })
})
const { access_token } = await r.json()
```

```go [go]
body := []byte(`{"api_key":"` + os.Getenv("API_KEY") + `"}`)
resp, _ := http.Post(
    "https://sandbox.api.sumware.at/v1/auth/token",
    "application/json", bytes.NewReader(body))
var r struct{ AccessToken string `json:"access_token"` }
_ = json.NewDecoder(resp.Body).Decode(&r)
```

:::

The token is good for 15 minutes. Cache it for the cart's lifetime; don't
exchange on every call.

## 2. Check a voucher

::: code-group

```bash [curl]
curl -sX POST https://sandbox.api.sumware.at/v1/redemption/check \
  -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' \
  -d "{\"code\":\"$CODE\"}"
```

```js [node]
const r = await fetch('https://sandbox.api.sumware.at/v1/redemption/check', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${jwt}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ code })
})
console.log(await r.json())
```

:::

A successful response looks like:

```json
{
  "voucher_ref": "9d2f4a6f12c34c0eaba33d8c7b27cd11",
  "kind": "payment",
  "state": "sold",
  "balance": { "amount": 5000, "currency": "EUR" }
}
```

## 3. Redeem €5

::: code-group

```bash [curl]
IDEM=$(uuidgen)
curl -sX POST https://sandbox.api.sumware.at/v1/redemption/redeem \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $IDEM" \
  -H 'Content-Type: application/json' \
  -d "{\"code\":\"$CODE\",\"amount\":{\"amount\":500,\"currency\":\"EUR\"},\"pos_id\":\"POS-1\"}"
```

```js [node]
import { randomUUID } from 'node:crypto'
const r = await fetch('https://sandbox.api.sumware.at/v1/redemption/redeem', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${jwt}`,
    'Idempotency-Key': randomUUID(),
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    code, amount: { amount: 500, currency: 'EUR' }, pos_id: 'POS-1'
  })
})
const res = await r.json()
console.log(res.txn_id, res.balance_after) // keep txn_id for a possible refund
```

:::

Response:

```json
{
  "txn_id": "txn_7f31",
  "voucher_ref": "9d2f4a6f12c34c0eaba33d8c7b27cd11",
  "kind": "payment",
  "redeemed": { "amount": 500, "currency": "EUR" },
  "balance_after": { "amount": 4500, "currency": "EUR" },
  "voucher_state": "partially_redeemed"
}
```

**Keep `txn_id`** — it is the input to refund.

## 4. Refund the €5

::: code-group

```bash [curl]
curl -sX POST https://sandbox.api.sumware.at/v1/redemption/refund \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{"original_txn_id":"txn_7f31","reason":"return"}'
```

:::

Response — balance back to €50:

```json
{
  "txn_id": "txn_9c54",
  "voucher_ref": "9d2f4a6f12c34c0eaba33d8c7b27cd11",
  "refunded": { "amount": 500, "currency": "EUR" },
  "balance_after": { "amount": 5000, "currency": "EUR" },
  "voucher_state": "partially_redeemed"
}
```

## What to read next

- [Code vs. handle](/redemption/code-vs-handle) — the **must-read** before
  you decide where the voucher identifier comes from.
- [Idempotency](/redemption/idempotency) — how to retry safely.
- [Errors](/redemption/errors) — every fault code mapped to its HTTP
  status, body, and trigger.
- [Handling voucher codes](/security/code-handling) — the secrets-class
  protections plain `code` values need.
