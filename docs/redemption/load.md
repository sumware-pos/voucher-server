# `POST /v1/redemption/load`

<Badge type="tip" text="POS · trusted" />
<Badge type="danger" text="eCom · not allowed" />
&nbsp; · &nbsp; *Scope:* `load` &nbsp; · &nbsp; *Plane:* `redemption`

::: warning POS-only
eCom clients are not granted the `load` scope. Use a POS-class client
provisioned separately for any first-sale or recharge flow.
:::

Sell a fresh voucher or recharge an existing one. Both go through the
same endpoint — the server decides which it is from the voucher's
current state and policy.

## When to call

- **Initial sale.** A customer buys a fixed-denomination €50 gift card,
  or a flexible voucher loaded with the requested amount.
- **Recharge.** An already-sold voucher gets topped up — permitted only
  by the voucher's `recharge_policy` (`never` / `when_empty` /
  `below_threshold` / `anytime`).

The ledger entry's `origin` records which it was (`initial_sale` /
`recharge`) so reports can tell first sales from top-ups apart.

## Request

::: code-group

```bash [curl — fixed-denomination sale]
curl -sX POST $BASE/v1/redemption/load \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{ "code": "A5F3BBFF967CD2F3", "pos_id": "POS-03" }'
```

```bash [curl — flexible €30 sale]
curl -sX POST $BASE/v1/redemption/load \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{
        "code": "A5F3BBFF967CD2F3",
        "amount": { "amount": 3000, "currency": "EUR" },
        "pos_id": "POS-03"
      }'
```

```bash [curl — recharge €20]
curl -sX POST $BASE/v1/redemption/load \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{
        "code": "A5F3BBFF967CD2F3",
        "amount": { "amount": 2000, "currency": "EUR" },
        "pos_id": "POS-03"
      }'
```

```bash [curl — handle (customer-bound)]
curl -sX POST $BASE/v1/redemption/load \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{
        "voucher_handle": "vh_91c8d4e6f2a3b5c8d1e4f7a2b6c9d3e5",
        "pos_id":         "POS-03"
      }'
```

:::

| Field | Required | Notes |
|---|---|---|
| Header `Idempotency-Key` | **yes** | A fresh UUID per intent. A retry of the same key returns the original result. |
| `code` | one of `code` / `voucher_handle` | The voucher's code. |
| `voucher_handle` | one of `code` / `voucher_handle` | Ephemeral handle from the customer-voucher lookup. `masked_code` is then empty on the response. |
| `amount` | conditional | Omit on a fixed-denomination **initial sale** (the denomination is used). Required on a flexible-value sale and on every recharge. If supplied on a fixed sale, must equal the denomination exactly. |
| `pos_id` | optional, recommended | Which terminal made the call. Audited. |

## Response

```json
{
  "txn_id":        "txn_42f9",
  "voucher_ref":   "9d2f4a6f12c34c0eaba33d8c7b27cd11",
  "kind":          "payment",
  "loaded":        { "amount": 5000, "currency": "EUR" },
  "balance_after": { "amount": 5000, "currency": "EUR" },
  "voucher_state": "sold",
  "masked_code":   "XXXXXXXXXXXXD2F3"
}
```

`masked_code` is the canonical voucher code with all but the last 4
chars X-ed — print it next to `txn_id` on the sale receipt so the
customer can identify the transaction without the secret being exposed.
See the [Redeem](/redemption/redeem#printing-on-the-receipt) page for
the receipt-formatting note.

`voucher_state` after the call:

- `sold` — the initial sale just happened, or a recharge on a voucher
  that had no redemption history.
- `partially_redeemed` — a recharge that brought balance back to a
  voucher with redemption history.

## Errors

| HTTP | `code` | When |
|---|---|---|
| 400 | `invalid_request` | Missing `Idempotency-Key`; neither `code` nor `voucher_handle`; both supplied; mismatched amount on a fixed-denomination sale; non-positive amount. |
| 401 | `unauthenticated` | JWT missing, invalid, or expired. |
| 404 | `voucher_not_found` | No voucher matches the code. |
| 404 | `voucher_handle_invalid` | Handle path: unknown, expired, or wrong-store. |
| 409 | `voucher_invalid` | The issuance signature does not verify. |
| 409 | `voucher_revoked` / `voucher_blocked` / `voucher_expired` | The voucher cannot be sold or recharged. |
| 409 | `recharge_not_allowed` | The voucher's `recharge_policy` does not permit this top-up (e.g. `when_empty` while balance > 0). |
| 429 | `rate_limited` | Per-client 600/min or per-IP 60/sec at the edge. |

## Recharge policies in one paragraph

The recharge path consults the voucher's `recharge_policy`:

- `never` — recharge always rejected (`recharge_not_allowed`).
- `when_empty` — allowed only when balance is exactly 0.
- `below_threshold` — allowed only when balance < `recharge_threshold`.
- `anytime` — always allowed.

The policy is configured per batch by HQ; integrators do not set it.
