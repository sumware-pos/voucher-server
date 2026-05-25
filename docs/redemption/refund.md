# `POST /v1/redemption/refund`

<Badge type="tip"     text="POS · trusted" />
<Badge type="warning" text="eCom · untrusted" />
&nbsp; · &nbsp; *Scope:* `refund` &nbsp; · &nbsp; *Plane:* `redemption`

Reverse a redemption — re-credit the refunded amount onto the **same**
voucher the value was redeemed from. Several refunds may reverse one
redemption; the total cannot exceed the redemption's unrefunded
remainder.

A refund posts a `refund` ledger entry referencing the original
redemption's `txn_id`. It also reduces the voucher's cumulative
`value_used_minor` — so a refund can lift a voucher back out of its
value cap.

::: tip Refund settles onto a voucher, not cash
The service does **not** issue cash refunds. The refunded value goes
back onto the voucher it came from. The Phase-5 alternative — issuing
the refund as a fresh customer-bound voucher onto the customer's
loyalty account — is documented in the customer-bound section once it
ships.
:::

## When to call

- The goods are returned and the original payment was a voucher.
- The transaction must be voided — call refund with the full amount.

## Request

::: code-group

```bash [curl — partial]
curl -sX POST $BASE/v1/redemption/refund \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{
        "original_txn_id": "txn_7f31",
        "amount": { "amount": 1500, "currency": "EUR" },
        "pos_id": "POS-03",
        "reason": "return — item ABC-12"
      }'
```

```bash [curl — full (omit amount)]
curl -sX POST $BASE/v1/redemption/refund \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{ "original_txn_id": "txn_7f31", "reason": "return" }'
```

:::

| Field | Required | Notes |
|---|---|---|
| Header `Idempotency-Key` | **yes** | Fresh UUID per intent. |
| `original_txn_id` | yes | The `txn_id` from the original `redeem` response. |
| `amount` | optional | Omit to refund the redemption's **whole remainder** (initial value minus everything already refunded against it). When supplied, must be ≤ remainder. |
| `pos_id` | optional, recommended | Audited. |
| `reason` | optional | Free-text, audited; useful for back-office reconciliation. |

## Response

```json
{
  "txn_id":        "txn_9c54",
  "voucher_ref":   "9d2f4a6f12c34c0eaba33d8c7b27cd11",
  "refunded":      { "amount": 3000, "currency": "EUR" },
  "balance_after": { "amount": 5000, "currency": "EUR" },
  "voucher_state": "partially_redeemed"
}
```

The voucher's state after a refund is always `partially_redeemed` — the
voucher has redemption *and* refund history, and a positive balance.

## Errors

| HTTP | `code` | When |
|---|---|---|
| 400 | `invalid_request` | Missing `Idempotency-Key`; missing `original_txn_id`; negative amount. |
| 401 | `unauthenticated` | JWT missing, invalid, or expired. |
| 404 | `txn_not_found` | `original_txn_id` is unknown or not a refundable redemption (loads, refunds, and promo triggers are not refundable). Minimal body — the endpoint will not enumerate live txn ids. |
| 409 | `refund_exceeds_original` | The refund would exceed the redemption's unrefunded remainder. The message carries the remaining headroom. |
| 429 | `rate_limited` | Per-client 600/min. `Retry-After` header. |

## Idempotent retries

Identical to redeem: same `Idempotency-Key` on the same voucher returns
the stored result; balance is not credited twice.
