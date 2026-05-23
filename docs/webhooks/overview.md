# Webhooks — overview

::: info Phase 7
Webhooks ship in **Phase 7**. This page is a placeholder so the
sidebar and the contract are visible early.
:::

Webhooks let your back-office react to voucher events without polling.
Phase 7 adds at least these event types:

- `voucher.redeemed`
- `voucher.refunded`
- `voucher.loaded`
- `batch.generated`

## Expected shape

```http
POST <your subscriber URL> HTTP/1.1
Content-Type: application/json
X-Voucher-Signature: <HMAC over the body>
X-Voucher-Event: voucher.redeemed
X-Voucher-Delivery: <UUID>

{ "event": "voucher.redeemed", "occurred_at": "...", "data": { ... } }
```

- HMAC-signed body — your subscriber verifies with the shared secret
  configured at registration time.
- Idempotent delivery — repeat sends carry the same `X-Voucher-Delivery`
  id; subscribers must dedupe on it.
- At-least-once semantics. Retry with exponential backoff for
  non-2xx responses.

## What this page becomes

When Phase 7 lands, this section grows to cover:

- Subscriber registration via the admin cockpit.
- The full event catalogue with payload schemas.
- The signature verification recipe in each of the seven languages.
- Replay / disaster-recovery via the admin's event-replay endpoint.

Until then, integrate via the public-plane API alone. If you have
specific webhook needs that should shape the Phase 7 design, tell your
SUMWARE contact now — Phase 7 still has room.
