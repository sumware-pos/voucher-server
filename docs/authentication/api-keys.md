# API keys

An **API key** identifies your integration to the voucher service. It is a
long-lived, 256-bit hex string. You receive it once, when an HQ admin
provisions a client in the admin cockpit; the service stores **only its
HMAC**, never the plaintext. If you lose your key, the admin generates a
new one and the old one stops working immediately.

```
2f8e1a47b9c0d3e6f4a8c1d2b7e5f3a91c8d4e6f2a3b5c8d1e4f7a2b6c9d3e5f8
─────────────────────────────────────────────────────────────────
                  256 bits, 64 hex characters
```

## What an API key gives you

The key alone **cannot** call any redemption endpoint. It only buys you a
short-lived JWT — see [Token exchange](/authentication/token-exchange).
Every redemption call carries the JWT, not the key.

Each key is tied to:

- **A channel** (`pos` or `ecom`). The JWT will carry that channel as an
  authoritative claim, and the server enforces channel-specific rules
  (PIN required on `ecom`, code-only on `pos`).
- **A store id** (for POS clients). Multi-store retailers issue one key
  per store — the JWT's `store_id` claim is what the server checks for
  check-locks, per-store reporting, and so on.

## Storage

| Environment | Where to store the key |
|---|---|
| Server-side (POS backend, eCom backend) | Secret manager (Vault / AWS Secrets Manager / 1Password Connect / …). Inject as an env var at start. |
| In-store devices | Each store has **one** key in its central POS backend, not on every till. Tills use their own short-lived token through the backend. |
| eCom frontend (browser) | **Never.** The key is server-side only. |

## Rotation

Rotate when:

- A staff member with key access leaves.
- A backup containing the key is compromised.
- You see anomalous traffic that suggests theft.

Rotation is a single admin-cockpit click; the new key is shown once, the
old one stops working at the same moment. Tokens already issued from the
old key remain valid until their (short) TTL expires — usually 15
minutes. To force-revoke an active token, also disable the client; tokens
won't be refresh-issued.

## Common mistakes

- **Hard-coding the key in source.** Make it config.
- **Logging request bodies that include the key.** The key only appears
  in the body of `POST /v1/auth/token`; never log that endpoint's body.
- **Reusing one key across many stores.** One key per store keeps blast
  radius small and per-store audit trails honest.
