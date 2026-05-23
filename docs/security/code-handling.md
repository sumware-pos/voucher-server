# Handling voucher codes

The plain voucher `code` is a **bearer secret**. Anyone holding the
code (plus a PIN, on eCom) can spend the voucher's balance. Protect it
like a credit-card number.

::: warning
On Phase 2, the only thing that stands between a leaked `code` and the
voucher's money is the PIN — and PINs only apply to eCom vouchers. POS
vouchers are code-only by design, because the trust model assumes the
cashier physically holds the voucher at the moment of redemption.

A leaked POS-channel code is a leaked balance.
:::

## Always

- Transport over **TLS 1.2+** end-to-end. The voucher service refuses
  plain HTTP at the edge.
- Hold the code **in memory** only as long as needed to finish one
  transaction. Then drop the reference.
- Send it once — only as `code` in the request body of `check` / `load`
  / `redeem`. Never in URL paths or query parameters (proxies log
  query strings).

## Never

- **Log it.** Strip request bodies before sending to your logging
  pipeline. The voucher service's audit log already records the
  voucher (by `voucher_ref`, not by code) and the operator (by
  `actor`); your integration does not need to log the code itself.
- **Persist it.** No code in your DB, no code on disk, no code in
  Redis. The voucher service IS the persistence.
- **Send it to analytics or APM.** Strip request bodies before they
  reach Sentry, Datadog, NewRelic — every popular APM exfiltrates
  request payloads by default.
- **Display it on a screen** longer than the few seconds needed to
  scan / read it. Don't print the **full** code on a receipt — use the
  server-returned `masked_code` (last 4 chars only) for the receipt
  reference. See the [Redeem](/redemption/redeem#printing-on-the-receipt)
  page.

## Where the code legitimately appears

| Location | Why it is OK |
|---|---|
| `POST /v1/redemption/{check,load,redeem}` request body, on the wire | Required input; one hop, TLS. |
| In your in-memory variable, briefly | Same. |
| In the original printed voucher artifact | The voucher itself is the bearer instrument; the printed code is the secret. |

Everywhere else, **use `voucher_ref`** — the non-secret hex handle the
server returns. It is safe to log, persist, and ship to analytics, and
is **not redeemable**.

## What goes in your audit log

- The `txn_id` returned by `redeem` / `refund`.
- The `voucher_ref`.
- The order line / cart this redemption belongs to.
- Operator id (cashier, terminal, online checkout session).

**Not** the code. **Not** the PIN.

## Cleanup on the way out

A POS application's lifecycle ends one of two ways:

1. The transaction completes — the code reference goes out of scope.
2. The transaction is cancelled — the code reference goes out of scope.

Either way, the code variable should never live longer than the cart it
served. Avoid putting it on the `this` of a long-lived object, in a
class field, or anywhere a GC cycle wouldn't naturally drop it.

## When in doubt, prefer the handle

If you can identify the customer up-front (loyalty card scan), use the
[Phase 5 handle flow](/redemption/code-vs-handle) — the POS never sees
the underlying code. The leak surface shrinks to a store-bound,
20-minute-lived opaque token.
