# Voucher handles

::: info Phase 5 scaffold
Implementation contract preview.
:::

A **voucher handle** is the only voucher identifier the POS or eCom
sees in the customer-bound flow. It is the security perimeter that
keeps a non-secret card number from being exchanged for redeemable
secrets.

For the security-and-trade-offs view, read
[Handle lifecycle](/security/handle-lifecycle). This page is the
contract.

## Properties

| Property | Value |
|---|---|
| Wire shape | Opaque string, ~32 chars, `vh_` prefix |
| Format | URL-safe, no padding |
| Lifetime | ~20 minutes |
| Issued by | The voucher service, in the customer-vouchers lookup response |
| Bound to | The **store** that performed the lookup |
| Replaceable | Yes — re-do the lookup to get a fresh handle |

## Where you pass a handle

Anywhere the API accepts a voucher identifier in the customer-bound
flow, supply `voucher_handle` instead of `code`:

```json
{
  "voucher_handle": "vh_91c8d4e6f2a3b5c8d1e4f7a2b6c9d3e5",
  "amount":         { "amount": 1000, "currency": "EUR" },
  "pos_id":         "POS-03"
}
```

Endpoints that accept a handle:

- `POST /v1/redemption/check` (no body amount; same behaviour as the
  code path)
- `POST /v1/redemption/redeem`
- `POST /v1/redemption/refund` — when refunding a redemption that was
  done via a handle

`POST /v1/redemption/load` does **not** accept a handle: bound vouchers
are issued already loaded; the integrator does not "sell" them.

## When a handle stops working

The customer-bound endpoints return `404 voucher_not_found` (uniform
with the plain-code minimal body) when:

- The handle has expired (~20 minutes past lookup time).
- The handle was issued to a different store.
- The handle has been used and the action's idempotency window passed.

The recovery is always the same: **call the lookup again**.

## Refresh before payment

When the customer takes a noticeable time between balance display and
checkout (collecting more items, asking the cashier a question…), the
POS should call `check` with the handle right before `redeem`. The
call:

- Confirms the voucher hasn't been drained on another channel
  meanwhile.
- Refreshes the customer's view of the balance.
- Is cheap and rate-limited generously.
