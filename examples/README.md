# Examples

Copy-pasteable reference implementations per language. Every directory
hits the same five endpoints (`token`, `check`, `load`, `redeem`,
`refund`) so you can pick the one closest to your stack and crib from
it.

| Language | Directory | Status |
|---|---|---|
| `curl` | [`curl/`](./curl) | ✅ complete |
| `node` (built-in fetch, Node 22+) | [`node/`](./node) | 🚧 stub |
| `axios` (JS) | [`axios/`](./axios) | 🚧 stub |
| `js` (browser fetch) | [`js/`](./js) | 🚧 stub |
| `go` | [`go/`](./go) | 🚧 stub |
| `csharp` (.NET 8) | [`csharp/`](./csharp) | 🚧 stub |
| `rust` (reqwest) | [`rust/`](./rust) | 🚧 stub |

The site rendering generates the **switchable code-sample tabset** on
each endpoint page from the OpenAPI spec; the example directories here
are the longer, copy-the-whole-file form.
