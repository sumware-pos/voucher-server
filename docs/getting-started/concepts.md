# Concepts

A small vocabulary you will see throughout this documentation and in every
response body.

## Voucher

A single, redeemable instrument with a code, a balance, a state, and a
**per-voucher ledger** of every transaction. A voucher belongs to one
batch, has one currency (EUR at launch), and either a fixed denomination
or a flexible amount that is set at the point of sale.

## Batch

The HQ-side configuration object that mints vouchers. A batch carries the
denomination plan, the format (numbering scheme), the validity window, the
**redeem channels** (`pos` / `ecom` / both), the recharge policy, optional
PIN policy, optional value cap, and — for promo batches — the
single-use / multi-use rule.

You will rarely see batches at integration time; their effects show up on
the voucher.

## Channel

`pos` or `ecom` — set on the JWT you receive at token exchange. The same
voucher service serves both; channel decides PIN policy and which
vouchers can be redeemed (some batches are POS-only by design).

## Plane

The voucher service has two HTTP planes:

- **Public plane** (`/v1/auth/*`, `/v1/redemption/*`) — Internet-facing,
  what this documentation covers.
- **Admin plane** (`/v1/admin/*`) — HQ / IP-allowlisted, used by the
  admin cockpit. Not covered here.

## `voucher_ref` vs `code` vs handle

| Field | What it is | Use it to |
|---|---|---|
| `code` | The scannable voucher number on the printed instrument. **Secret.** | Identify a voucher you scanned. |
| `voucher_ref` | The voucher's opaque hex id. **Not redeemable on its own.** | Display & logging; cross-reference with the admin overview. |
| `voucher_handle` *(Phase 5)* | An ephemeral, server-issued, opaque reference. | Identify a customer-bound voucher returned by the loyalty lookup. |

[Code vs. handle](/redemption/code-vs-handle) is the page you should read
once before you start integrating.

## `txn_id`

The ledger entry id of one transaction (a load, a redeem, a refund). It
looks like `txn_42f9` and is **stable** — refund uses the original
redemption's `txn_id` to reverse it.

## Idempotency-Key

A client-chosen UUID you send as a header on every mutating call. A retry
with the same key on the same voucher returns the original result and
does **not** act twice. Network retries are safe; double-charging the
voucher is impossible. Details on the [Idempotency](/redemption/idempotency)
page.

## State

Each voucher has a state out of:

`generated · active · sold · partially_redeemed · empty · exhausted ·
expired · blocked · revoked · lost_stolen`

You only see `sold` / `partially_redeemed` / `empty` / `exhausted` on
healthy redemption traffic; everything else is a fault you can react to
by reading the response's error `code`. See [Errors](/redemption/errors)
for the full table.
