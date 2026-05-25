# Build a POS integration <Badge type="tip" text="Trusted client" />

You are wiring the **cash desk** to the voucher service: the cashier
scans a voucher and the till asks us what it's worth, sells it, redeems
it, or refunds it. This page is the shortest path from "I have an API
key" to "the till can take a gift card".

> POS clients are **trusted** and **store-bound**. The JWT we mint for
> your client carries a `store_id` claim; every redemption call is
> evaluated as if it came from that store. A token issued to store *A*
> cannot be replayed against store *B*, even by the same vendor's other
> tills.

## The shape of a POS day

```
Open till  ─► exchange API key once  ─► cache JWT (15 min, refresh as needed)
                                         │
                                         ├─ scan voucher
                                         │   └─ POST /check (optional lock)
                                         ├─ sell a gift card
                                         │   └─ POST /load
                                         ├─ accept voucher as payment
                                         │   └─ POST /redeem
                                         └─ customer returns goods
                                             └─ POST /refund
```

## What you get on the JWT

| Claim       | Value                                                    |
|---           |---                                                       |
| `plane`     | `redemption`                                             |
| `channel`   | `pos`                                                    |
| `store_id`  | the store you were configured for                        |
| `scopes`    | `check` · `load` · `redeem` · `refund`                   |
| `exp`       | 15 minutes after issue — refresh well before that        |

## The five calls in order

### 1. Exchange the key once

::: code-group
```bash [curl]
curl -sX POST $BASE/v1/auth/token \
  -H 'Content-Type: application/json' \
  -d "{ \"api_key\": \"$API_KEY\" }"
```
:::

Cache the `access_token`. **Do not** exchange on every request — the
token endpoint has its own per-IP bucket; bursting it gets you 429'd
faster than you'd expect.

See [Token exchange](/authentication/token-exchange) for the full
response shape.

### 2. Scan → `check`

PIN is **not** required on POS — the customer is physically present and
the voucher is in their hand. Optional `lock_minutes` parks a
store-scoped check-lock so a parallel POS or online order can't drain
the balance while the cashier finishes the basket.

```bash
curl -sX POST $BASE/v1/redemption/check \
  -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' \
  -d '{ "code": "A5F3BBFF967CD2F3", "lock_minutes": 5 }'
```

Full details: [`POST /redemption/check`](/redemption/check).

### 3. Sell a gift card → `load`

Use this for both **first sales** and **recharges**; the server picks
the right ledger origin from the voucher's current state. The
voucher's batch policy decides whether recharge is allowed (`never` /
`when_empty` / `below_threshold` / `anytime`).

```bash
curl -sX POST $BASE/v1/redemption/load \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{ "code": "A5F3BBFF967CD2F3", "amount": { "amount": 5000, "currency": "EUR" }, "pos_id": "POS-A12" }'
```

Full details: [`POST /redemption/load`](/redemption/load).

### 4. Accept as payment → `redeem`

`amount` is optional for promo triggers; omit it and the server records
the promo activation without draining a balance.

```bash
curl -sX POST $BASE/v1/redemption/redeem \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{ "code": "A5F3BBFF967CD2F3", "amount": { "amount": 1500, "currency": "EUR" }, "pos_id": "POS-A12" }'
```

Full details: [`POST /redemption/redeem`](/redemption/redeem).

### 5. Goods returned → `refund`

The refund reverses a specific previous redemption — by `txn_id`, not
by the voucher code — so a partial refund cannot accidentally credit a
different voucher in the same till.

```bash
curl -sX POST $BASE/v1/redemption/refund \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{ "original_txn_id": "txn_2ad19f0c", "amount": { "amount": 1500, "currency": "EUR" }, "pos_id": "POS-A12", "reason": "return" }'
```

Full details: [`POST /redemption/refund`](/redemption/refund).

## Rate limits to know about

- **600 / min** per client across the redemption plane.
- **5 / min** per voucher on `check`.
- **10 / min** per voucher on `redeem`.

A token endpoint bucket of **30 / min per IP** sits in front of all of
this — the token cache exists precisely so a busy store never hits it.

See [Rate limits](/redemption/rate-limits) for the full table and the
`Retry-After` semantics.

## POS-specific gotchas

- **Idempotency-Key is your friend on flaky links.** A till that loses
  network between sending and reading the response can re-send the
  *same* key and read the original result. Use one new UUID per
  cart-line action; reuse it on retry of the same action.
- **The voucher's `code` is a credit-card-class secret.** Don't log it,
  don't print it on the receipt, don't store it past the redemption.
  The server returns a `masked_code` for receipt printing.
- **Customer-bound vouchers** *(Phase 5)*. If the customer scans a
  loyalty card instead of a voucher, you'll call
  [`POST /redemption/customer-vouchers`](/customer-bound/lookup)
  and use the returned **handles** instead of plain codes. Handles are
  store-bound and ~20-minute-lived — see [Code vs.
  handle](/redemption/code-vs-handle).

## Where to look next

- [Concepts](/getting-started/concepts) — voucher · batch · channel · ledger
- [Handling voucher codes](/security/code-handling) — what to do, and not do, with `code`
- [Reference: OpenAPI](/reference/openapi) — the contract you can generate a client against
