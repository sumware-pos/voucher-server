# Lookup — customer vouchers by card

`POST /v1/redemption/customer-vouchers` resolves a scanned loyalty
card to the customer's bound vouchers and mints one fresh ephemeral
handle per voucher. Available on **POS** and **eCom** channels.

## When to call

- Right after the cashier scans a loyalty card.
- At eCom checkout, after the customer signed in or supplied their
  loyalty account.

## Request

```bash
curl -sX POST $BASE/v1/redemption/customer-vouchers \
  -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' \
  -d '{ "card_number": "LC-92F1-44A3", "pos_id": "POS-03" }'
```

| Field | Required | Notes |
|---|---|---|
| `card_number` | yes | The scanned card. Variants with or without grouping dashes canonicalise to the same record. |
| `store_id` | optional | Falls back to the JWT's `store_id` when omitted. Used as the handles' store-binding. |
| `pos_id`   | optional | Audited. |

## Response

```json
{
  "account": {
    "status":       "active",
    "country":      "AT",
    "account_type": "private"
  },
  "vouchers": [
    {
      "voucher_ref": "9d2f4a6f12c34c0eaba33d8c7b27cd11",
      "kind":        "payment",
      "state":       "sold",
      "balance":     { "amount": 1000, "currency": "EUR" },
      "valid_to":    "2027-05-01T00:00:00Z",
      "handle":      "vh_91c8d4e6f2a3b5c8d1e4f7a2b6c9d3e5"
    },
    {
      "voucher_ref": "1a7cc88e91a04f5b9d6c8e72fa2b1c44",
      "kind":        "promo",
      "state":       "active",
      "handle":      "vh_4f7a2b6c9d3e5f891c8d4e6f2a3b5c8d"
    }
  ],
  "handles_expire_at": "2026-05-25T14:52:11Z"
}
```

::: warning Codes are never returned
The response carries **`handle`** — the underlying voucher `code` is
never exposed. The POS drives every subsequent operation with the
handle. See [Code vs. handle](/redemption/code-vs-handle) and the
[Handle lifecycle](/security/handle-lifecycle).
:::

::: info No PII
By design the response carries no name, email, or address. The
service stores only what the operational path needs (status, country,
account type, card-number HMACs). The CRM remains the authoritative
source for display data.
:::

### Corporate envelope

When the scanned card belongs to a **corporate** account
(`account_type=corporate`), the response additionally carries the
firm header and its active condition rules so the basket-level promo
engine can fire firm-specific rules without a second round-trip:

```json
{
  "account":   { "status": "active", "country": "AT", "account_type": "corporate" },
  "corporate": {
    "id":   "1a7cc88e91a04f5b9d6c8e72fa2b1c44",
    "kind": "firma",
    "name": "Hervis AT",
    "conditions": [
      { "kind": "basket_percent_off", "params": { "percent": 5 } }
    ]
  },
  "vouchers":          [],
  "handles_expire_at": "2026-05-25T14:52:11Z"
}
```

## Expired-voucher visibility

A per-batch policy (`expired_visibility`) governs what happens to
vouchers past their validity window:

- `show` — returned in the list with `state: "expired"`, so the
  cashier can explain why they cannot redeem.
- `hide` — omitted entirely.

The policy is set HQ-side; the response shape stays the same.

## What the handles let you do

A handle returned here can be passed as `voucher_handle` to
**check / load / redeem** for ~20 minutes, **from the same store** that
performed the lookup. After expiry, repeat the lookup to get a fresh
set.

## Errors

| HTTP | `code` | When |
|---|---|---|
| 400 | `invalid_request` | `card_number` missing. |
| 401 | `unauthenticated` | JWT missing/invalid. |
| 404 | `voucher_not_found` | No active card matches; the card is inactive; the account is forgotten. All three collapse to one shape — the endpoint is not an oracle. |
| 409 | `country_not_allowed` | The JWT's country and the customer's country differ (both set). |
| 429 | `rate_limited` | Per-card 20/min plus the per-client redemption bucket. |
