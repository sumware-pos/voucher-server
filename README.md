# SUMWARE Voucher — Integration

Public-facing developer documentation for the SUMWARE voucher / gift-card
service. The rendered site lives at **<https://dev.sumware.at>**; this
repository is the source.

If you are a **POS vendor, eCom adapter, or CRM integrator** — start at
[Getting started](docs/getting-started/overview.md). If you only want the
spec, jump to [`public/openapi.yaml`](public/openapi.yaml) or the Postman
collection in [`public/postman/`](public/postman).

## What is in this repo

```
docs/                  Markdown source — VitePress builds it into the site.
public/                Static assets served as-is.
  openapi.yaml         Versioned OpenAPI 3.1 spec (snapshot per release).
  openapi.json
  postman/             Importable Postman collection + sandbox environment.
examples/              Copy-pasteable per-language reference implementations.
  curl/                Every endpoint as a small shell script.
  node/                Node 22+, built-in fetch.
  axios/               JS using axios.
  js/                  Browser fetch.
  go/                  Go using net/http.
  csharp/              .NET 8 HttpClient.
  rust/                reqwest.
postman/               Source of the collection (mirrored into public/postman).
```

## Two redemption paths

The portal distinguishes two ways a POS / eCom client identifies a voucher:

| | Plain voucher code | Ephemeral voucher handle |
|---|---|---|
| Used when | The cashier scans the **voucher** (paper / QR) | The cashier scans the customer's **loyalty card** *(Phase 5)* |
| Field | `code` | `voucher_handle` |
| Lifetime | The voucher's | ~20 minutes |
| Treat as | Secret — like a credit-card number | Short-lived token, store-bound |

See [docs/redemption/code-vs-handle.md](docs/redemption/code-vs-handle.md)
for the side-by-side comparison.

## Build the site locally

```bash
npm install
npm run docs:dev      # http://localhost:5173
npm run docs:build    # static output in docs/.vitepress/dist/
```

## Reporting issues

Use GitHub Issues on this repo for documentation problems and integration
questions. Bugs in the voucher service itself live elsewhere — your
SUMWARE contact can point you at the right tracker.
