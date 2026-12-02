# Launch checklist — Groundwork

## Live URL

Production: https://groundwork-two-lake.vercel.app  
Team: `hamzahhafdaoui-7489s-projects` · Project: `groundwork`

## Required for launch (done or provisioned at deploy)

- [x] Next.js production deploy on Vercel
- [x] Neon Postgres + migrations + seed (fictional demo accounts)
- [x] Public access (SSO protection disabled)
- [x] Auth cookies / Better Auth secrets
- [x] Deterministic Discover policy + Mutual Aid feed
- [x] Welcome / onboarding entry for signed-out users
- [x] Rate limits on posts & uploads
- [x] Vercel Blob (`BLOB_READ_WRITE_TOKEN`) — store `groundwork-media`
- [x] Upstash Redis (marketplace `KV_REST_API_*` / `REDIS_URL`) for distributed rate limits
- [x] `media_objects` migration applied on Neon
- [x] `NEXT_PUBLIC_LAUNCH_MODE=true` on production

## Optional / later

- [ ] Custom domain
- [x] Matrix E2EE DM client in Groundwork (`/messages/client`)
- [ ] Production Matrix homeserver URL + admin token (`MATRIX_*`)
- [ ] LiveKit for training rooms
- [ ] Dedicated worker process for heavy PDF/video pipelines
- [ ] Independent security review before high-risk use
- [ ] Legal review of privacy/terms/age policy drafts

## Demo accounts (fictional)

Password: `groundwork-demo-pass`

- organizer@example.test (@river_coop)
- journalist@example.test (@notes_from_field)
- newcomer@example.test (@new_sprout)

## Honest unavailable states

Messages and live training show unavailable when Matrix/LiveKit are not configured. Do not present those as fully live capabilities until credentials exist.
