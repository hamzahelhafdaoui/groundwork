# Groundwork

Mobile-first, Twitter-style social platform for organizers, journalists, educators, mutual-aid networks, and people sharing practical knowledge.

**Working name is configurable** via `NEXT_PUBLIC_APP_NAME` (default: Groundwork). Familiar interaction patterns — not Twitter trademarks or assets.

## Live

Production: https://use-groundwork.vercel.app  
Also: https://join-groundwork.vercel.app  
Launch notes: [docs/LAUNCH.md](docs/LAUNCH.md)

## Stack

- Next.js 16.4.x (App Router) + TypeScript + Tailwind
- PostgreSQL (Neon on Vercel) + Drizzle ORM
- Redis / Upstash + BullMQ workers (Postgres rate-limit fallback)
- Vercel Blob for durable media (local disk in development)
- Better Auth (Argon2id passwords, passkeys, HttpOnly cookies)
- TipTap articles, LiveKit training rooms, Matrix E2EE DMs (when configured)

## Quick start (local)

```bash
# Postgres + Redis must be running; see .env.example
cp .env.example .env.local
npm install
npm run db:migrate
npm run db:seed
npm run worker   # separate terminal
npm run dev      # http://localhost:3847
```

Demo accounts (password `groundwork-demo-pass`):

- `organizer@example.test` (@river_coop)
- `journalist@example.test` (@notes_from_field)
- `newcomer@example.test` (@new_sprout)

All seed content is **clearly fictional**.

## Destinations

Home · Explore · Articles · Videos · Mutual Aid · Training Rooms · PDF Library · Notifications · Messages · Profile · Bookmarks · Settings

Mobile bottom nav: Home, Explore, Compose, Notifications, Messages. Other destinations via drawer / Explore shortcuts.

## Documentation

- [FEATURE_STATUS.md](docs/FEATURE_STATUS.md) — implemented / partial / unavailable
- [API.md](docs/API.md)
- [THREAT_MODEL.md](docs/THREAT_MODEL.md)
- [DATA_FLOWS.md](docs/DATA_FLOWS.md)
- [DELETION.md](docs/DELETION.md)
- [DEPLOYMENT.md](docs/DEPLOYMENT.md)
- [LAUNCH.md](docs/LAUNCH.md)
- [CHARACTER_COUNTING.md](docs/CHARACTER_COUNTING.md)
- [RANKING](/legal/ranking) in-app policy page

## Security note

Require **independent security review** before presenting Groundwork as suitable for high-risk real-world use. The platform does not claim immunity to interference, infiltration, or compromised devices.

## License

Source in this repository is provided for development and review. Add an explicit license before public distribution.
