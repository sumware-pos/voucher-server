# Environments

Two environments are exposed.

| Environment | Base URL | API key | Vouchers |
|---|---|---|---|
| **Sandbox** | `https://sandbox.api.sumware.at` | Provided by your SUMWARE contact | Seeded test vouchers; throwaway |
| **Production** | `https://api.sumware.at` | Provided after integration sign-off | Real customer money |

Both environments expose the same API. Build and test against sandbox;
flip the base URL and the API key at deploy time.

## Sandbox notes

- API keys are reset periodically; if a request that worked yesterday
  starts returning 401 today, ask for a new key.
- Sandbox vouchers are seeded daily — fixed denominations of €5, €10,
  €50, plus a small set of recharge-policy / value-cap / promo
  variants. Codes appear in `sandbox.api.sumware.at/_seeded.csv`.
- The admin cockpit is **not** exposed externally; ask your contact to
  generate batches if you need new sandbox data.
- Rate limits in sandbox are the same as production — see
  [Rate limits](/redemption/rate-limits).

## Production cutover checklist

When you ship, run through:

1. Production API key obtained, stored only in your secret manager.
2. Idempotency-Key generation uses a real UUID v4 source, not a
   counter or a constant.
3. PIN handling on the eCom path:
   `pin_required` → ask once, `pin_invalid` → show remaining attempts,
   `pin_locked` → tell the customer to wait 15 minutes.
4. Every endpoint's error responses handled — see [Errors](/redemption/errors).
5. Logs do **not** contain the voucher `code`. They may contain
   `voucher_ref` and `txn_id`.

Production base URL takes effect only after the cutover meeting.
