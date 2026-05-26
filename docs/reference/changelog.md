# Changelog

Significant changes to the public API and to this documentation. Every
release is tagged on the [implementation repo](https://github.com/sumware-pos/voucher-server);
this changelog tracks what integrators see.

## 0.7.0 — 2026-05-23 — Phase 2 complete

- Public-plane redemption API shipped: `check`, `load`, `redeem`,
  `refund` under `/v1/redemption/*`.
- Token exchange at `/v1/auth/token`, returning a 15-minute redemption
  JWT scoped to the client's channel and store.
- Idempotency-Key required on every mutating call; replay-safe.
- Per-voucher hash-chained ledger with deferred-batched audit chaining
  for hot-path throughput.
- Edge + per-client + per-voucher rate limits.

## Coming soon

- **Phase 3** — production & physical workflow: encrypted print export,
  activation gating, pre-printed stock intake. No public-plane API
  changes.
- **Phase 5** — customer-bound flow: `customer-vouchers` lookup,
  ephemeral voucher handles, customer accounts and cards, refund-as-
  store-credit.
- **Phase 7** — webhooks, partner / corporate self-service portals.

This documentation is regenerated on every voucherd release. The
OpenAPI spec on the [Reference page](/reference/openapi) is the
authoritative version for the release this site describes.
