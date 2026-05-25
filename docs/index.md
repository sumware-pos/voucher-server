---
layout: home

hero:
  name: SUMWARE Voucher
  text: Integration documentation
  tagline: Voucher payments, customer-bound flows, and refund settlement for POS, eCom, and CRM.
  actions:
    - theme: brand
      text: Choose your integration
      link: /integrate/
    - theme: alt
      text: Get started
      link: /getting-started/overview
    - theme: alt
      text: OpenAPI spec
      link: /reference/openapi

features:
  - title: POS (trusted)
    icon: 🏬
    details: Store-bound JWT, full redemption scope set. The till sells, redeems, and refunds without an HQ round-trip.
    link: /integrate/pos
    linkText: Build a POS integration
  - title: eCom (untrusted)
    icon: 🛒
    details: Internet-facing — PIN required, no load, tighter buckets. Plan for the next request to be hostile.
    link: /integrate/ecom
    linkText: Build an eCom integration
  - title: CRM
    icon: 👥
    details: Separate plane for customer + card sync and bound-voucher lifecycle. A leaked CRM token cannot drain a voucher.
    link: /integrate/crm
    linkText: Build a CRM integration
  - title: Small, stable contract
    details: Five public-plane endpoints — token, check, load, redeem, refund — cover every redemption integration.
  - title: Idempotent by construction
    details: Every mutating call carries Idempotency-Key — a retry of the same key on the same voucher returns the original result and never acts twice.
  - title: Atomic, audited, hash-chained
    details: Every balance change is one transaction with a per-voucher ledger entry and a tamper-evident audit row. Double-spend-safe under concurrency.
---
