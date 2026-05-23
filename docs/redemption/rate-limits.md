# Rate limits

The voucher service rate-limits at three layers. When any bucket is
empty, the response is **HTTP 429** with code `rate_limited` and a
`Retry-After` header in seconds.

## Limits today

| Scope | Endpoint | Budget |
|---|---|---|
| **Per source IP** (edge / nginx) | `/v1/auth/token` | 10 / sec, burst 20 |
| **Per source IP** (edge / nginx) | `/v1/redemption/*` | 60 / sec, burst 200 |
| **Per client** (in-app) | `/v1/redemption/*` | 600 / minute |
| **Per voucher** (in-app) | `check` | 5 / minute |
| **Per voucher** (in-app) | `redeem` | 10 / minute |
| **PIN attempts on a voucher** | `redeem` / `check` on eCom | 5, then a 15-minute lockout |

Limits are illustrative starting values; the actual numbers on
production may be tuned in either direction. The contract (the *shape*
of the response) is stable.

## What 429 looks like

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 4
Content-Type: application/json

{ "error": { "code": "rate_limited", "message": "too many requests; retry later" } }
```

## Handling 429

- **Wait `Retry-After` seconds**, then retry.
- If you can, jitter the wait by ±20 % to avoid lockstep with other
  clients hitting the same limit.
- **Keep the same Idempotency-Key** on retried mutating calls — the
  server still wants to be sure you don't act twice.

## Per-voucher limits — why so tight on `check`?

`check` is cheap to call, so it's a natural target for an attacker
fishing for valid codes against a tame error. 5/min/voucher means an
attacker can't brute-force the PIN through the check endpoint either
(PIN attempts are 5 / 15-min lockout regardless, but the check bucket
adds another wall). For a normal cashier flow — *check, redeem* — both
buckets are wide.

## When you genuinely hit a limit

A real reasons for 429 in production:

- A retry loop without backoff.
- A loop hammering `check` on one voucher (e.g. polling for balance —
  don't poll).
- A spike of activity from one store on Black Friday — talk to your
  SUMWARE contact; per-client limits can be tuned.

Per-voucher and per-IP limits exist to bound abuse and are not normally
tunable per integration.
