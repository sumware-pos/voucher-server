# Swagger UI

The OpenAPI spec is also rendered as **interactive Swagger UI** with
try-it-out. The Swagger UI page lets you:

- Browse every endpoint with its schemas.
- Paste a sandbox JWT (the **Authorize** button, top right).
- Send a real request to `sandbox.api.sumware.at` and see the live
  response.

::: tip Open Swagger UI
[**Open Swagger UI →**](/swagger/)
:::

If you prefer your own Swagger UI install, point it at the canonical
spec URL:

```
https://dev.sumware.at/openapi.yaml
```

## How to authorize

1. Get a sandbox API key from your SUMWARE contact.
2. Use the **Token exchange** request on the Swagger UI to swap it for
   a JWT — or call `/v1/auth/token` from a terminal:
   ```bash
   curl -sX POST https://sandbox.api.sumware.at/v1/auth/token \
     -H 'Content-Type: application/json' \
     -d '{"api_key":"<your-sandbox-key>"}'
   ```
3. Copy the `access_token` from the response.
4. In Swagger UI, click **Authorize**, paste the token (no `Bearer `
   prefix needed — Swagger UI adds it), click **Authorize**, close.
5. Every "Try it out" call now carries the bearer JWT.

## Idempotency-Key

Swagger UI cannot generate a UUID for you. For each `load` / `redeem` /
`refund` invocation, supply a fresh UUID v4 in the `Idempotency-Key`
header — the easiest source is `uuidgen` on the command line, or any
online UUID generator.

## Limitations

- Try-it-out only works against the **sandbox** environment from this
  site. Production endpoints reject browser-origin requests behind the
  CORS policy.
- The CORS preflight requires the `Authorization`, `Content-Type`, and
  `Idempotency-Key` headers — all already in the default Swagger UI
  config.
