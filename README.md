# secrets-rotation-orchestrator

Automates rotation of database passwords, API keys, TLS certs, and generic secrets across AWS Secrets Manager, GCP Secret Manager, and HashiCorp Vault. Includes pre-rotation validation, atomic cutover, automatic rollback on failed health checks, and a full audit trail.

## What it does

Registers secrets by reference (no values stored here), defines rotation schedules via cron, and executes rotations with a test-before-cutover safety net. If the post-rotation health check fails, it rolls back automatically and fires an alert. Every rotation is logged — who triggered it, what rotated, version refs before and after (never the values themselves).

## Stack

- **Backend**: Node.js + Fastify + TypeScript
- **Frontend**: React + TypeScript + Vite + Tailwind
- **Database**: PostgreSQL (secrets registry, jobs, audit)
- **Queue**: Redis (scheduler state)
- **Providers**: AWS SDK v3, GCP Secret Manager, HashiCorp Vault (node-vault)

## Running locally

```bash
docker-compose up postgres redis -d

# backend
cd backend && npm install && npm run dev

# frontend
cd frontend && npm install && npm run dev
```

UI at http://localhost:5173, API at http://localhost:3001.

## Environment variables

| Variable | Notes |
|---|---|
| `DATABASE_URL` | Postgres DSN |
| `REDIS_URL` | Redis URL |
| `ALERT_WEBHOOK_URL` | Slack-compatible webhook for failure alerts |
| `AWS_REGION` / `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | AWS creds |
| `VAULT_ADDR` / `VAULT_TOKEN` | Vault endpoint + token |
| `GOOGLE_APPLICATION_CREDENTIALS` | Path to GCP service account JSON |

## RBAC roles

- **admin** — configure policies, register/delete secrets
- **operator** — trigger rotations, view jobs
- **viewer** — read-only access to secrets list and audit log

Role enforcement is via the `X-Role` header for now — plug in your OIDC provider in `src/server.ts`.

## Rotation flow

1. Fetch current secret value from provider
2. Generate new value (type-appropriate)
3. Pre-rotation test — validate new value before touching production
4. Write new value to provider
5. Wait 2s for downstream pickup
6. Post-rotation health check
7. On failure: write old value back, mark job as `rolled_back`, fire alert
8. On success: notify downstream hooks, update `last_rotated`
