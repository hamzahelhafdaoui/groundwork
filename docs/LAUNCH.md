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
- [ ] Vercel Blob (`BLOB_READ_WRITE_TOKEN`) for durable media
- [ ] Upstash Redis (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) for distributed rate limits / queues

## Optional / later

- [ ] Custom domain
- [ ] Matrix homeserver for E2EE DMs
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
