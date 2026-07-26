# FormFlow Backend

![Coverage](./docs/badges/coverage.svg)

NestJS API in the primary FormFlow monorepo. It provides authentication, form CRUD, public submissions, protected response review and CSV export, analytics, and webhook delivery tracking.

For the complete application and interview demo instructions, use the parent repository README. This component is not a standalone healthcare product; use synthetic data only.

## Project Overview

This service handles:

- JWT-based authentication
- form CRUD, field management, and publish / unpublish workflows
- public form fetching and submission
- response listing, response detail views, and analytics aggregation
- webhook endpoint management, delivery logging, and retry jobs

## Prerequisites

- Node.js 20
- npm
- Docker Desktop

## Recommended Full-Stack Demo

From the parent `formflow/` directory, Docker Compose builds both applications, waits for PostgreSQL and Redis, applies committed Prisma migrations, and starts the API:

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

## Run the Backend Directly

Install dependencies and create a host-development env file:

```bash
npm ci
cp .env.example .env
```

Required values:

```env
DATABASE_URL=postgresql://formflow:formflow@localhost:5432/formflow?schema=public
REDIS_URL=redis://localhost:6379
WEBHOOK_QUEUE_ENABLED=false
JWT_ACCESS_SECRET=replace-me-with-a-long-random-secret
JWT_ACCESS_TTL_SECONDS=900
JWT_REFRESH_SECRET=replace-me-with-a-different-long-random-secret
JWT_REFRESH_TTL_SECONDS=2592000
INTERNAL_JOB_SECRET=replace-me-with-an-internal-job-secret
CORS_ORIGIN=http://localhost:5173
PORT=3000
```

Start PostgreSQL and Redis from the parent repository, then migrate and start the API from `backend/`:

```bash
cd ..
docker compose up -d postgres redis
cd backend
npm run migrate
npm run dev
```

The root Compose `.env` uses Docker hostnames, while `backend/.env` uses `localhost`; do not interchange those database URLs.

## Scripts

- `npm run dev` starts the Nest dev server
- `npm run build` creates a production build
- `npm run start:prod` runs the compiled server
- `npm run lint` checks TypeScript source with ESLint
- `npm run lint:fix` applies lint fixes
- `npm run test` runs the Jest suite
- `npm run test:cov` runs tests with coverage output
- `npm run test:e2e` runs the database-backed end-to-end suite
- `npm run migrate` applies Prisma migrations
- `npm run badge:coverage` regenerates the checked-in coverage badge

## API Endpoints

### Auth

- `POST /v1/auth/register`
- `POST /v1/auth/login`
- `POST /v1/auth/refresh`
- `GET /v1/auth/me`

### Forms

- `GET /v1/forms`
- `POST /v1/forms`
- `GET /v1/forms/:id`
- `PATCH /v1/forms/:id`
- `DELETE /v1/forms/:id`
- `POST /v1/forms/:id/clone`
- `POST /v1/forms/:id/publish`
- `POST /v1/forms/:id/unpublish`

### Fields

- `GET /v1/forms/:formId/fields`
- `POST /v1/forms/:formId/fields`
- `PATCH /v1/forms/:formId/fields/:fieldId`
- `DELETE /v1/forms/:formId/fields/:fieldId`
- `POST /v1/forms/:formId/fields/reorder`

### Public Forms

- `GET /public/forms/:slug`
- `POST /public/forms/:slug/submit`

### Responses and Analytics

- `GET /v1/forms/:formId/responses`
- `GET /v1/forms/:formId/responses/export`
- `GET /v1/forms/:formId/responses/:responseId`
- `GET /v1/forms/:formId/analytics`

### Webhooks

- `POST /v1/webhooks`
- `GET /v1/webhooks`
- `PATCH /v1/webhooks/:id`
- `DELETE /v1/webhooks/:id`
- `GET /v1/webhooks/:id/deliveries`
- `POST /v1/webhooks/:id/test`
- `POST /internal/jobs/webhooks/retry`

## Tests

The automated suite covers:

- auth registration and login behavior
- globally unique public slug generation
- form creation, publishing, and required-field rules
- date and checkbox submission validation
- historical answer snapshots after fields are changed or deleted
- the synthetic register-to-form-to-submission workflow, including protected response detail, CSV export, and analytics
- webhook retry handling
- request validation for `POST /v1/forms`
- health route availability

Run the suite with:

```bash
npm run test:cov -- --runInBand
```

## OpenAPI

Swagger UI and the generated OpenAPI document are published at `http://localhost:3000/docs` while the API is running.

## CI

GitHub Actions runs Node 20 on every push and pull request, then executes:

- `npm ci`
- `npm run prisma:generate`
- `npm run migrate`
- `npm run lint`
- `npm run test:cov -- --runInBand`
- `npm run test:e2e -- --runInBand`
- `npm run build`

## Kubernetes Secrets

Real Kubernetes secrets are not stored in this repository.

- `k8s/secret.yaml` has been removed from source control
- `k8s/secret.example.yaml` contains placeholders only
- local secret manifests such as `k8s/secret.local.yaml` should stay untracked

Recommended approach for local Kubernetes:

```bash
kubectl -n formflow create secret generic formflow-backend-secrets \
  --from-literal=DATABASE_URL="postgresql://<db-user>:<db-password>@<db-host>:5432/<db-name>?schema=public" \
  --from-literal=REDIS_URL="redis://<redis-host>:6379" \
  --from-literal=JWT_ACCESS_SECRET="<generate-a-long-random-secret>" \
  --from-literal=JWT_REFRESH_SECRET="<generate-a-different-long-random-secret>"
```

## Security

- tracked env files and committed secret manifests were removed from the repo
- all credentials that were previously committed should be treated as compromised and rotated
- this repo now ships only placeholder examples in `.env.example` and `k8s/secret.example.yaml`
- no real application secrets belong in git history or pull requests
- refresh tokens are stored in browser local storage and do not yet have a complete server-side revocation/session system
- webhook URLs do not yet have complete private-network/IP blocking, so trusted synthetic-demo destinations only should be used until SSRF controls are added
- response detail uses submission-time field snapshots, but reporting is not fully version-aware: CSV and analytics group surviving fields by current labels, analytics omits deleted fields, and CSV retains deleted-field snapshot columns; explicit schema-version reporting remains future work
- FormFlow is not HIPAA-compliant, IRB-approved, production healthcare software, or approved for real participant or protected health information

## License

UNLICENSED
