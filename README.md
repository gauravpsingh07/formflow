# FormFlow

Full-stack form builder with authentication, dynamic form creation, public submissions, analytics, webhook delivery tracking, and retry jobs.

This monorepo combines the original frontend and backend projects into one resume-friendly repository:

- `frontend/` - React + Vite workspace UI for login, dashboard, form builder, public forms, responses, analytics, and settings.
- `backend/` - NestJS API for auth, form CRUD, fields, public submissions, analytics, webhook endpoints, delivery logs, and retry jobs.

## Tech Stack

- Frontend: React, Vite, React Router, Tailwind CSS, Vitest
- Backend: NestJS, TypeScript, Prisma, PostgreSQL, Redis, Jest
- DevOps: Docker, Docker Compose, Kubernetes manifests, GitHub Actions

## Features

- JWT authentication with protected workspace routes.
- Form CRUD, field management, publish and unpublish workflows.
- Public form rendering and submission by slug.
- Response review and form analytics.
- Webhook endpoint management, delivery logging, and retry processing.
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

## Local Development

Install both apps:

```bash
npm run install:all
```

Create env files:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Start the full Docker stack:

```bash
docker compose up --build
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:3000`

Backend health: `http://localhost:3000/health`

## Run Separately

Start database services:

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

## Validation

```bash
npm run lint
npm run test
npm run build
```

## Original Project Docs

- Backend details: [`backend/README.md`](backend/README.md)
- Frontend details: [`frontend/README.md`](frontend/README.md)
