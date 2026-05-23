# OpenAPI specification

The voucher service's public-plane contract is described in an
**OpenAPI 3.1** specification. It is the single source of truth: the
voucher service's CI runs a contract test against the live service,
and this site auto-generates code samples from it.

## Download

- [`openapi.yaml`](/openapi.yaml) — YAML form (canonical).
- [`openapi.json`](/openapi.json) — JSON form, useful for tooling that
  doesn't read YAML.

Both files reflect the spec for the same release of the voucher
service that this documentation describes. The release version appears
in the spec's `info.version`.

## Generate a client

The fastest path to a client SDK is `openapi-generator-cli`:

```bash
# TypeScript axios client
npx @openapitools/openapi-generator-cli generate \
  -i https://dev.sumware.at/openapi.yaml \
  -g typescript-axios \
  -o ./voucher-client

# Go client
openapi-generator-cli generate \
  -i https://dev.sumware.at/openapi.yaml \
  -g go \
  -o ./voucher-go

# .NET 8 client
openapi-generator-cli generate \
  -i https://dev.sumware.at/openapi.yaml \
  -g csharp \
  --additional-properties=targetFramework=net8.0 \
  -o ./voucher-dotnet
```

Generated clients are a starting point; for the small public surface
the voucher service exposes, a hand-rolled HTTP wrapper is often
clearer than a generated client. The [examples](https://github.com/sumware/voucher-integration/tree/main/examples)
in the integration repo are deliberately hand-written for that reason.

## What the spec covers

- The five endpoints (`/v1/auth/token`, `/v1/redemption/check`,
  `/v1/redemption/load`, `/v1/redemption/redeem`,
  `/v1/redemption/refund`).
- Every request and response schema.
- Every error code, with the HTTP status it maps to.
- Realistic examples for the success and error cases.

## What the spec does **not** yet cover

- The Phase 5 customer-bound endpoints
  (`/v1/redemption/customer-vouchers`, the handle-based redeem/refund).
- The Phase 7 webhook event payloads.

Both will be added to the spec in their respective phases.
