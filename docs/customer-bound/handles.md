# Voucher handles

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
| Wire shape | Opaque string, `vh_` prefix + 64 hex chars |
| Lifetime | ~20 minutes (`DefaultHandleTTL`) |
| Issued by | `POST /v1/redemption/customer-vouchers`, one per bound voucher |
| Bound to | The **store** that performed the lookup (the JWT's `store_id`, or the explicit `store_id` in the lookup body) |
| Replaceable | Yes — re-do the lookup to get a fresh handle |
| Storage | Only an HMAC is persisted; the plaintext is shown once |

## Where you pass a handle

Use `voucher_handle` in place of `code`:

```json
{
  "voucher_handle": "vh_91c8d4e6f2a3b5c8d1e4f7a2b6c9d3e5",
  "amount":         { "amount": 1000, "currency": "EUR" },
  "pos_id":         "POS-03"
}
```

Endpoints that accept a handle:

- `POST /v1/redemption/check`  — same behaviour as the code path
- `POST /v1/redemption/load`   — first-sale or recharge of a bound
  voucher; PIN policy unchanged
- `POST /v1/redemption/redeem` — value or promo redemption

`POST /v1/redemption/refund` is keyed on `original_txn_id` and does
not take a code or handle. `POST /v1/redemption/refund-to-credit`
takes a `customer_account_id` instead of a handle, because the
target voucher is freshly issued — see
[Refund as store credit](/customer-bound/overview).

::: warning Exactly one of code / voucher_handle
Mixing both fields on the same request yields
`400 invalid_request` — they identify different things and the
server refuses to guess which to use.
:::

## When a handle stops working

All three of these collapse to **`404 voucher_handle_invalid`** —
the endpoint cannot be used to enumerate or to tell the reasons
apart:

- The handle has expired (~20 minutes past lookup time).
- The handle was issued to a different store.
- The handle does not exist.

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

## On the receipt

The handle path returns an **empty `masked_code`** in
`load` / `redeem` responses (no plaintext code is materialised on the
server for handle-issued operations). Print the `voucher_ref`
instead — it is stable, non-secret, and identifies the voucher for
support lookups.
