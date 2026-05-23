# Lookup — customer vouchers by card

::: info Phase 5 scaffold
Contract preview; the live endpoint, schemas, and samples land when
Phase 5 ships.
:::

`POST /v1/redemption/customer-vouchers` resolves a scanned card number
to the customer's bound vouchers. Available on both **POS** and **eCom**
channels.

## When to call

- Right after the cashier scans a loyalty card.
- At eCom checkout, after the customer signed in or supplied their
  loyalty account.

## Request shape

```json
{
  "card_number": "LC-92F1-44A3",
  "store_id":    "ST-001",
  "pos_id":      "POS-03"
}
```

## Response shape

```json
{
  "customer_account_no": "CUST-558210",
  "display_name":        "Jane Doe",
  "vouchers": [
    {
      "voucher_handle": "vh_91c8d4e6f2a3b5c8d1e4f7a2b6c9d3e5",
      "kind":           "payment",
      "label":          "Birthday voucher",
      "state":          "sold",
      "balance":        { "amount": 1000, "currency": "EUR" },
      "valid_from":     "2026-05-01T00:00:00Z",
      "valid_to":       "2027-05-01T00:00:00Z"
    },
    {
      "voucher_handle": "vh_4f7a2b6c9d3e5f891c8d4e6f2a3b5c8d",
      "kind":           "promo",
      "label":          "-20% birthday",
      "state":          "active",
      "promo":          { "promo_id": "BDAY-20" }
    }
  ]
}
```

::: warning Codes are never returned
The response carries **`voucher_handle`** — not the underlying voucher
`code`. The POS never sees the redeemable secret. See
[Code vs. handle](/redemption/code-vs-handle) and the
[Handle lifecycle](/security/handle-lifecycle).
:::

## Expired-voucher visibility

A configurable policy (set per voucher type on the loyalty class) governs
what happens to vouchers past their validity window:

- `show` — returned in the list with their validity period and a state
  of `expired`, so the cashier can explain why they cannot redeem.
- `hide` — omitted entirely.

The policy is set HQ-side; the response shape stays the same.

## What the handles let you do

A handle returned here can be passed to `check`, `redeem`, and `refund`
**from the same store**, for ~20 minutes. After expiry, repeat the
lookup to get a fresh set.

## Errors

| HTTP | `code` | When |
|---|---|---|
| 401 | `unauthenticated` | JWT missing/invalid. |
| 404 | `customer_not_found` | No active card matches the scanned number. Minimal body. |
| 429 | `rate_limited` | Per-card and per-client buckets. |
