# Threat model — for integrators

A short, integrator-facing threat model. The voucher service has its
own deeper model; this page is the slice that decides **what you, the
integration, must protect**.

## What is valuable

- **Voucher codes.** Bearer secrets. A leaked code = a leaked balance.
- **PINs.** The eCom secondary factor. Limited blast radius (one
  voucher, 15-minute lockout) but still worth protecting.
- **API keys.** A leaked key issues JWTs at will until rotated. Tokens
  have a 15-minute TTL — but a continuous attacker is still bad.
- **Audit log.** Tamper-evident on the server side. Your integration
  contributes the `actor` and `pos_id` — false values pollute the
  trail.

`voucher_ref`, `txn_id`, JWTs, and (Phase 5) handles are short-lived or
non-secret; they need integrity, not secrecy.

## Who you are defending against

| Adversary | What they want | What stops them |
|---|---|---|
| **External attacker on the wire** | Codes, PINs, JWTs | TLS 1.2+ |
| **Curious bystander at the till** | A voucher off the receipt | Don't print codes |
| **Compromised log pipeline** | Codes in request bodies | Strip request bodies before forwarding |
| **Compromised analytics SDK** | Codes in window events | Don't ship request payloads to APMs |
| **Insider with POS access** | Free redemptions | Per-store keys + audit log + maker-checker on admin actions |
| **Stolen API key** | Bulk redemption of leaked codes | Short JWT TTL, rotation, rate limits, admin-side disable |
| **Brute-force PIN attacker** | One voucher's value | 5-attempt / 15-minute lockout per voucher |

## What the voucher service does for you

- All balance changes are **atomic** and **idempotent**.
- The per-voucher **ledger** is hash-chained — tampering is detectable.
- The **audit chain** is tamper-evident across the whole service.
- **Maker-checker** on every value-affecting admin action.
- **PIN lockout** on eCom.
- **Rate limits** at three layers (IP, client, voucher).
- **Short-lived JWTs** so a leaked token expires fast.
- **`voucher_not_found` and `txn_not_found` are minimal-body** — the
  endpoints can't be enumeration oracles.

## What you must do

- **TLS** everywhere — never call the API over plain HTTP, never
  proxy through a TLS-stripping middlebox.
- **Treat the voucher `code` like a credit-card number** — TLS only,
  in-memory only, never logged, never persisted, never to an APM. See
  [Handling voucher codes](/security/code-handling).
- **Treat the API key like a long-term credential** — secret manager,
  not source, not env files committed to a repo, not Slack DMs.
- **Generate real UUIDs for `Idempotency-Key`** — a counter or clock
  will collide eventually.
- **Map the PIN faults to specific UX** — see [PIN handling](/security/pin-handling).
- **Rotate** keys on cadence and on any incident.
- **Audit your own side** — record `txn_id` against the order line so
  refunds and reconciliation work without you having to look up codes.

## What you should not do

- Persist `code` anywhere.
- Reuse `Idempotency-Key` across different intents.
- Build a "balance polling" loop on `check` — it will hit the per-
  voucher rate limit and is a useless leak signal for an attacker.
- Try to call the admin plane from a POS / eCom integration — it's
  IP-allowlisted away from the Internet and not part of this
  contract.
