# Key rotation

Rotating an API key is a single admin-cockpit action — the new key is
shown once; the **old key stops working at the same moment**. Tokens
already issued from the old key remain valid until their TTL expires
(15 minutes max).

## When to rotate

- Routinely — annual rotation is the lower bound; quarterly is healthier.
- A staff member with key access leaves.
- A backup containing the key is compromised.
- Anomalous traffic on the client's audit log.

## How to roll it without downtime

The voucher service has no "two keys at once" concept — one client, one
active key. To roll without dropping calls:

1. Generate the new key in the admin cockpit. Capture the plaintext —
   it is shown once.
2. Push the new key into your secret store under a versioned key
   (`voucher_api_key_v2`).
3. Roll the application config to read `voucher_api_key_v2`. Restart /
   reload — new tokens are exchanged with the new key.
4. The old key is invalidated **the moment** the new one is generated.
   In-flight tokens from the old key keep working until they expire (≤ 15
   minutes), so a careful rolling restart sees no gap.

If you cannot tolerate even a brief failure on existing tokens, the
admin cockpit also supports disabling-then-rotating with a manual
coordination window — ask your SUMWARE contact.

## After a suspected compromise

Treat key rotation as an incident step, not a recovery step:

- Rotate the key immediately.
- Pull the admin audit (`/v1/admin/audit/...`) for that client over the
  exposure window.
- Identify any redemption that does not belong to your business. Refund
  it via the refund endpoint; the audit log will carry the reversal too.
- The voucher service runs maker-checker on admin actions and a
  hash-chained audit log — both make compromise detectable and reversible.
