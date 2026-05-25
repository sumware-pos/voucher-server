# `POST /v1/redemption/redeem`

<Badge type="tip"     text="POS · trusted" />
<Badge type="warning" text="eCom · untrusted (PIN required)" />
&nbsp; · &nbsp; *Scope:* `redeem` &nbsp; · &nbsp; *Plane:* `redemption`

Redeem value from a value voucher, or trigger a promo voucher. The
response shape carries `kind` so the POS knows whether to book the
amount as a tender line, apply it as a discount, or use the promo
descriptor to mark a campaign as used.

## When to call

- The customer is paying with a voucher (`kind=payment`).
- The customer's voucher is a money-off discount (`kind=discount`).
- The customer is using a promo voucher / coupon (`kind=promo`).

## Request

::: code-group

```bash [curl — value, partial]
curl -sX POST $BASE/v1/redemption/redeem \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{
        "code": "A5F3BBFF967CD2F3",
        "amount": { "amount": 3000, "currency": "EUR" },
        "pos_id": "POS-03"
      }'
```

```bash [curl — eCom with PIN]
curl -sX POST $BASE/v1/redemption/redeem \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{
        "code": "A5F3BBFF967CD2F3",
        "pin":  "48213",
        "amount": { "amount": 1500, "currency": "EUR" }
      }'
```

```bash [curl — promo trigger]
curl -sX POST $BASE/v1/redemption/redeem \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{ "code": "A5F3BBFF967CD2F3", "pos_id": "POS-03" }'
```

```bash [curl — handle (customer-bound)]
curl -sX POST $BASE/v1/redemption/redeem \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{
        "voucher_handle": "vh_91c8d4e6f2a3b5c8d1e4f7a2b6c9d3e5",
        "amount": { "amount": 2000, "currency": "EUR" },
        "pos_id": "POS-03"
      }'
```

:::

| Field | Required | Notes |
|---|---|---|
| Header `Idempotency-Key` | **yes** | Fresh UUID. A retry returns the original `txn_id`. |
| `code` | one of `code` / `voucher_handle` | Plain voucher code. |
| `voucher_handle` | one of `code` / `voucher_handle` | Ephemeral handle from the customer-voucher lookup. `masked_code` is then empty on the response. |
| `pin` | when JWT channel = `ecom` | 4–8 digits. |
| `amount` | required for value vouchers, omitted for promo | Minor units + currency. |
| `pos_id` | optional, recommended | Audited. |

## Response — value voucher

```json
{
  "txn_id":        "txn_7f31",
  "voucher_ref":   "9d2f4a6f12c34c0eaba33d8c7b27cd11",
  "kind":          "payment",
  "redeemed":      { "amount": 3000, "currency": "EUR" },
  "balance_after": { "amount": 2000, "currency": "EUR" },
  "voucher_state": "partially_redeemed",
  "masked_code":   "XXXXXXXXXXXXD2F3"
}
```

### Printing on the receipt

`masked_code` is the canonical voucher code with all but the last four
characters X-ed — exactly what to print on the receipt next to `txn_id`.
A customer or auditor can match the receipt against the transaction
without ever exposing the redemption secret.

```text
TX:      txn_7f31
Voucher: XXXX-XXXX-XXXX-D2F3      ← masked_code, grouped by 4 for display
Amount:  €30,00
```

The POS may insert its own grouping (the underlying `masked_code` is
ungrouped — the leading characters are `X`, the last four are the
voucher's tail). On a refund of this redemption you reference
`txn_id`, not the voucher code.

`voucher_state` after a value redeem:

- `partially_redeemed` — balance > 0 and cap not yet reached.
- `empty` — balance reached 0.
- `exhausted` — the voucher's cumulative value cap was reached exactly.

## Response — promo voucher

```json
{
  "txn_id":        "txn_88a0",
  "voucher_ref":   "1a7cc88e91a04f5b9d6c8e72fa2b1c44",
  "kind":          "promo",
  "promo":         { "promo_id": "XMAS-3FOR2" },
  "voucher_state": "exhausted"
}
```

- Single-use promo → `voucher_state = "exhausted"` after the first use.
- Multi-use with a cap → `"active"` while uses remain, `"exhausted"` once
  the cap is hit.
- Multi-use uncapped → stays `"active"` indefinitely.

The POS reads `kind`:

- `payment` — book a tender line for `redeemed.amount` (no VAT at tender).
- `discount` — apply as a discount on the goods.
- `promo` — apply the campaign tagged by `promo.promo_id`.

**Keep `txn_id`** — it is the input to refund.

## Errors

| HTTP | `code` | When |
|---|---|---|
| 400 | `invalid_request` | Missing `Idempotency-Key`; missing `code` / `voucher_handle`; non-positive amount; amount on a promo. |
| 401 | `unauthenticated` | JWT missing, invalid, or expired. |
| 402 | `insufficient_balance` | Balance < requested amount. The body carries `balance` in `message`. |
| 403 | `pin_required` / `pin_invalid` / `pin_locked` | eCom PIN path; see [PIN handling](/security/pin-handling). |
| 404 | `voucher_not_found` | No voucher matches the code. |
| 404 | `voucher_handle_invalid` | Handle path: unknown, expired, or wrong-store. |
| 409 | `voucher_locked` | Locked to another store by a recent `check?lock_minutes=…`. |
| 409 | `voucher_revoked` / `voucher_expired` / `voucher_blocked` | Terminal voucher state. |
| 409 | `channel_not_allowed` | The voucher's `redeem_channels` does not include the JWT's channel. |
| 409 | `value_cap_reached` | Cumulative redeemed value would exceed `value_cap_minor`. Try a smaller amount. |
| 409 | `promo_already_used` | Single-use promo, already used. |
| 409 | `promo_cap_reached` | Multi-use promo, usage cap hit. |
| 429 | `rate_limited` | Per-voucher 10/min or per-client 600/min. `Retry-After` header. |

## Idempotency — what "retry" really means

If your call times out, the next call with **the same Idempotency-Key**
returns the original `Result` payload, exactly. The Result carries a
`replayed: true` field in some responses. The voucher is **never**
debited twice for the same key.

If you change the request body and reuse a key, the server returns the
**original** stored result for that key — your second body is ignored.
Do not reuse keys across different intents. See
[Idempotency](/redemption/idempotency).
