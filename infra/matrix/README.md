# Groundwork Matrix homeserver

Synapse on Fly.io for E2EE DMs.

- App: `groundwork-matrix`
- URL: https://groundwork-matrix.fly.dev
- Region: `iad`
- Volume: `synapse_data` → `/data`

## Deploy

```bash
fly auth login
fly deploy --remote-only --app groundwork-matrix
```

## Secrets

- `REGISTRATION_SHARED_SECRET` — shared-secret + open registration
- `MATRIX_ADMIN_PASSWORD` / `MATRIX_ADMIN_USER` — optional bootstrap (admin created via shared secret)

Groundwork Vercel env:

- `MATRIX_HOMESERVER_URL=https://groundwork-matrix.fly.dev`
- `MATRIX_SERVER_NAME=groundwork-matrix.fly.dev`
- `MATRIX_ADMIN_TOKEN` — admin access token for provisioning
