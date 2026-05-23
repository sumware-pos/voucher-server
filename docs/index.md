---
layout: home

hero:
  name: SUMWARE Voucher
  text: Integration documentation
  tagline: Voucher payments, customer-bound flows, and refund settlement for POS and eCom.
  actions:
    - theme: brand
      text: Get started
      link: /getting-started/overview
    - theme: alt
      text: Redemption API
      link: /redemption/overview
    - theme: alt
      text: OpenAPI spec
      link: /reference/openapi

features:
  - title: Small, stable contract
    details: Five endpoints — token exchange, check, load, redeem, refund — cover every Phase 2 integration. Bigger surface for customer-bound and webhooks comes in later phases.
  - title: Two redemption paths
    details: Plain voucher code (POS scan) and ephemeral voucher handle (loyalty-card scan, Phase 5). Both are surfaced side-by-side everywhere it matters.
  - title: Idempotent by construction
    details: Every mutating call carries an Idempotency-Key — a retry of the same key on the same voucher returns the original result and never acts twice.
  - title: Atomic, audited, hash-chained
    details: Every balance change is one transaction with a per-voucher ledger entry and a tamper-evident audit row. The service is double-spend-safe under concurrency.
---
