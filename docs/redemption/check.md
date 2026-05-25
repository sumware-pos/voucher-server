# `POST /v1/redemption/check`

<Badge type="tip"     text="POS · trusted" />
<Badge type="warning" text="eCom · untrusted (PIN required)" />
&nbsp; · &nbsp; *Scope:* `check` &nbsp; · &nbsp; *Plane:* `redemption`

Inspect a voucher's state and balance. **POS-only** parameter
`lock_minutes` additionally places a store-scoped check-lock on the
voucher.

## When to call

- At the start of a transaction, to show the cashier / shopper the
  current balance.
- Immediately before `redeem`, when the cart took a long time to
  assemble — so a balance that was checked five minutes ago hasn't been
  drained on another channel meanwhile.

## Request

::: code-group

```bash [curl — plain code]
curl -sX POST $BASE/v1/redemption/check \
  -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' \
  -d '{ "code": "A5F3BBFF967CD2F3" }'
```

```bash [curl — POS, place lock]
curl -sX POST $BASE/v1/redemption/check \
  -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' \
  -d '{ "code": "A5F3BBFF967CD2F3", "lock_minutes": 5 }'
```

```bash [curl — eCom with PIN]
curl -sX POST $BASE/v1/redemption/check \
  -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' \
  -d '{ "code": "A5F3BBFF967CD2F3", "pin": "48213" }'
```

```bash [curl — handle (customer-bound)]
curl -sX POST $BASE/v1/redemption/check \
  -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' \
  -d '{ "voucher_handle": "vh_91c8d4e6f2a3b5c8d1e4f7a2b6c9d3e5" }'
```

:::

| Field | Required | Notes |
|---|---|---|
| `code` | yes (one of `code` / `voucher_handle`) | The plain voucher code. Treat as a secret. |
| `voucher_handle` | yes (one of `code` / `voucher_handle`) | The ephemeral handle from the customer-voucher lookup *(Phase 5)*. |
| `pin` | when JWT channel = `ecom` | 4–8 digits depending on the batch. |
| `lock_minutes` | POS only | 1–60. Places a check-lock to this store for that many minutes. eCom and other stores are then refused redemption on this voucher until the lock expires; this store is unaffected. |

## Response

```json
{
  "voucher_ref": "9d2f4a6f12c34c0eaba33d8c7b27cd11",
  "kind": "payment",
  "state": "sold",
  "balance": { "amount": 5000, "currency": "EUR" },
  "valid_from": null,
  "valid_to": null,
  "locked_until": null
}
```

When a lock was placed:

```json
{
  "voucher_ref": "9d2f4a6f12c34c0eaba33d8c7b27cd11",
  "kind": "payment",
  "state": "sold",
  "balance": { "amount": 5000, "currency": "EUR" },
  "locked_until": "2026-05-23T14:32:11Z"
}
```

| Field | Meaning |
|---|---|
| `voucher_ref` | Stable, opaque, non-redeemable id. Safe to log. |
| `kind` | `payment` / `discount` for value vouchers, `promo` for promo vouchers. |
| `state` | `generated · active · sold · partially_redeemed · empty · exhausted · expired · blocked · revoked · lost_stolen`. |
| `balance` | Present for value vouchers. |
| `valid_from`, `valid_to` | Validity window; either may be `null`. |
| `locked_until` | Non-null when a check-lock is in force (whether you just placed it or someone else did). |

## Errors

| HTTP | `code` | When |
|---|---|---|
| 400 | `invalid_request` | Missing `code`; `lock_minutes` out of range; `lock_minutes` set on eCom. |
| 401 | `unauthenticated` | JWT missing, invalid, or expired. |
| 403 | `pin_required` | eCom call without `pin`. |
| 403 | `pin_invalid` | Wrong PIN; counts toward the 5-attempt lockout. |
| 403 | `pin_locked` | The voucher's PIN is locked for 15 minutes. |
| 404 | `voucher_not_found` | No voucher matches the code. Minimal body — the endpoint will not enumerate live codes. |
| 404 | `voucher_handle_invalid` | Handle path: unknown, expired, or wrong-store. Same minimal body. |
| 409 | `voucher_locked` | Lock requested by another store. |
| 409 | `voucher_invalid` | The voucher's issuance signature does not verify. |
| 429 | `rate_limited` | Per-voucher 5/min or per-client 600/min. `Retry-After` header. |
