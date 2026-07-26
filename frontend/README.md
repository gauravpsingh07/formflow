# FormFlow Frontend

![Coverage](./docs/badges/coverage.svg)

React + Vite application in the primary FormFlow monorepo, with protected workspace routes, public form sharing, response review, CSV export, analytics, and webhook management.

## Project Overview

This app provides:

- authentication screens
- protected dashboard and workspace routes
- form creation and builder UI
- field editing and live preview
- publish / unpublish controls
- public form rendering and submission
- response review, analytics, and webhook settings

## Full-Stack Demo

Docker Compose from the parent `formflow/` directory is the recommended interview-demo path:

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

The local endpoints are:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3000`
- Health check: `http://localhost:3000/health`
- Swagger/OpenAPI: `http://localhost:3000/docs`

Frontend-only hosting is not a complete FormFlow deployment. The backend API and PostgreSQL must also be deployed, backend CORS must allow the frontend origin, and `VITE_API_URL` must point to the backend's public HTTPS URL before the frontend is built or started.

## Prerequisites

- Node.js 20
- npm
- the backend API running at `http://localhost:3000`

## Getting Started

### 1. Install dependencies

```bash
npm ci
```

### 2. Create your local environment file

```bash
cp .env.example .env.local
```

```env
VITE_API_URL=http://localhost:3000
```

### 3. Start the dev server

```bash
npm run dev
```

The app runs on `http://localhost:5173`. `VITE_API_URL` is used by the browser, so the local value is `http://localhost:3000`, not the Docker-only hostname `http://backend:3000`. Restart Vite after changing `.env.local`.

## Scripts

- `npm run dev` starts the Vite dev server
- `npm run build` builds the production bundle
- `npm run preview` previews the built app locally
- `npm run lint` runs ESLint
- `npm run test` runs the Vitest suite
- `npm run test:cov` runs frontend tests with coverage output
- `npm run badge:coverage` regenerates the checked-in coverage badge

## Main Routes

### Public

- `/login`
- `/register`
- `/f/:slug`

### Protected

- `/dashboard`
- `/forms`
- `/forms/:formId`
- `/forms/:formId/responses`
- `/analytics`
- `/settings`

## Tests

The automated suite covers:

- login form submission and redirect behavior
- form builder field creation flow
- CSV download access-token refresh and one-time retry behavior
- accessible public field grouping, error announcements, reorder controls, and analytics chart descriptions

Run the suite with:

```bash
npm run test:cov
```

## CI

GitHub Actions runs Node 20 on every push and pull request, then executes:

- `npm ci`
- `npm run lint`
- `npm run test:cov`
- `npm run build`

## Security

- tracked frontend env files were removed from source control
- `.env.example` documents the expected public configuration shape without storing live values
- no backend credentials or tokens belong in this repo
- access and refresh tokens currently use browser local storage; a production deployment needs institutionally reviewed token storage and complete server-side session revocation
- frontend validation is not a security boundary; the backend must continue to validate and authorize every request
- use synthetic demo data only; FormFlow is not HIPAA-compliant, IRB-approved, production healthcare software, or approved for real participant or protected health information

## Notes

- restart the Vite dev server after changing `.env.local`
- a plain `Failed to fetch` error usually means the backend is down or the API URL is wrong
- outbound webhook destinations remain subject to a documented SSRF limitation until the backend has complete private-network/IP blocking; configure only trusted demo URLs
