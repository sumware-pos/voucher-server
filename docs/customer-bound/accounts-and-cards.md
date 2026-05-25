# Accounts & cards

## Two entities

- **Customer account** — the customer in the voucher service. Stable
  account id (16-byte hex), an `external_crm_id` linking back to the
  CRM, country, active/inactive/forgotten status, and an account type
  (`private` / `employee` / `corporate`). **No name, email, or
  address is stored** — what we never store cannot leak. Bound
  vouchers attach to the account, not to a single card.
- **Customer card** — a card the cashdesk or eCom can scan. There are
  two kinds:

| Card kind | Issued by | Purpose | Notes |
|---|---|---|---|
| `primary` | The loyalty program | The customer's actual loyalty card | One per account |
| `alias` | The cashdesk, on demand | Preprinted replacement when the customer forgot their card; or a family-member card | Zero or more per account |

## The forgot-card flow

1. Customer arrives without their loyalty card.
2. Cashier hands the customer a **preprinted card** from the till's
   stock. The card has a unique scannable number (printed on it).
3. The cashier binds the card to the customer's account in the
   loyalty/CRM system or the admin cockpit, choosing one of:
   - **Replace** — invalidate the account's existing alias cards.
   - **Add** — keep existing aliases and add the new one as a family-
     member alias, with a note (`wife`, `child`, …).
4. The customer scans the new card at any till in the chain; the
   lookup resolves it to the same account.

## What a card has no lifecycle of its own

A `CustomerCard` carries no validity period and no expiry separate from
the account. It only **translates** the scanned number to the account
and shares the account's destiny:

- The card is usable while the account is `active` and its own
  `status = active`.
- A card ends only by an **explicit invalidation** (cashier action,
  admin action), or when the account closes.

This is intentional: the card itself is a thin lookup token, not a
voucher.

## What you see at integration time

The lookup response (next page) does **not** expose the customer's
card kinds, alias notes, or any PII. You get:

- `account.status` / `account.country` / `account.account_type`
  — enough to refuse the redemption (forgotten / cross-country) but
  no personally identifying data.
- A `corporate` envelope when the card belongs to a Firma / Verein,
  with the firm's active condition rules for the basket-level promo
  engine.
- The list of bound vouchers, each with a fresh `handle`.

Display data (name, email, address) lives in the CRM. If your POS
needs to render it, query the CRM with the card's external id — not
this service.

The card-management UI is part of the admin cockpit, not the
integration plane.
