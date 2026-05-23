# Handle lifecycle

An **ephemeral voucher handle** is what the customer-bound lookup
returns when the cashier scans a loyalty card. Handles are server-
issued, opaque, store-bound, and short-lived — the opposite shape from
the plain voucher `code`.

Handles ship in **Phase 5**; this page is the contract.

## Properties

| Property | Value |
|---|---|
| Format | Opaque string, ~32 chars |
| Issued by | The voucher service, in the customer-vouchers lookup response |
| Bound to | The **store** that performed the lookup (not the terminal — terminals within a store share a handle so a cart can transfer to a mobile cashdesk) |
| Lifetime | **~20 minutes** from issuance (matches the typical cart) |
| Underlying voucher | The handle resolves server-side; the POS cannot derive the voucher's `code` from it |
| Replay if leaked | Bounded — useless from another store, useless after expiry |

## What a handle protects against

| Attack | Plain `code` exposure | Handle exposure |
|---|---|---|
| POS log dump → external attacker | Voucher fully redeemable until empty | Useless after ~20 min; useless from another store |
| Network capture → replay | Until empty | ~20 min, store-bound |
| Compromised loyalty system pulling card numbers | If lookup returned codes: every customer's voucher exposed | Lookup returns handles; attacker has temporary tokens at most |

The handle is **not** a replacement for TLS, secret storage, or PIN
handling. It is a *defence-in-depth* against client-side or
near-client-side compromise.

## What a handle does **not** protect against

- An attacker inside the store with a stolen JWT can use the handle for
  its lifetime. Handle scope = store. Per-store JWTs and key rotation
  matter.
- An attacker who can call the lookup endpoint with a victim's card
  number gets fresh handles. The lookup itself is the gating step;
  see the [customer-bound section](/customer-bound/lookup) when it
  ships.

## When the handle expires

The customer-bound `check` / `redeem` / `refund` calls return
`404 voucher_not_found` (the same minimal-body response as for an
unknown code). Re-do the loyalty-card lookup to get a fresh handle.

::: tip
A POS that wants to bridge "I just showed the customer their balance"
and "I'm about to take payment" should call `check` with the handle
**immediately before** the `redeem`. That call is cheap, refreshes the
shopper's view of the balance, and proves the handle is still alive
before you spend it.
:::

## Handle ≠ JWT

- The JWT authenticates the **integration**: who is calling.
- The handle identifies the **voucher**: what is being acted on.

A handle without a valid JWT is useless. A JWT without a handle (or
code) cannot redeem anything.
