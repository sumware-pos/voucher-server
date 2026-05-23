# Idempotency

Every mutating call (`load`, `redeem`, `refund`) **requires** a client-
supplied `Idempotency-Key` header. The server uses it to make retries
safe: identical key on the same voucher returns the original result and
**never** double-acts.

```http
Idempotency-Key: 5b8e9f3e-9c2c-4d3a-8a1d-7a6b5c4d3e2f
```

## What "identical" means

The server stores the key on the ledger entry it produced. A subsequent
call that supplies the same key on the same voucher returns the
**stored** result — the body of the second call is ignored.

| Same key, same voucher | Behaviour |
|---|---|
| Network retry, same body | Same response; no second ledger entry. |
| Mistakenly re-sent with a different body | **Same response** (the original) — your second body is silently ignored. Reusing keys across different intents is a client bug. |
| Different voucher | Treated as a brand-new call; the key namespace is per voucher. |

## How to generate keys

- **One UUID v4 per intent.** A new sale: new key. A retry of that
  sale: same key. The next sale: a new key.
- The UUID must come from a real entropy source (`uuidgen`, `crypto.randomUUID`,
  `crypto/rand`, etc.). A counter, a clock, or a hard-coded constant
  will eventually collide.
- 8–80 ASCII characters. UUIDs fit; so does any opaque string of your
  own — keep it unguessable.

## How to safely retry

```text
ATTEMPT redeem(code, idem_key=K, amount=A)
  ↓
   timeout or 5xx
  ↓
RETRY redeem(code, idem_key=K, amount=A)   ← same key, same body
  ↓
   200 OK with the original txn_id
```

A common pattern: persist `(idem_key, txn_id_if_any)` *before* issuing
the request. On retry, you already know your key.

## Idempotency on `check`

The `check` endpoint is **not** mutating; no Idempotency-Key is needed.
A second `check` returns the latest balance — which is what you usually
want.

## Idempotency on `refund`

`Idempotency-Key` is per-voucher. Refunds against the same redemption
*from different physical events* (a partial-then-the-rest refund flow)
need **different** keys; only retries of a single event should reuse
the same key.

## What `replayed: true` looks like

Some response bodies surface a `replayed: true` field on the second
call. Your code can use it for telemetry; treat the response as
authoritative either way.

```json
{
  "txn_id":        "txn_7f31",
  "voucher_ref":   "9d2f4a6f12c34c0eaba33d8c7b27cd11",
  "kind":          "payment",
  "redeemed":      { "amount": 3000, "currency": "EUR" },
  "balance_after": { "amount": 2000, "currency": "EUR" },
  "voucher_state": "partially_redeemed",
  "replayed":      true
}
```
