# FormFlow Frontend

![CI](https://github.com/gauravpsingh07/formflow-frontend/actions/workflows/ci.yml/badge.svg)
![Coverage](./docs/badges/coverage.svg)

React frontend for FormFlow, a form builder product with protected workspace routes, public form sharing, analytics, and webhook management.

## Project Overview

This app provides:

- authentication screens
- protected dashboard and workspace routes
- form creation and builder UI
- field editing and live preview
- publish / unpublish controls
- public form rendering and submission
- response review, analytics, and webhook settings

## Live Demo

The repo is ready for Vercel-style frontend hosting once the backend API is deployed. For local demos, the shared workspace compose file starts the app at `http://localhost:5173`.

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
VITE_API_URL="http://localhost:3000"
```

### 3. Start the dev server

```bash
npm run dev
```

The app runs on `http://localhost:5173`.

For a full-stack demo from the parent `formflow/` workspace, run:

```bash
docker compose up --build
```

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

## Notes

- restart the Vite dev server after changing `.env.local`
- a plain `Failed to fetch` error usually means the backend is down or the API URL is wrong
- this repo is intentionally separate from the backend and talks to it only over HTTP
