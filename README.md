# FormFlow

Full-stack form builder with authentication, dynamic form creation, public submissions, response review, CSV export, analytics, and webhook delivery tracking.

This monorepo is the primary FormFlow demo repository and contains the complete local application:

- `frontend/` - React + Vite workspace UI for login, dashboard, form builder, public forms, responses, analytics, and settings.
- `backend/` - NestJS API for auth, form CRUD, fields, public submissions, analytics, webhook endpoints, delivery logs, and retry jobs.

FormFlow is an engineering demonstration. Use synthetic data only. It is not HIPAA-compliant, IRB-approved, production healthcare software, or approved for real participant or protected health information.

## Tech Stack

- Frontend: React, Vite, React Router, Tailwind CSS, Vitest
- Backend: NestJS, TypeScript, Prisma, PostgreSQL, Redis, BullMQ, Swagger, Jest
- DevOps: Docker, Docker Compose, Kubernetes manifests, GitHub Actions

## Features

- JWT access/refresh authentication with silent access-token renewal.
- Protected workspace routes with per-route rate limiting.
- Form CRUD, field management, form duplication, publish and unpublish workflows.
- Public form rendering and submission by slug.
- Response review, CSV export, and form analytics.
- Webhook endpoint management, delivery logging, retry processing, and an
  optional BullMQ delivery queue/worker.
- Interactive OpenAPI docs at `/docs`.
- Dockerized local stack with PostgreSQL, Redis, backend, and frontend.
- CI for backend lint/tests/build and frontend lint/tests/build.

## Repository Layout

```text
formflow/
  backend/      NestJS API, Prisma schema, migrations, tests, Dockerfile
  frontend/     React app, routes, tests, Dockerfile
  .github/      Monorepo CI workflow
  docker-compose.yml
  package.json  Root helper scripts
```

## Interview Demo with Docker Compose

Docker Compose is the recommended demo path. The checked-in defaults require no local env file and start PostgreSQL, Redis, the API, and the frontend. The backend image generates the Prisma client when it builds, then applies committed migrations before the API starts.

Run these commands from the repository root:

```bash
# Clean first run (or after code/dependency changes)
docker compose up --build

# Restart later using existing images and demo data
docker compose up

# Stop without deleting PostgreSQL data
docker compose down

# Reset all demo data (destructive)
docker compose down -v
```

Wait for the services to become healthy, then open:

| Service | URL |
| --- | --- |
| Frontend | `http://localhost:5173` |
| Backend API | `http://localhost:3000` |
| Health check | `http://localhost:3000/health` |
| Swagger/OpenAPI | `http://localhost:3000/docs` |

Copy `.env.example` to `.env` only when overriding Compose defaults. Its database and Redis URLs intentionally use Docker service names (`postgres` and `redis`), while the component env examples use `localhost` for processes run directly on the host.

## Run Separately

Install both applications and create their host-development env files:

```bash
npm run install:all
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Start only the database services:

```bash
docker compose up -d postgres redis
```

Backend:

```bash
cd backend
npm ci
npm run migrate
npm run dev
```

Frontend:

```bash
cd frontend
npm ci
npm run dev
```

`VITE_API_URL` is read by the user's browser. Locally it must be `http://localhost:3000`, not the Docker-only hostname `http://backend:3000`.

## Synthetic Demo Walkthrough

After registering a demo account, manually create this interview form:

- Title: **Community Resource Follow-Up — Synthetic Demo**
- Description: **This demonstration uses synthetic information and is not collecting real participant or health data.**
- Participant code — Text — Required
- Preferred follow-up method — Radio (`Phone`, `Email`, `Text`) — Required
- Best follow-up date — Date — Optional
- Primary resource need — Select (`Food`, `Housing`, `Transportation`, `Healthcare resources`, `Other`) — Required
- Additional information — Textarea — Optional

Publish the form, open its `/f/:slug` link in a private window, submit a fictional response, and return to the protected workspace to review the response, export CSV, and open analytics. Do not enter real names, contact details, participant records, or health information.

## Deployment and Security Limitations

- Frontend-only hosting is not a full FormFlow deployment. A reachable backend, PostgreSQL, and the appropriate backend configuration are also required, and `VITE_API_URL` must be set to the backend's public HTTPS origin before the frontend is built or started.
- Refresh tokens are stored in browser local storage and are not backed by a complete server-side revocation/session system. A production design should use institutionally reviewed token storage, rotation, expiration, and revocation controls.
- Webhook destinations are not yet protected by complete private-network/IP validation. Treat outbound webhook SSRF prevention as required production work and only configure trusted demo URLs.
- Response detail uses submission-time field snapshots, but reporting is not fully version-aware: CSV and analytics group surviving fields by current labels, analytics omits deleted fields, and CSV retains deleted-field snapshot columns. A future version should make schema-version grouping explicit.
- The Compose secrets and credentials are local-demo defaults, not production secrets. Production use requires secret management, TLS, monitoring, backups, authorization review, privacy review, and institutional security approval.
- The optional BullMQ webhook queue is disabled by default (`WEBHOOK_QUEUE_ENABLED=false`); Redis is still included so it can be enabled deliberately for testing.

## Validation

```bash
npm run lint
npm run test
# Requires a migrated PostgreSQL database (the Compose stack provides one).
npm --prefix backend run test:e2e -- --runInBand
npm run build
```

## Component Docs

- Backend details: [`backend/README.md`](backend/README.md)
- Frontend details: [`frontend/README.md`](frontend/README.md)
