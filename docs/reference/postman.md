# Postman

A ready-to-import **Postman collection** ships with every release of
this documentation.

## Download

- Collection — [`voucher.postman_collection.json`](/postman/voucher.postman_collection.json)
- Sandbox environment — [`voucher-sandbox.postman_environment.json`](/postman/voucher-sandbox.postman_environment.json)

## Quick import

1. Open Postman → **Import** → drag both files in.
2. Pick the **Voucher — Sandbox** environment from the top-right
   selector.
3. Open the environment, paste your sandbox `apiKey`, and set `baseUrl`
   to `https://sandbox.api.sumware.at` (the default).
4. **Send "Authentication → Exchange API key for JWT"**. The collection
   pre-request script stores the returned `access_token` in the
   environment automatically.
5. Send any redemption request. A pre-request script generates a fresh
   UUID v4 into `{{idempotencyKey}}` so mutating calls satisfy the
   Idempotency-Key header without your input.

## What is in the collection

```
Authentication
  └─ Exchange API key for JWT

Redemption (code-based)            ← plain voucher code path
  ├─ Check
  ├─ Check + place 5-minute store lock
  ├─ Load — initial sale
  ├─ Load — flexible sale
  ├─ Load — recharge
  ├─ Redeem — partial value
  ├─ Redeem — promo trigger
  ├─ Redeem — eCom with PIN
  └─ Refund

Customer-bound (handle-based)      ← Phase 5 — scaffold, filled later
  ├─ List bound vouchers (by card)
  ├─ Check by handle
  └─ Redeem by handle

Errors                              ← canned bad requests
  ├─ 404 voucher_not_found
  ├─ 402 insufficient_balance
  ├─ 403 pin_locked
  └─ 409 voucher_locked
```

## How the pre-request scripts work

- **Collection-level pre-request:** if the environment has no
  `access_token` or it is past `tokenExpiresAt`, the script calls
  `POST /v1/auth/token` with the configured `apiKey` and stores the
  new token and its expiry timestamp.
- **Mutating-request pre-request:** sets `{{idempotencyKey}}` to a
  fresh UUID v4 every time the request is sent.

Both scripts are visible in the collection — edit them in Postman to
suit your testing flow.

## Updating the collection

The canonical source is the OpenAPI spec. On each release the
collection is regenerated and committed; pull the latest from this
site. If you maintain a local fork (e.g. with environment-specific
credentials), keep your fork rebased on the canonical to inherit any
new endpoints.
