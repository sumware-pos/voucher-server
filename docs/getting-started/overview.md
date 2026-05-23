# Overview

The SUMWARE voucher service is the back-end behind every gift card, in-store
credit, employee discount fund, promo coupon, and loyalty voucher in the
**dress to impress** retail chain. Integrators talk to it over a small,
stable HTTP API.

## Who this documentation is for

- **POS vendors** wiring a cash desk to check / load / redeem / refund
  vouchers.
- **eCom adapters** — Shopify, Magento, or a custom storefront — accepting
  vouchers in online checkout.
- **CRM / loyalty integrations** — assigning bound vouchers to customer
  accounts and looking them up at the till *(Phase 5)*.

The portal assumes you can sign a request and parse JSON. No SDK is
required — every endpoint is documented with copy-pasteable examples in
seven languages (`curl`, `node`, `axios`, `js`, `go`, `csharp`, `rust`).

## The mental model in two minutes

A **voucher** has a code, a balance, a state, and a ledger of every
transaction against it. Vouchers come from **batches** that an HQ admin
configured: their format (numbering scheme), denomination plan, validity
window, channel rules (POS only / eCom too / both), value caps, and
recharge policy.

Two channels matter at runtime:

- `pos` — a cashier scans the voucher; code-only, no PIN.
- `ecom` — an online shopper enters the code; the server enforces the PIN
  with a 5-attempt / 15-minute lockout.

Five public-plane endpoints cover the whole life of a transaction:

| Endpoint | When the POS / eCom calls it |
|---|---|
| `POST /v1/auth/token` | Once per cart, to swap the API key for a 15-minute JWT. |
| `POST /v1/redemption/check` | "What's on this voucher?" — and optionally, "lock it to my store while I ring up the rest of the basket". |
| `POST /v1/redemption/load` | Initial sale of a voucher, or a recharge of one. |
| `POST /v1/redemption/redeem` | Apply a value voucher as payment, or trigger a promo. |
| `POST /v1/redemption/refund` | Goods returned — reverse the redemption back onto the voucher. |

Two redemption *paths* exist depending on how you identified the voucher:

- **Plain voucher code** — the customer scanned a voucher.
- **Ephemeral voucher handle** — the customer scanned a loyalty card, and
  the server gave you back per-voucher handles in the lookup response
  *(Phase 5)*.

Read [Code vs. handle](/redemption/code-vs-handle) before you start.

## Next

1. [Concepts](/getting-started/concepts) — the vocabulary the API uses.
2. [Environments](/getting-started/environments) — sandbox vs. production.
3. [Quickstart](/getting-started/quickstart) — issue a token, check a
   sandbox voucher.
