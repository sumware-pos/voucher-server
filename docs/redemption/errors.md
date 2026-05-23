# Errors

Every error response uses the same envelope:

```json
{ "error": { "code": "voucher_not_found", "message": "no voucher matches this code" } }
```

The HTTP status reflects the broad category; the `code` is what your
integration switches on. Codes are **stable** — they are part of the
contract.

## Complete table

| HTTP | `code` | Meaning |
|---|---|---|
| 400 | `invalid_request` | Body/header is not well-formed (missing required field, malformed money object, missing Idempotency-Key, …). The `message` tells you which. |
| 401 | `unauthenticated` | JWT missing, malformed, expired, or rejected. Uniform — the body will not say which. Exchange the API key for a fresh token and retry once. |
| 402 | `insufficient_balance` | Redemption amount > voucher balance. The `message` carries balance and requested amount. |
| 403 | `pin_required` | eCom call without a PIN. |
| 403 | `pin_invalid` | Wrong PIN. The `message` carries `N attempt(s) remaining`. |
| 403 | `pin_locked` | 5 wrong PINs → the voucher's PIN is locked for 15 minutes. |
| 403 | `forbidden` | The token lacks the right or scope for this endpoint (admin plane only). |
| 404 | `voucher_not_found` | No voucher matches `code` / `voucher_handle`. Minimal body — the endpoint will not enumerate live identifiers. |
| 404 | `txn_not_found` | `original_txn_id` is unknown or not a refundable redemption. |
| 409 | `voucher_not_active` | The voucher cannot yet be sold/redeemed (state `generated`, `reserved`, `printed`, `exported`, …). |
| 409 | `voucher_expired` | Past `valid_to`, or marked `expired`. |
| 409 | `voucher_revoked` | Voucher revoked, or marked `lost_stolen`. |
| 409 | `voucher_blocked` | Temporarily blocked by admin action. |
| 409 | `voucher_locked` | A store-scoped check-lock is in force; this store does not hold it. |
| 409 | `voucher_invalid` | The voucher's issuance signature does not verify. This is forensic — should not occur in healthy traffic. |
| 409 | `channel_not_allowed` | The voucher's `redeem_channels` doesn't include the JWT's channel. PIN-less vouchers are POS-only by design. |
| 409 | `recharge_not_allowed` | The voucher's recharge policy doesn't permit this top-up. |
| 409 | `value_cap_reached` | The redemption would push cumulative use past `value_cap_minor`. |
| 409 | `promo_already_used` | Single-use promo already used. |
| 409 | `promo_cap_reached` | Multi-use promo hit its `promo_usage_cap`. |
| 409 | `refund_exceeds_original` | Refund > the redemption's unrefunded remainder. |
| 409 | `currency_mismatch` | Request currency ≠ voucher currency. (EUR-only at launch — practically: don't send anything else.) |
| 409 | `idempotency_conflict` | Reserved. Will surface if a future server-side semantic change forbids reusing a key across different intents. |
| 429 | `rate_limited` | Per-voucher, per-client, or per-IP bucket exhausted. The `Retry-After` header gives a hint in seconds. |

## When to retry — automatically

Only these codes are safe to retry without changing the request:

- **`unauthenticated`** — exchange the API key once and retry once. If
  it fails again, surface to the operator.
- **`rate_limited`** — wait `Retry-After` and try again. Exponential
  backoff if the header is missing.
- Network errors and 5xx — the standard retry-with-the-same-
  Idempotency-Key pattern (see [Idempotency](/redemption/idempotency)).

Every other code is **terminal** for that intent — the caller decides
what to do (show the customer, escalate, take a different payment).

## Minimal-body responses

Two responses are deliberately terse:

- `404 voucher_not_found`
- `404 txn_not_found`

The body is `{"error":{"code":...,"message":"…"}}` with no extra
detail. The endpoints will not confirm whether *any* voucher / txn id
might have been close — they are not existence oracles.
