# PIN handling

PIN policy is decided at the voucher level (by HQ at batch creation)
and enforced at runtime by the **channel** in the JWT:

- `channel = pos` — code-only, no PIN. The cashier physically holds
  the voucher.
- `channel = ecom` — PIN required for any voucher whose batch
  configured one. A PIN-less voucher cannot be redeemed online at all
  (it returns `channel_not_allowed`).

## On the wire

PINs are sent only as the `pin` field in the request body of `check`
and `redeem`, and **only** on the eCom channel. Same handling rules as
the voucher `code`: TLS, in-memory only, never logged, never persisted.

## Lockout

Five wrong PIN attempts against a voucher lock it for **15 minutes**.
While locked the server returns `pin_locked` regardless of subsequent
attempts (including the right PIN). The counter resets to zero when:

- A successful redemption commits, or
- The lockout naturally expires.

Lockout is per-voucher, not per-IP and not per-customer. A bad-faith
attempt against many vouchers will eat each of their lockout budgets
independently — the rate-limit buckets are the wider net for that
shape of abuse.

## What to show the user

Map the three PIN faults to specific messaging:

| `code` | What the user sees |
|---|---|
| `pin_required` | "Please enter the voucher's PIN." |
| `pin_invalid` | "PIN incorrect. *N attempts remaining.*" (the message body carries the count) |
| `pin_locked` | "Too many incorrect PIN attempts. Please try again in 15 minutes." |

A POS that surfaces these literally lets a customer self-recover; a
generic "PIN check failed" leaves them stuck.

## Don't ask for the PIN if you can avoid it

`channel = pos` skips the PIN by design; if your POS *also* asks the
cashier for it, you're leaking PIN exposure for no benefit. The PIN is
an online-only secondary factor.

## When the customer used the wrong PIN twice and is angry

There is no support tooling to clear the lockout from the integration
side; it is per-voucher state. An HQ admin can reset the counter
through the admin cockpit if absolutely needed (recorded in the audit
log).
