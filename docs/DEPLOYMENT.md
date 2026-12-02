# Deployment

## Requirements

- Node.js 22+
- PostgreSQL 16+ (Neon on Vercel is fine)
- Redis 7+ or Upstash Redis (optional — Postgres rate-limit fallback ships)
- Vercel Blob (`BLOB_READ_WRITE_TOKEN`) for durable uploads on Vercel; local `./storage` in development
- Optional: Matrix Synapse/Dendrite, LiveKit server
- Optional: ffmpeg worker image for video renditions

## Vercel launch path

1. Link project: `vercel link`
2. Blob: `vercel blob create-store groundwork-media --access public --region iad1 --yes`
3. Redis: `vercel install upstash` (or dashboard → Storage)
4. Set `NEXT_PUBLIC_LAUNCH_MODE=true`, `NEXT_PUBLIC_APP_URL`, `BETTER_AUTH_URL` to the production URL
5. `npm run db:migrate` against Neon (`DATABASE_URL`)
6. `vercel --prod`

See [LAUNCH.md](./LAUNCH.md) for the live checklist.

## Steps (self-hosted)

1. Copy `.env.example` → production secrets manager; set strong `BETTER_AUTH_SECRET`.
2. `npm ci && npm run db:migrate`
3. Start web: `npm run start` (after `npm run build`) behind TLS terminator.
4. Start workers: `npm run worker` as a separate process/service.
5. Configure Matrix and LiveKit when ready; until then messaging/live audio show unavailable states.
6. Point `MEDIA_ORIGIN_URL` at a cookie-free origin for public PDFs.

## Backup & restore

- Continuous or nightly `pg_dump` of PostgreSQL; encrypt backups at rest.
- Versioned object-storage replication for `uploads/`, `derivatives/`, `videos/`.
- Redis is disposable (queues rebuild); do not rely on it as source of truth.
- Restore: provision empty DB → restore dump → `npm run db:migrate` (no-op if current) → restore objects → restart web/workers.

## Cost sketch (order-of-magnitude, small community)

- App + workers: 2–4 small VMs or containers
- Managed Postgres + Redis
- Object storage + egress for media
- LiveKit and Matrix if self-hosted: additional CPU/RAM; or managed offerings

Exact costs depend on media volume and live concurrency.
