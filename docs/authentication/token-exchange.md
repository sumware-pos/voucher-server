# Token exchange

`POST /v1/auth/token` — swap your API key for a short-lived **redemption
JWT**. Every other endpoint requires that JWT as a `Bearer` token.

## Why short-lived

A leaked redemption JWT is useful only until it expires (15 minutes by
default). Stealing the JWT off the wire — or out of memory — yields a
brief, channel- and store-scoped capability, not a long-term credential.
The long-term credential is the API key, which lives in your secret
manager and never travels on a redemption call.

## Request

```http
POST /v1/auth/token HTTP/1.1
Host: sandbox.api.sumware.at
Content-Type: application/json

{ "api_key": "2f8e1a47b9c0d3e6...64hex..." }
```

No `Authorization` header on this endpoint; the API key in the body is
the credential.

## Response

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type":   "Bearer",
  "expires_in":   900,
  "channel":      "pos",
  "store_id":     "ST-001"
}
```

- `access_token` — the JWT. Send as `Authorization: Bearer <token>`.
- `expires_in` — seconds until expiry. **Cache and reuse** the token
  across calls; do **not** exchange on every request — the token endpoint
  is rate-limited tightly (10 req/sec/IP at the edge plus an in-app
  bucket).
- `channel`, `store_id` — echo of the JWT's claims; useful for the client
  to verify it got the right key.

## Errors

| HTTP | `code` | Trigger |
|---|---|---|
| 401 | `unauthenticated` | Unknown key, disabled client, malformed body. Uniform on every failure so the endpoint cannot enumerate live keys. |
| 429 | `rate_limited` | Too many exchanges from this IP. `Retry-After` in seconds. |

## Refresh strategy

There is **no refresh-token endpoint** on the public plane. When a token
expires (or is about to), call `/v1/auth/token` again with the same API
key. Recommended pattern:

- On startup, exchange once and cache the token + expiry.
- Before every redemption call, if `now > expiry - 60s`, exchange again.
- On a `401 unauthenticated`, exchange once and retry once.

The JWT carries `iat` and `exp` so the client can compute expiry without
trusting `Date:` headers.
