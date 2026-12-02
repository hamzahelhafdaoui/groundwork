# Feature status — Groundwork

Honest inventory of what this repository delivers. Missing external services produce **unavailable** states, not fake success screens.

Legend: **Implemented** · **Tested** · **Partial** · **Unavailable** (needs external service / further work)

## Core social

| Capability | Status | Notes |
|---|---|---|
| Register / sign in (email+password, Argon2id) | Implemented · Tested (API/seed) | Passkeys wired via Better Auth plugin |
| Profiles (handle, bio, tabs) | Implemented | No legal-name requirement |
| Short posts (280 configurable, grapheme+URL counting) | Implemented · Unit tested | Docs in CHARACTER_COUNTING.md |
| Images (≤4), alt text, CW | Implemented | Magic-byte validation |
| Replies, threads, reposts, quote posts | Implemented | Thread draft publish states |
| Likes, bookmarks | Implemented | |
| Follows + protected follow requests | Implemented | |
| Blocks / mutes schema | Partial | Blocks enforced; keyword mutes stored, feed filter partial |
| Mentions / hashtags | Implemented | |
| Link previews | Partial | SSRF-safe fetcher present; not auto-attached in composer UI yet |
| Following feed (chronological) | Implemented · Tested | No injected recommendations |
| Discover (deterministic policy) | Implemented · Unit tested | Mutual-aid share configurable |
| Mutual Aid feed | Implemented | Dedicated mode preserved |
| Notifications | Implemented | Privacy-preserving copy |
| Reporting | Implemented | Message disclosure consent required |

## Publishing modules

| Capability | Status | Notes |
|---|---|---|
| Articles (TipTap, sanitize, drafts, revisions, reader) | Implemented | Autosave, TOC, share card |
| Videos (upload, progress, processing states) | Partial | Worker marks ready with original rendition; ffmpeg adaptive ladders not bundled |
| Campaigns / mutual aid | Implemented | External donation links; totals source distinguished |
| Campaign payment destination audit | Implemented | Stronger auth method recorded |
| Campaign review documents | Schema ready | Restricted table; upload UI not fully exposed |
| PDF library + discussion | Implemented | Quarantine → local scan → reading copy |
| PDF full-text search / OCR | Partial | Scanned flag; OCR not included |

## Live & messaging

| Capability | Status | Notes |
|---|---|---|
| Training rooms (schedule, roles, materials, notices) | Implemented | |
| LiveKit token issuance + E2EE refuse-on-missing-keys | Implemented | Requires LIVEKIT_* env |
| LiveKit media session UI | Partial | Token path works; full in-browser room UI thin |
| Matrix E2EE DMs | Implemented · needs MATRIX_* env | Client DM UI + session provision; ciphertext never copied to app DB |
| Device verification / key backup UX | Partial | Secret-storage bootstrap on session start; fuller UX still TBD |

## Privacy, moderation, ops

| Capability | Status | Notes |
|---|---|---|
| Privacy settings overview | Implemented | |
| Data export / deletion docs | Partial | Pages + DELETION.md; full automated export job TBD |
| Moderator queues UI | Partial | Reports API + schema; queue UI minimal |
| PWA manifest | Implemented | Capability detection; offline article/PDF save TBD |
| Workers (PDF, video) | Implemented | BullMQ + Redis; inline fallback when Redis absent |
| i18n EN/AR + RTL | Implemented | Additional locales straightforward |
| Durable media (Vercel Blob) | Implemented | Uses `BLOB_READ_WRITE_TOKEN`; local disk fallback in dev |
| Distributed rate limits (Upstash) | Implemented | Falls back to Postgres buckets |
| Welcome / launch onboarding | Implemented | Signed-out `/` → `/welcome` |
| Launch health probes | Implemented | `/api/health` reports storage + rate-limit backends |

## Explicitly not claimed

- Production readiness for high-risk real-world use without independent security review
- Immunity to government interference, shutdowns, infiltration, or compromised devices
- Internal donation wallet / card storage
- Stories / Snapchat-style camera
- Paid reach, paid verification advantages, impression revenue share
