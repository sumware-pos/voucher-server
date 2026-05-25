# Build a CRM integration <Badge type="tip" text="Trusted client" /> <Badge type="info" text="Own plane" />

You are wiring the operator's **CRM / loyalty platform** to the voucher
service: the CRM owns the customer directory and pushes customer
records, loyalty cards, and bound-voucher assignments to us. The CRM
plane is **separate** from the redemption plane — a CRM token cannot
redeem a voucher, and a redemption token cannot rewrite a customer.

> CRM clients are **trusted** (they run on operator-managed
> infrastructure) and exchange their own API key for a **CRM-plane**
> JWT. The plane separation is enforced at JWT verification: a CRM
> token presented to `/v1/redemption/*` is uniformly rejected as
> unauthorised, and vice versa.

## What you get on the JWT

| Claim     | Value                                                  |
|---         |---                                                     |
| `plane`   | `crm`                                                  |
| `channel` | `crm`                                                  |
| `scopes`  | `customer.read` · `customer.write` · `customer.forget` |
| `exp`     | 15 minutes after issue                                 |

There is no `store_id` on a CRM JWT — CRM operates on the customer
catalogue, not at a till.

## Endpoints under `/v1/crm`

| Endpoint                                                        | Purpose |
|---                                                              |---|
| `GET    /v1/crm/customers/{external_crm_id}`                    | Look up by your external id |
| `POST   /v1/crm/customers`                                      | Upsert a customer record |
| `PATCH  /v1/crm/customers/{external_crm_id}`                    | Update primary/alias data |
| `POST   /v1/crm/customers/{external_crm_id}/cards`              | Register a loyalty card (primary or alias) |
| `DELETE /v1/crm/customers/{external_crm_id}/cards/{fingerprint}`| Retire a card (forgot-card flow) |
| `POST   /v1/crm/customers/{external_crm_id}/forget`             | GDPR-erase the customer record |

> Bound-voucher assignment (`assign / recharge / discharge / revive`)
> uses the same admin endpoints as the back office — the CRM gets
> equivalent rights when the corresponding scopes are added. The shape
> is documented in the [Customer-bound flow](/customer-bound/overview)
> *(Phase 5)*.

## The directory sync, in order

### 1. Exchange the key once per backend process

::: code-group
```bash [curl]
curl -sX POST $BASE/v1/auth/token \
  -H 'Content-Type: application/json' \
  -d "{ \"api_key\": \"$CRM_API_KEY\" }"
```
:::

The token endpoint is shared with POS / eCom — the channel of the key
decides the plane of the issued token.

### 2. Upsert a customer

```bash
curl -sX POST $BASE/v1/crm/customers \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{
    "external_crm_id": "ext_84219",
    "primary": {
      "display_name": "Lara M.",
      "email": "lara@example.com",
      "country": "AT"
    }
  }'
```

The CRM is the **source of truth** for everything in `primary` and
`alias`. The voucher service stores the minimum needed to bind a
voucher to a customer and to honour a forget request.

### 3. Register a loyalty card

```bash
curl -sX POST $BASE/v1/crm/customers/ext_84219/cards \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{ "card_number": "LC-7F-83-2C-19", "role": "primary" }'
```

A primary card is the everyday card. An alias card is one a customer
declared as "also mine" (lost-and-found, second wallet, mobile-app NFC
emulator, etc.). The forgot-card flow lets a customer mark an alias as
the *new* primary and retire the old one without losing the bound
vouchers.

### 4. Erase on request

```bash
curl -sX POST $BASE/v1/crm/customers/ext_84219/forget \
  -H "Authorization: Bearer $JWT" \
  -H "Idempotency-Key: $(uuidgen)"
```

The forget call irreversibly removes the personal data; the audit
trail of past redemptions is retained in pseudonymous form (a
customer-scoped opaque id), as is legally required to keep the chain
verifiable.

## CRM-specific gotchas

- **Idempotency-Key on every CRM mutation.** A retry of the same key
  on the same `external_crm_id` returns the original result; without
  it, the second call is a real second write and you may surprise the
  store cashier with a duplicate primary card.
- **Don't store voucher codes in your CRM.** A bound voucher's
  underlying code is *issued* by us and *never* leaves the voucher
  service for a CRM-plane caller. The CRM gets handles in customer
  context (Phase 5) — never the raw secret.
- **The plane separation is deliberate — don't try to fuse them.**
  Issuing one client with both CRM and redemption keys means a leak in
  one half compromises both. Provision one key per surface.
- **Webhooks land in Phase 7.** Bound-voucher lifecycle events (assigned,
  redeemed, expired) will be delivered to a CRM-registered endpoint.
  Until then, the CRM polls.

## Where to look next

- [Customer-bound flow](/customer-bound/overview) — the runtime side of the loyalty story (Phase 5)
- [Accounts & cards](/customer-bound/accounts-and-cards) — the card model and forgot-card flow
- [Threat model](/security/threat-model) — plane separation, audit guarantees
- [Reference: OpenAPI](/reference/openapi) — the CRM endpoints with their schemas
