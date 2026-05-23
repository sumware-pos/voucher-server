# Code vs. handle

The voucher service accepts **two** ways to identify a voucher at
redemption time. Picking the right one is the most important integration
decision you will make.

## Side by side

| | **Plain voucher code** | **Ephemeral voucher handle** *(Phase 5)* |
|---|---|---|
| **Field name** | `code` | `voucher_handle` |
| **What it is** | The voucher number scanned from paper / QR / card | An opaque, server-issued reference |
| **Lifetime** | The voucher's (years) | ~20 minutes |
| **Store-bound** | No — usable from any device with the JWT scope | **Yes** — issued to store A, rejected from store B |
| **Treat as** | **Secret** — protect like a credit-card number | Short-lived token; safer to log, still expires |
| **Replay risk if leaked** | Until the voucher is empty / revoked | Until the handle expires, *and only from the issuing store* |
| **PIN required** | eCom yes, POS no | Already authenticated via the loyalty-card scan that produced it |
| **Used when** | The cashier scans **a voucher** the customer hands over | The cashier scans **a loyalty card** and the customer picks a bound voucher from the list |
| **Endpoints accepting it** | `check` · `load` · `redeem` · `refund` | `check` · `redeem` · `refund` (no `load` — a bound voucher is already loaded) |

## When does each happen?

### Plain code

> A customer walks in with a €50 gift card. The cashier scans the QR on
> the card. The POS calls `check` to confirm the balance, then `redeem`
> for the purchase total. The voucher code is what the POS holds for
> those calls.

This is the **default** integration. Every Phase 2 endpoint sample on
this site shows it.

### Handle

> A customer presents their loyalty card; the cashier scans it. The POS
> calls the customer-voucher lookup with the card number; the server
> returns the customer's bound vouchers, each with a `voucher_handle`.
> The cashier picks one with the customer; the POS calls `redeem` with
> the handle — **never** with the underlying code, which the POS never
> sees.

This is the **Phase 5** flow. Same `redeem` endpoint, different
identifier in the body.

## Why the handle exists

The customer card is **not a secret** — anyone who has seen it knows the
number. If a card-number lookup returned the customer's voucher codes
directly, the POS would be receiving redeemable secrets in exchange for
a non-secret. Leak the POS log, leak every voucher in the customer's
loyalty wallet.

The handle decouples the two:

- It is **opaque** — the POS cannot derive the underlying voucher code
  from it.
- It is **bound to the issuing store** — a handle leaked to a different
  store's POS is rejected.
- It is **short-lived** — the leak window closes itself in ~20 minutes,
  the typical cart lifetime.

A leaked handle is therefore bounded in space (one store) and time (one
cart). A leaked plain code is bounded by nothing until the voucher empties.

## Should I switch existing POS integrations to handles?

No — the plain-code path stays for the case it was built for: the
customer scans a voucher. The handle path is the right answer **only**
when the cashier scanned a loyalty card and the customer's bound
vouchers came from a lookup.

The same `redeem` call accepts either; pick the one that matches the
identifier the cashier actually had in hand.

## What this means for your storage

- **Plain `code`** — keep it in memory only as long as needed to finish
  one transaction. Do not log it. Do not persist it. Do not send it to
  analytics. Treat it like a credit-card number.
- **`voucher_ref`** — fine to log; it is **not** redeemable.
- **`voucher_handle`** — fine to log; expires fast.
- **`txn_id`** — log this against the order line; you'll need it for a
  refund.

See [Handling voucher codes](/security/code-handling) and
[Handle lifecycle](/security/handle-lifecycle) for the full security
guidance.
