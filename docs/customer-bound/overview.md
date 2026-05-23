# Customer-bound flow — overview

::: info Phase 5
The customer-bound flow ships in **Phase 5**. This section is the
contract preview and the integration shape; concrete endpoints and
samples land when Phase 5 is built.
:::

A customer-bound voucher is a voucher that belongs to a **loyalty
account** — typical examples are loyalty rewards, birthday vouchers,
employee-discount funds, and refund-as-store-credit settlements.

The flow differs from the plain-code path in two ways:

1. The identifier the POS holds is a **scanned loyalty card**, not a
   voucher.
2. The voucher service returns **ephemeral handles** for the customer's
   bound vouchers; the POS redeems by handle.

## The flow

```
   ┌─────────────────────────────────────────────────────┐
   │   Cashier scans the loyalty card                    │
   └─────────────────────────────────────────────────────┘
                            │
                            ▼
   POST /v1/redemption/customer-vouchers
         { card_number: "LC-..." }
                            │
                            ▼
   200 { vouchers: [
            { voucher_handle: "vh_…", kind: "payment",
              balance: …, label: "Birthday voucher", … },
            { voucher_handle: "vh_…", kind: "promo",
              promo: { promo_id: "BDAY-20" }, … } ] }
                            │
                            ▼
   Cashier picks one with the customer
                            │
                            ▼
   POST /v1/redemption/redeem
         { voucher_handle: "vh_…", amount: …, pos_id: … }
                            │
                            ▼
   Voucher debited; ledger entry written.
```

## What is new in this section

- **Customer accounts and cards** — a customer is a real entity in the
  voucher service, with a stable account number, an external CRM id, a
  primary loyalty card, and zero or more **alias cards** (preprinted
  replacements the cashdesk hands out when a customer forgets their
  loyalty card). See [Accounts & cards](/customer-bound/accounts-and-cards).
- **Lookup endpoint** — `POST /v1/redemption/customer-vouchers` takes
  a scanned card number and returns the customer's eligible bound
  vouchers, each with a fresh handle. See [Lookup](/customer-bound/lookup).
- **Handles** — store-bound, ~20-minute-lived, opaque references to a
  voucher. See [Handles](/customer-bound/handles).
- **Refund as store credit** — a return can optionally settle as a
  **new customer-bound voucher** loaded onto the loyalty account, in
  place of cash back or a paper voucher. The cashier chooses the
  settlement target at refund time.

## What is the same as the plain-code path

- Authentication (JWT, channel binding, store binding).
- Idempotency.
- The shape of the `redeem` and `refund` response bodies.
- The fault codes and HTTP status mapping.

The only thing that changes is the voucher-identifier field: `code` →
`voucher_handle`. Every other piece of integration code stays.
