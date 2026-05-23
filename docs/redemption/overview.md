# Redemption — overview

Four endpoints. Same authentication. Same error envelope. Same
`Idempotency-Key` header on every mutating call.

| Endpoint | Mutating | Idempotency-Key | Per-voucher rate limit |
|---|:---:|:---:|---|
| `POST /v1/redemption/check`  | ☐ | — | 5/min |
| `POST /v1/redemption/load`   | ☑ | ☑ | — |
| `POST /v1/redemption/redeem` | ☑ | ☑ | 10/min |
| `POST /v1/redemption/refund` | ☑ | ☑ | — |

Plus a per-client bucket of 600/min across the plane, and an edge rate
limit of 60 req/sec per source IP. The token endpoint
(`/v1/auth/token`) has its own tighter bucket — see
[Rate limits](/redemption/rate-limits).

## The flow

```
                ┌──────────────────────────────────────┐
                │           POST /v1/auth/token        │  ← cache 15 min
                └──────────────────────────────────────┘
                                  │
   ┌─────────────────────┬────────┴────────┬────────────────────┐
   ▼                     ▼                 ▼                    ▼
POST /check        POST /load        POST /redeem         POST /refund
   │                     │                 │                    │
   │                     ├─ Idempotency-Key required ┤          │
   └─── code or          │                 │                    │
        voucher_handle ──┴─────────────────┘                    │
                                            ┌── original_txn_id ┘
                                            ▼
                                  the redemption being reversed
```

## What you carry between calls

- The **JWT** — for the cart's life. Don't exchange on every call.
- An **Idempotency-Key** per intent (one new UUID per cart-level action).
  Reuse the *same* key on retries of the *same* action, not across
  different actions.
- The redemption's **`txn_id`** — if you might refund it, log it next to
  the order line.
- The voucher's **`code` or `voucher_handle`** — only long enough to
  finish the transaction; treat `code` as a credit-card-class secret
  (see [Handling voucher codes](/security/code-handling)).

## Two paths to identify a voucher

This matters enough to have its own page:
**[Code vs. handle](/redemption/code-vs-handle)**.

In short:

- **Plain voucher `code`** — the customer brought a voucher (paper, QR,
  whatever); the cashier scanned it. The code is the secret.
- **Ephemeral `voucher_handle`** *(Phase 5)* — the customer brought a
  loyalty card; the server gave you handles in the lookup response. The
  handle is store-bound and ~20-minute-lived; the underlying code is
  never exposed.

Endpoints accept both forms where applicable. The Postman collection
mirrors the split with two top-level folders.
