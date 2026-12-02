# Launch checklist — Groundwork

## Live URL

**Primary:** https://use-groundwork.vercel.app  
Also: https://join-groundwork.vercel.app · https://groundwork-two-lake.vercel.app  

> `groundwork.vercel.app` is already taken on Vercel’s global namespace and cannot be assigned to this project.

Team: `hamzahhafdaoui-7489s-projects` · Project: `groundwork`

## Required for launch

- [x] Next.js production deploy on Vercel
- [x] Neon Postgres + migrations + seed (fictional demo accounts)
- [x] Public access (SSO protection disabled)
- [x] Auth cookies / Better Auth secrets
- [x] Deterministic Discover policy + Mutual Aid feed
- [x] Welcome / onboarding entry for signed-out users
- [x] Rate limits on posts & uploads
- [x] Vercel Blob (`BLOB_READ_WRITE_TOKEN`) — store `groundwork-media`
- [x] Upstash Redis (marketplace `KV_REST_API_*`) for distributed rate limits
- [x] `media_objects` migration applied on Neon
- [x] `NEXT_PUBLIC_LAUNCH_MODE=true` on production
- [x] Web Analytics enabled
- [x] Stable project domains: `use-groundwork.vercel.app`, `join-groundwork.vercel.app`
- [x] Link previews on public posts
- [x] Keyword mutes in Following feed
- [x] Moderator queue actions (dismiss / hold / remove)
- [x] Authenticated JSON data export (`/api/export`)
- [x] Matrix E2EE DM client in Groundwork (`/messages/client`)
- [x] Production Matrix homeserver (`https://groundwork-matrix.fly.dev`) + `MATRIX_*` env

## Optional / later

- [ ] Own `groundwork.vercel.app` (unavailable — owned elsewhere)
- [ ] Purchased custom domain (e.g. use-groundwork.com — needs billing approval)
- [ ] LiveKit for training rooms
- [ ] Dedicated worker process for heavy PDF/video pipelines
- [ ] Independent security review before high-risk use
- [ ] Legal review of privacy/terms/age policy drafts

## Demo accounts (fictional)

Password: `groundwork-demo-pass`

- organizer@example.test (@river_coop) — moderator/admin for queue demos
- journalist@example.test (@notes_from_field)
- newcomer@example.test (@new_sprout)

## Honest unavailable states

Messages and live training show unavailable when Matrix/LiveKit are not configured. Do not present those as fully live capabilities until credentials exist.
