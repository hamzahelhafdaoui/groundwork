# Threat model (concise)

## Assets

- Account credentials and sessions
- Protected/private social content and media URLs
- Campaign review documents
- E2EE message ciphertext and client keys (Matrix)
- LiveKit room tokens and private-room key material
- Ranking/moderation audit logs

## Adversaries

- Unauthenticated internet attackers
- Authenticated abusive users (harassment, spam, fraud, mass-report)
- Curious operators / compromised app servers
- Malicious or compromised client devices
- SSRF attackers via link previews / uploads

## Key controls

- Argon2id passwords, passkeys, HttpOnly Secure cookies, CSRF via SameSite
- Authorization on every media and content fetch (including direct media URLs)
- Magic-byte upload validation, quarantine, local scanning, isolated CSP on media
- Link-preview SSRF denylist (private IPs, metadata hosts)
- No plaintext DMs in app DB/logs/notifications
- Private training rooms refuse join without E2EE keys (no silent downgrade)
- Deterministic ranking excludes paid boosts and private-message inputs
- Campaign payment-destination changes require re-auth and leave an audit trail

## Residual risks

- Recipient copying of decrypted messages
- Compromised devices / malicious clients
- Metadata visible to Matrix/LiveKit operators
- Backups and previously downloaded files after deletion
- Unlisted links are not access-controlled secrecy

**Independent security review is required before high-risk real-world use.**
