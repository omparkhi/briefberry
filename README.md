# Briefberry — AI-Powered Sales & Marketing SaaS

An AI-powered sales and marketing automation platform.

> **Status:** Sprint 0 (M00 — Engineering Foundation)

## Technology Stack

- **Frontend:** React 19, Vite 8, JavaScript
- **Backend:** Node.js, Express 5, JavaScript ES Modules
- **Database:** PostgreSQL 18, Prisma ORM 7 (`@prisma/adapter-pg` + `pg`)
- **Queue / Background Jobs:** Redis 7 (WSL2 on Windows), BullMQ
- **Validation:** Zod
- **Logging:** Pino (`pino-pretty` in development)
- **Testing:** Vitest, Supertest
- **CI:** GitHub Actions

## Project Structure

```text
briefberry/
├── client/                  # React + Vite frontend
│   ├── src/
│   └── package.json
├── server/                  # Express API + BullMQ worker
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/          # env.js, logger.js, prisma.js, redis.js
│   │   ├── middleware/      # requestId.js, requestLogger.js, errorHandler.js
│   │   ├── queues/          # index.js, test.queue.js
│   │   ├── routes/          # health.routes.js, jobs.routes.js
│   │   ├── workers/         # index.js, test.worker.js
│   │   └── app.js
│   ├── tests/               # Vitest + Supertest test suite
│   ├── .env                 # Local secrets (gitignored)
│   ├── package.json
│   ├── prisma.config.ts
│   └── vitest.config.js
├── docs/                    # Architecture & roadmap docs
├── .github/workflows/ci.yml # GitHub Actions CI
├── .env.example             # Environment variable template
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 22+ (LTS) and npm
- PostgreSQL 18+ with a database named `briefberry`
- Redis 7+ (on Windows, via WSL2 + Ubuntu)

## Local Setup

### 1. Install Dependencies

```bash
cd client && npm install
cd ../server && npm install
```

### 2. PostgreSQL Setup

Ensure PostgreSQL is running and the `briefberry` database exists. Apply Prisma migrations:

```bash
cd server
npx prisma migrate dev
npx prisma generate
```

To validate the schema without connecting to the database:

```bash
cd server
npx prisma validate
```

### 3. Redis Setup (Windows via WSL2 Ubuntu)

Check WSL2 distributions:

```powershell
wsl --list --verbose
```

If Redis is not yet installed in Ubuntu, install it once:

```powershell
wsl -d Ubuntu -u root -e bash -lc "apt-get update && apt-get install -y redis-server"
```

Start Redis in WSL2 Ubuntu and verify:

```powershell
wsl -d Ubuntu -u root -e bash -lc "service redis-server start && redis-cli ping"
```

Expected output: `PONG` (accessible from Windows at `127.0.0.1:6379`).

### 4. Environment Configuration

Create `server/.env` based on `.env.example`:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `PORT` | No | `5000` | Express server port (1–65535) |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection URL (`postgresql://...`) |
| `REDIS_URL` | **Yes** | — | Redis connection URL (`redis://127.0.0.1:6379`) |
| `LOG_LEVEL` | No | env-based | `fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent` |
| `CORS_ORIGIN` | No | `*` | Allowed CORS origin |

> Frontend variables must use the `VITE_` prefix and must **never** contain server secrets.
> Environment variables are validated on startup by `server/src/config/env.js` using Zod. Invalid or missing required variables fail fast without printing secret values.

## Running the Project

Run each process in its own terminal:

### Frontend

```bash
cd client
npm run dev
```

### Backend API

```bash
cd server
npm run dev      # development with nodemon
# npm start      # production
```

### Background Worker (BullMQ)

```bash
cd server
npm run worker:dev  # development with nodemon
# npm run worker    # production
```

## API Foundation Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/v1/health` | API liveness check + `X-Request-ID` |
| `GET` | `/api/v1/db-health` | PostgreSQL / Prisma health check |
| `GET` | `/api/v1/redis-health` | Redis connectivity & latency check |
| `GET` | `/api/v1/queues/health` | BullMQ queue health and job counts |
| `POST` | `/api/v1/jobs/test` | Enqueue a test job (`{ message?, idempotencyKey? }`) |
| `GET` | `/api/v1/jobs/test/:jobId` | Inspect status & result of a test job |

All responses include the `X-Request-ID` header. Errors use a consistent JSON format containing `requestId` and suppress stack traces in production.

## Testing, Validation & Build

```bash
# Backend unit & API tests (Vitest + Supertest)
cd server && npm test

# Backend syntax check
cd server && npm run check

# Prisma schema validation
cd server && npx prisma validate

# Frontend production build
cd client && npm run build
```

## Troubleshooting

- **`Environment validation failed`**: Ensure `server/.env` contains valid `DATABASE_URL` and `REDIS_URL`. See `.env.example`.
- **`Connection refused` to Redis (`127.0.0.1:6379`)**: WSL2 Ubuntu stops when idle. Start Redis with `wsl -d Ubuntu -u root -e bash -lc "service redis-server start && redis-cli ping"`.
- **Prisma `DATABASE_URL` error**: Check that PostgreSQL is running and `server/.env` matches your local credentials.
- **API runs but jobs stay `waiting`**: Ensure the separate worker process (`npm run worker:dev`) is running.
