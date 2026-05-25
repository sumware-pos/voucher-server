# Webhooks — overview

Webhooks let your back-office react to voucher events without
polling. Subscriptions are managed in the admin cockpit; each
subscriber receives signed POSTs to a URL of its choice with the
events it subscribed to.

The voucher service drives webhooks from its **hash-chained audit
log**, not from operational hooks. That means:

- Operational endpoints don't get slower when subscribers go down.
- Delivery is **at-least-once**, ordered per subscription.
- Every delivery references the source `audit_event_id` so you can
  reconcile out-of-band against the admin API's audit endpoints if
  you ever lose state.

## Delivery shape

```http
POST <your subscriber URL> HTTP/1.1
Content-Type: application/json
X-Webhook-Signature: sha256=<hex>

{
  "delivery_id":     "5b8e9f3e-9c2c-4d3a-8a1d-7a6b5c4d3e2f",
  "event_type":      "voucher.redeem",
  "occurred_at":     "2026-05-25T14:32:11Z",
  "audit_event_id":  184213,
  "data": {
    "voucher_ref":   "9d2f4a6f12c34c0eaba33d8c7b27cd11",
    "txn_id":        "txn_7f31",
    "amount":        { "amount": 3000, "currency": "EUR" },
    "balance_after": { "amount": 2000, "currency": "EUR" },
    "channel":       "pos",
    "store_id":      "ST-001"
  }
}
```

## Verifying the signature

`X-Webhook-Signature` is the HMAC-SHA256 of the **raw request body
bytes** with the subscription's `secret_hex` as the key, formatted
as `sha256=<hex>`. Recompute it on receipt and compare in constant
time. Failure to verify must drop the delivery — do not return a
2xx.

::: code-group

```js [Node 22+]
import { createHmac, timingSafeEqual } from 'node:crypto'

function verify(rawBody, header, secretHex) {
  const expected = 'sha256=' + createHmac('sha256', Buffer.from(secretHex, 'hex'))
    .update(rawBody)
    .digest('hex')
  const a = Buffer.from(header)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}
```

```go [Go]
import (
  "crypto/hmac"
  "crypto/sha256"
  "encoding/hex"
)

func verify(rawBody []byte, header, secretHex string) bool {
  key, _ := hex.DecodeString(secretHex)
  mac := hmac.New(sha256.New, key)
  mac.Write(rawBody)
  expected := "sha256=" + hex.EncodeToString(mac.Sum(nil))
  return hmac.Equal([]byte(header), []byte(expected))
}
```

```python [Python]
import hmac, hashlib

def verify(raw_body: bytes, header: str, secret_hex: str) -> bool:
    key = bytes.fromhex(secret_hex)
    expected = 'sha256=' + hmac.new(key, raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(header, expected)
```

```csharp [.NET]
using System.Security.Cryptography;
using System.Text;

bool Verify(byte[] rawBody, string header, string secretHex)
{
    var key = Convert.FromHexString(secretHex);
    using var mac = new HMACSHA256(key);
    var hash = mac.ComputeHash(rawBody);
    var expected = "sha256=" + Convert.ToHexString(hash).ToLowerInvariant();
    return CryptographicOperations.FixedTimeEquals(
        Encoding.ASCII.GetBytes(header),
        Encoding.ASCII.GetBytes(expected));
}
```

:::

::: warning Verify the raw body
Re-serialising the JSON before verifying changes the bytes and the
signature will not match. Capture the body **before** any framework
deserialises it.
:::

## Dedup on `delivery_id`

`delivery_id` is **stable across retries**. A 504 from your endpoint
will be re-delivered with the same `delivery_id`; your handler must
treat repeats as no-ops. The safest pattern is a dedup row keyed on
`delivery_id` with a short TTL (~24h) and a transaction that
brackets the dedup insert + the work.

## Retry schedule

A non-2xx response (or no response within the request timeout)
triggers retry on this backoff:

| Attempt | Delay before next try |
|---:|---|
| 1 → 2 | 1 minute |
| 2 → 3 | 5 minutes |
| 3 → 4 | 15 minutes |
| 4 → 5 | 1 hour |
| 5 → 6 | 4 hours |
| 6 | dead-letter; manual replay from the admin cockpit |

Total time to dead-letter is ~5h 21m. Operators can re-trigger a
failed delivery from the cockpit's **Auslieferungen** tab.

## Event types

Subscribers pick from these filters (exact event types or
`<prefix>.*` wildcards):

| Event | When |
|---|---|
| `voucher.load`             | Initial sale or recharge succeeded |
| `voucher.redeem`           | Value or promo redemption succeeded |
| `voucher.refund`           | Refund onto the original voucher succeeded |
| `voucher.adjust`           | Admin balance adjustment |
| `voucher.revive`           | Admin revived an expired voucher |
| `voucher.check`            | Voucher inspected *(noisy — usually filtered out)* |
| `customer.assign_voucher`  | A bound voucher was attached to a customer |
| `voucher.*`                | All voucher events |
| `*`                        | Everything |

The full set is whatever the service's audit chain writes; new
event types are additive and existing wildcards pick them up.

## Subscription management

Subscriptions are created and managed in the admin cockpit at
**Gutscheine → Webhooks** (route `voucher-webhooks`). On creation
and on secret regeneration the secret is shown **exactly once** —
copy it into your subscriber's configuration immediately. The
admin API never returns it again.

For a manual fan-out (useful right after creating a subscription),
hit **Jetzt prüfen** in the cockpit — it triggers an immediate
worker tick.

## High-water mark on create

A fresh subscription starts at the **current** end of the audit
log: it will not replay historic events. If you need to backfill
the subscriber's first day of data, ask an operator to patch the
subscription's `last_audit_id` to `0` (or to a specific cutoff)
right after creation, before traffic flows.
