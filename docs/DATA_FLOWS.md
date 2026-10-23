# Data flows & retained metadata

## Application database (PostgreSQL)

Stores accounts, sessions (token hashes via Better Auth), profiles, posts, media metadata, follows/blocks/mutes, articles, videos metadata, campaigns, PDF metadata/checksums, training room metadata, reports, moderation actions, ranking audit summaries, notification rows (privacy-preserving text only).

Does **not** store: DM plaintext, DM attachment plaintext, Matrix room event bodies.

## Object storage / local `storage/`

Uploads, quarantined PDFs, reading derivatives, video originals. Public PDFs should be served from an isolated media origin without session cookies in production (`MEDIA_ORIGIN_URL`).

## Redis

BullMQ job payloads (IDs, not file bytes), rate-limit buckets, short-lived cache keys.

## Matrix homeserver (when configured)

Ciphertext, device lists, room membership metadata. Groundwork stores only `messaging_profiles` linkage.

## LiveKit (when configured)

Media/signaling for training rooms. Signaling is server-readable; media/data may use E2EE with separate key distribution.

## Retention (initial policy)

- Operational request logs: minimize; redact secrets; ≤ 30 days recommended
- Ranking audit log: 90 days
- Campaign review documents: retain-until field (default 365 days)
- Deleted account content: primary DB soft-delete then hard-delete job; object storage async delete; backups per backup schedule
