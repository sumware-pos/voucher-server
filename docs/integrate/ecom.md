# Build an eCom integration <Badge type="warning" text="Untrusted client" />

You are wiring an **online checkout** to the voucher service: a shopper
on a storefront enters a voucher code (and its PIN), and your backend
asks us what it's worth and redeems it as payment. This page walks the
shortest path — with the extra precautions that come with running on
internet-facing infrastructure.

> eCom clients are treated as **untrusted**. We don't assume the
> request originated from your backend; we don't assume the PIN was
> handled carefully; we don't assume the same shopper sent the next
> request. The defaults are deliberately narrow and the limits
> deliberately tight. **Plan for the next request to be hostile.**

## What's different from POS

| | POS | **eCom** |
|---|---|---|
| Default scopes | `check`, `load`, `redeem`, `refund` | `check`, `redeem`, `refund` &nbsp;**— no `load`** |
| Store-bound JWT? | Yes (one store per token) | No — eCom is store-less |
| PIN | Optional | **Required** on every voucher operation |
| Per-voucher caps | 5/min check, 10/min redeem | Same caps, plus PIN-lockout amplifies them |
| Where the token lives | On the till | On your backend &nbsp;**— never in browser JavaScript** |

If you need to **issue** vouchers from eCom (gift-card sale flow), that
is a POS-style operation and requires a POS-class client provisioned
separately. eCom never calls `/load`.

## What you get on the JWT

| Claim       | Value                                                    |
|---           |---                                                       |
| `plane`     | `redemption`                                             |
| `channel`   | `ecom`                                                   |
| `store_id`  | empty                                                    |
| `scopes`    | `check` · `redeem` · `refund`                            |
| `exp`       | 15 minutes after issue                                   |

## The non-negotiables

1. **The API key never reaches the browser.** Browsers cannot keep a
   secret — script injections, devtools, browser extensions, even
   well-meaning copy/paste. Issue the JWT server-side; the browser
   never sees the key *or* the JWT.
2. **The PIN is required on every voucher call.** No PIN ⇒ 422 from us.
   The customer enters it on the storefront, your backend forwards it
   in the call body, and you discard it the moment we respond.
3. **The voucher `code` is a credit-card-class secret.** Don't log it,
   don't echo it back in the order confirmation, don't store it past
   the redemption. See [Handling voucher codes](/security/code-handling).
4. **One Idempotency-Key per cart action, kept until you've seen the
   response.** A shopper double-clicking "Confirm" must not double-redeem.

## The flow

```
shopper enters code+PIN  ─►  your backend
                              │
                              ├─ POST /v1/auth/token   (cached JWT, refresh every ~10 min)
                              │
                              ├─ POST /redemption/check
                              │     ↳ display "€50 available" without committing
                              │
                              └─ on order confirm:
                                  POST /redemption/redeem
                                  ↳ debit the voucher, attach txn_id to the order line
```

Refunds go the other way:

```
order returned  ─►  POST /redemption/refund { original_txn_id, amount }
                    ↳ amount credits back to the same voucher
```

## The three calls in order

### 1. Exchange the key once per session

Once per backend process (or every ~10 min), exchange the long-lived
API key for a short-lived JWT.

::: code-group
```bash [curl]
curl -sX POST $BASE/v1/auth/token \
  -H 'Content-Type: application/json' \
  -d "{ \"api_key\": \"$API_KEY\" }"
```
:::

Cache the `access_token`. **Do not** exchange on every customer
request — the token endpoint has its own per-IP bucket.

See [Token exchange](/authentication/token-exchange).

### 2. Display the balance → `check`

```bash
curl -sX POST $BASE/v1/redemption/check \
  -H "Authorization: Bearer $JWT" \
  -H 'Content-Type: application/json' \
  -d '{ "code": "A5F3BBFF967CD2F3", "pin": "48213" }'
```

Wrong-PIN attempts are counted server-side and **lock the voucher for
15 minutes after 5 failures**. Surface the cap to the shopper — they
should not be guessing.

Full details: [`POST /redemption/check`](/redemption/check).

### 3. Redeem at checkout → `redeem`

```bash
curl -sX POST $BASE/v1/redemption/redeem \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{ "code": "A5F3BBFF967CD2F3", "pin": "48213", "amount": { "amount": 1500, "currency": "EUR" } }'
```

The returned `txn_id` is what you log against the order line. You need
it to refund.

Full details: [`POST /redemption/redeem`](/redemption/redeem).

### 4. Refund a return → `refund`

```bash
curl -sX POST $BASE/v1/redemption/refund \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{ "original_txn_id": "txn_2ad19f0c", "amount": { "amount": 1500, "currency": "EUR" }, "reason": "return" }'
```

Refund is by `txn_id`, not by `code` — a refund cannot accidentally
credit a different voucher.

Full details: [`POST /redemption/refund`](/redemption/refund).

## Rate limits — what to plan for

- **600 / min** per eCom client across the plane. A noisy storefront
  with thousands of carts/min should batch back-pressure rather than
  burst.
- **5 / min** per voucher on `check`. A shopper retrying the form
  three times burns these fast — the PIN lockout layer kicks in first
  in practice.
- **10 / min** per voucher on `redeem`. Same shape as POS.
- **30 / min per IP** on the token endpoint. Trivial if you cache; a
  liveness check probing on every page load will trip it.

See [Rate limits](/redemption/rate-limits).

## eCom-specific gotchas

- **Don't echo the code back in any UI.** A success page that says
  "Your voucher A5F3BBFF967CD2F3 was applied" hands the secret to
  anyone with screen-recording access on the device.
- **Don't ship a "click to verify your voucher" endpoint that takes
  code + PIN over GET.** That puts the secret in browser history, in
  every reverse proxy log, and in any referrer header the shopper's
  browser leaks. Always POST, always over HTTPS.
- **Webhooks for async settlement are POS-class plumbing** — eCom
  storefronts don't get webhook callbacks from us *(in Phase 7's
  scope, only the CRM plane is wired up)*.
- **PIN failures are observable to attackers.** A leaked code without
  the PIN still produces a measurable response timing difference per
  attempt. Don't proxy the failure response back to the browser
  verbatim; treat the 403 as the user-visible "wrong PIN" and reveal
  no more.

## Where to look next

- [PIN handling](/security/pin-handling) — the contract around the 5-attempt lockout
- [Handling voucher codes](/security/code-handling) — the secret-hygiene rules
- [Threat model](/security/threat-model) — what we defend against on this surface
- [Reference: OpenAPI](/reference/openapi) — generate a typed client for your stack
