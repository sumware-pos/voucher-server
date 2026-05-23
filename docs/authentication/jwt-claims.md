# JWT claims

The redemption JWT is `HS256`-signed. You generally do not need to verify
it on your side — the server checks every call — but knowing what the
claims mean is useful for debugging and for testing.

```json
{
  "sub":      "<api-client uuid hex>",
  "plane":    "redemption",
  "channel":  "pos",
  "store_id": "ST-001",
  "scopes":   ["check", "redeem", "refund", "load"],
  "iss":      "voucherd",
  "iat":      1716482400,
  "nbf":      1716482400,
  "exp":      1716483300,
  "jti":      "<128-bit nonce>"
}
```

| Claim | Meaning |
|---|---|
| `sub` | The api-client's id. Appears as the actor on audit events for everything you do. |
| `plane` | Always `redemption` on this plane. The admin and partner planes use their own tokens. |
| `channel` | `pos` or `ecom`. **Authoritative** — body fields can't override it. |
| `store_id` | Bound for POS clients; the server uses it for check-locks and per-store rate limiting. Empty on `ecom`. |
| `scopes` | The endpoints this token may call. Reserved space for finer-grained tokens later; today POS and eCom each get one default set. |
| `iat`, `nbf`, `exp` | Standard JWT timing claims. |
| `jti` | Random per-token nonce. |

## What can break a JWT

The server returns `401 unauthenticated` for any of:

- Signature does not verify.
- `exp` has passed (clock skew tolerance is small — keep your servers on NTP).
- `plane` is not `redemption`.
- `channel` is not `pos` or `ecom`.

Failures collapse uniformly — the response will not tell you *which* check
fired. The fix is always the same: exchange the API key for a fresh token
and retry.
