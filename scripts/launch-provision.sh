#!/usr/bin/env bash
# Provision Blob + Upstash, set launch env, migrate Neon, deploy production.
# Requires: authenticated Vercel CLI (`vercel whoami`).
set -euo pipefail
cd "$(dirname "$0")/.."

SCOPE="${VERCEL_SCOPE:-hamzahhafdaoui-7489s-projects}"
PROJECT="${VERCEL_PROJECT:-groundwork}"
APP_URL="${APP_URL:-https://groundwork-two-lake.vercel.app}"

echo "== whoami =="
npx vercel whoami

echo "== link =="
npx vercel link --yes --scope "$SCOPE" --project "$PROJECT" || true

echo "== blob store =="
npx vercel blob create-store groundwork-media --access public --region iad1 --yes --scope "$SCOPE" \
  || echo "(blob store may already exist)"

echo "== upstash =="
npx vercel install upstash --yes --scope "$SCOPE" \
  || npx vercel integration add upstash --yes --scope "$SCOPE" \
  || echo "(upstash may need dashboard confirmation)"

echo "== launch env =="
printf 'true' | npx vercel env add NEXT_PUBLIC_LAUNCH_MODE production --scope "$SCOPE" --force || true
printf '%s' "$APP_URL" | npx vercel env add NEXT_PUBLIC_APP_URL production --scope "$SCOPE" --force || true
printf '%s' "$APP_URL" | npx vercel env add BETTER_AUTH_URL production --scope "$SCOPE" --force || true

echo "== pull env =="
npx vercel env pull .env.vercel.local --yes --scope "$SCOPE" --environment production

echo "== migrate =="
if grep -q '^DATABASE_URL=' .env.vercel.local; then
  set -a
  # shellcheck disable=SC1091
  source .env.vercel.local
  set +a
  npm run db:migrate
else
  echo "DATABASE_URL missing from pulled env — migrate skipped" >&2
  exit 1
fi

echo "== deploy =="
npx vercel deploy --prod --yes --scope "$SCOPE"

echo "== verify =="
curl -sS "$APP_URL/api/health"
echo
curl -sS -o /dev/null -w "welcome:%{http_code}\n" "$APP_URL/welcome"
