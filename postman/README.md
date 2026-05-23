# Postman collection

Source for the Postman collection that ships at
`public/postman/voucher.postman_collection.json` (mirrored here so the
collection is browsable on GitHub).

## What it gives you

- A working **token exchange** at collection-pre-request time — every
  request you fire after importing has a valid bearer JWT, refreshed
  automatically when it nears expiry.
- A **per-request UUID** generator for `Idempotency-Key` on mutating
  calls; you never have to type one.
- A `originalTxnId` env var that the Redeem requests' **test** scripts
  populate, so the Refund request can be fired immediately afterwards
  without copy-paste.

## How to import

1. Open Postman → **Import** → drop both files in.
2. Pick **Voucher — Sandbox** in the environment dropdown.
3. Open the environment and paste your **sandbox API key** into `apiKey`.
4. Fire **Authentication → Exchange API key for JWT** once to verify
   the credential. Subsequent requests reuse the cached token until 30
   seconds before expiry.

## Folders

```
Authentication
  └─ Exchange API key for JWT

Redemption (code-based)            ← plain voucher code
  ├─ Check
  ├─ Check — place 5-minute store lock
  ├─ Load — initial sale
  ├─ Load — flexible sale
  ├─ Load — recharge
  ├─ Redeem — partial value
  ├─ Redeem — promo trigger
  ├─ Redeem — eCom with PIN
  └─ Refund

Customer-bound (handle-based)      ← Phase 5 — handle path, scaffolded
  ├─ List bound vouchers (by card)
  ├─ Check by handle
  └─ Redeem by handle

Errors                              ← canned bad requests
  ├─ 404 voucher_not_found
  └─ 400 invalid_request — missing Idempotency-Key
```

## Why the two top-level folders

The voucher service accepts **two** ways to identify a voucher at
redemption time: the plain `code` (POS scan) and an ephemeral
`voucher_handle` (loyalty-card scan, Phase 5). The collection mirrors
this split so an integrator can rehearse either path end-to-end without
hunting for the right body shape.

Background reading:
[Code vs. handle](https://dev.sumware.at/redemption/code-vs-handle).
