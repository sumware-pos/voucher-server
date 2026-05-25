# Trust model

The voucher service exposes three integration surfaces and assigns each
a different trust class. The trust class decides what scopes the
issued JWT carries, what defaults are tightened, and how aggressively
incoming traffic is rate-limited.

| Surface | Trust  | Where it runs | Plane | Scopes (default)                                   | Store-bound | PIN required |
|---|---|---|---|---|:---:|:---:|
| **POS**  | <Badge type="tip" text="Trusted" />      | In-store, managed device                  | `redemption` | `check` · `load` · `redeem` · `refund`              | ✓ | ✗ |
| **eCom** | <Badge type="warning" text="Untrusted" /> | Internet-facing, browser-adjacent         | `redemption` | `check` · `redeem` · `refund`                       | ✗ | ✓ |
| **CRM**  | <Badge type="tip" text="Trusted" />      | Operator data centre, on its own plane    | `crm`        | `customer.read` · `customer.write` · `customer.forget` | ✗ | n/a |

The classification is **per API client**, not per request. When the
admin provisions a key, they pick the channel; the channel decides
which plane the resulting JWT lives on, which scopes ride on it, and
which rate-limit defaults apply.

## Why POS is trusted and eCom is not

A POS terminal is a managed device behind the store network, running a
locked-down OS, supervised by staff. The set of programs that can call
the voucher service from that machine is the set we deployed there.
That's the world we built `load` for: the cashier can sell a fresh
gift card without an extra round-trip to HQ.

An eCom storefront is the opposite. Even when the back-end is solid,
its neighbours are not — browser extensions, third-party JavaScript,
copy/pasted code from forums, hostile clients pretending to be your
checkout. We don't grant `load` to eCom clients. We require the PIN on
every voucher operation. We tighten the per-voucher buckets to catch
brute-force attempts. **Treat any eCom client as if the next request
might be hostile.**

## Why CRM is on its own plane

A leaked redemption token should not be able to rewrite a customer
record. A leaked CRM token should not be able to drain a voucher. The
two planes are deliberately disjoint at JWT verification: a CRM token
presented to `/v1/redemption/*` returns the uniform `unauthorised`
envelope; a redemption token presented to `/v1/crm/*` does the same.

This is also why we don't give one client both keys. **One client, one
surface, one trust class.**

## What the JWT actually carries

```jsonc
{
  "sub":      "<hex client id>",
  "plane":    "redemption" | "crm",
  "channel":  "pos" | "ecom" | "crm",
  "store_id": "<store id, only when channel=pos>",
  "country":  "<ISO-3166 alpha-2 if the client is country-bound>",
  "scopes":   ["check", "redeem", ...],
  "iss":      "voucherd",
  "exp":      "<iat + 15 min>"
}
```

See [JWT claims](/authentication/jwt-claims) for the full per-claim
contract.

## Rate-limit defaults per trust class

The same per-voucher buckets apply to every redemption client (5/min
on `check`, 10/min on `redeem`), but the **per-client** cap and the
PIN-lockout interact differently:

- A **POS** client redeeming for 200 tills bursts harmlessly through
  the per-voucher cap, since it spreads across many vouchers; the
  per-client 600/min is the binding limit.
- An **eCom** client gets the same numeric ceilings, but the PIN
  lockout (5 bad PINs ⇒ 15 min voucher lock) bites hardest under
  brute-force attempts on a *single* voucher — which is the failure
  mode we expect on the public internet.
- A **CRM** client lives on the CRM plane and is not rate-limited
  alongside redemption traffic. Its bucket is sized for directory-sync
  throughput, not retail-transaction throughput.

The admin sees current bucket state per client in the [API-Clients
admin view](/integrate/) — a near-empty bucket is the first signal of
a misbehaving integration.

## Cross-references

- [Choose your integration](/integrate/) — the audience-track landing
- [Threat model](/security/threat-model) — what each surface defends against
- [Handling voucher codes](/security/code-handling) — the secret-hygiene rules
- [PIN handling](/security/pin-handling) — the eCom lockout contract
