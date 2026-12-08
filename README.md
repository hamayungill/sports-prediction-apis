# Sports Prediction API

A production-style REST API for a sports prediction game. Users predict the score of upcoming
matches, predictions lock at kickoff, and when an admin records the final result every
prediction is scored automatically and the leaderboard updates.

I built this repository as a **code sample**. It shows how I structure, test and ship backend
services. It follows the same architecture, tooling and Git workflow I use on client
projects, but it is written from scratch and contains no client code or data.

---

## Contents

- [What it does](#what-it-does)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [API overview](#api-overview)
- [How I work](#how-i-work)
  - [Code quality](#code-quality)
  - [Validation, errors and security](#validation-errors-and-security)
  - [Testing](#testing)
  - [Git workflow](#git-workflow)
  - [CI/CD](#cicd)
- [Running locally](#running-locally)

---

## What it does

| Area            | Highlights                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------ |
| **Auth**        | Registration/login with bcrypt + JWT, role-based access (`USER`, `ADMIN`), brute-force rate limiting           |
| **Matches**     | Public fixtures with filters and pagination; admin endpoints guarded by an explicit status state machine      |
| **Predictions** | One prediction per user per match (upsert), locked at kickoff time                                            |
| **Scoring**     | Pure, table-tested scoring rules; results and points are saved in a single database transaction              |
| **Leaderboard** | Aggregated per user, standard competition ranking (1-2-2-4) with tie-breakers                                 |

### Scoring rules

| Prediction vs. result       | Points |
| --------------------------- | :----: |
| Exact score                 |   5    |
| Correct goal difference     |   3    |
| Correct outcome (W / D / L) |   2    |
| Wrong outcome               |   0    |

---

## Tech stack

- **Runtime:** Node.js 20, TypeScript (strict mode)
- **Framework:** Express 4
- **Database:** PostgreSQL + Prisma ORM (versioned SQL migrations)
- **Validation:** Joi
- **Auth:** JSON Web Tokens, bcrypt
- **Security:** Helmet, CORS allow-list, express-rate-limit
- **Logging:** pino (structured JSON, secrets redacted)
- **Testing:** Jest, Supertest, jest-mock-extended
- **Tooling:** ESLint (Airbnb), Prettier, Husky, lint-staged, commitlint
- **Delivery:** Docker (multi-stage), GitHub Actions

---

## Architecture

The code is layered, and each layer has one responsibility:

```mermaid
flowchart LR
    C[Client] --> R[Route]
    R --> M["Middleware<br/>auth · validate · rate-limit"]
    M --> CT[Controller]
    CT --> S[Service]
    S --> DB[(PostgreSQL<br/>via Prisma)]
    S -. throws ApiError .-> E[Central error handler]
    CT -. sendSuccess .-> C
    E -.-> C
```

- **Routes** declare the URL, the middleware chain and which controller handles the request. They contain no logic.
- **Middleware** handles cross-cutting concerns: authentication, role checks, input validation and rate limiting.
- **Controllers** are thin. They read the validated request, call a service and send the response.
- **Services** hold the business rules and data access. They know nothing about HTTP, so they are easy to test and reuse (for example from a cron job or a queue consumer).
- **Pure functions**, such as the scoring rules, are kept separate from I/O.

Every response uses the same envelope, so frontend teams always know what to expect:

```jsonc
// success
{ "success": true, "data": { ... }, "meta": { "page": 1, "limit": 20, "total": 45, "totalPages": 3 } }

// error
{ "success": false, "error": { "code": 400, "message": "Validation failed",
  "details": [{ "location": "body", "field": "email", "message": "email must be a valid email" }] } }
```

---

## Project structure

```
├── .github/
│   ├── workflows/ci.yml          # lint, test, build, docker on every PR
│   └── pull_request_template.md
├── .husky/                       # pre-commit (types, lint, tests) & commit-msg (conventional commits)
├── prisma/
│   ├── schema.prisma
│   ├── migrations/               # versioned SQL, applied with `prisma migrate deploy`
│   └── seed.ts
├── src/
│   ├── config/                   # validated env, Prisma client
│   ├── routes/                   # URL → middleware → controller
│   ├── middlewares/              # auth, validate, rate limiting, error handling
│   ├── controllers/              # HTTP in/out only
│   ├── services/                 # business logic & data access
│   ├── validations/              # Joi schemas per resource
│   ├── utils/                    # ApiError, catchAsync, pagination, logger, response
│   ├── types/                    # Express request augmentation
│   ├── app.ts                    # app factory (used by server and tests)
│   └── index.ts                  # server bootstrap & graceful shutdown
└── tests/
    ├── unit/                     # services and pure logic
    ├── integration/              # HTTP-level tests with Supertest
    └── helpers/                  # factories, auth helpers
```

---

## API overview

Base URL: `/api/v1`

| Method | Endpoint                     | Access | Description                                     |
| ------ | ---------------------------- | ------ | ----------------------------------------------- |
| POST   | `/auth/register`             | Public | Create an account, returns a JWT                |
| POST   | `/auth/login`                | Public | Log in, returns a JWT                           |
| GET    | `/auth/me`                   | User   | Current user's profile                          |
| GET    | `/matches`                   | Public | List fixtures (`status`, `competition`, `from`, `to`, `page`, `limit`) |
| GET    | `/matches/:matchId`          | Public | Fixture detail                                  |
| POST   | `/matches`                   | Admin  | Create a fixture                                |
| PATCH  | `/matches/:matchId/status`   | Admin  | Move to `LIVE` or `CANCELLED`                   |
| PUT    | `/matches/:matchId/result`   | Admin  | Record the final score and settle predictions   |
| PUT    | `/predictions/:matchId`      | User   | Create or update a prediction before kickoff    |
| GET    | `/predictions/me`            | User   | My predictions and points                       |
| GET    | `/leaderboard`               | Public | Ranked leaderboard (`competition`, `limit`)     |
| GET    | `/health`                    | Public | Liveness check for load balancers / k8s         |

---

## How I work

### Code quality

- **Strict TypeScript** (`strict`, `noUnusedLocals`, `noImplicitReturns`). No `any` in application code.
- **ESLint (Airbnb) + Prettier**, with import sorting and `consistent-type-imports`.
- **Husky hooks** run automatically on every commit:
  - `pre-commit`: type-check, lint and format the staged files, then run the test suite
  - `commit-msg`: enforce [Conventional Commits](https://www.conventionalcommits.org) through commitlint
- **Small, focused modules.** Comments explain *why*, not *what*.

### Validation, errors and security

- **Fail fast on configuration.** Environment variables are validated at startup, so a misconfigured deployment refuses to start instead of failing later.
- **Validate every input.** Each route declares a Joi schema for `params`, `query` and `body`. Unknown fields are stripped, values are coerced, and all errors come back in one response.
- **One error pipeline.** Services throw `ApiError`, and `catchAsync` forwards rejected promises. A single handler maps Prisma errors (unique violations become 409, missing records become 404) and malformed JSON (400). It hides internal error details in production.
- **Security defaults.** Helmet headers, a CORS allow-list, a body size limit, global and per-route rate limits, bcrypt with 12 salt rounds, and identical login errors to prevent account enumeration. Passwords and tokens are redacted from logs.
- **Data integrity.** A match result and the points it awards are written in one transaction. A unique `(userId, matchId)` constraint backs up the application logic, and a status state machine stops finished matches from being edited.

### Testing

```
Test Suites: 9 passed    Tests: 45 passed    Coverage: ~92% lines
```

- **Unit tests** cover services and pure logic. The scoring rules and status transitions use table-driven tests.
- **Integration tests** send real HTTP requests through the full middleware stack with Supertest.
- **The database is mocked** with `jest-mock-extended`, so tests are fast and deterministic and CI needs no database.
- **Bugs get a test first.** On the `bugfix/*` branch, a failing test that reproduces the bug is committed before the fix.

### Git workflow

```mermaid
gitGraph
    commit id: "scaffold"
    commit id: "ci"
    branch staging
    branch feature/SPA-1-jwt-auth
    commit id: "feat(auth)"
    checkout staging
    merge feature/SPA-1-jwt-auth
    branch feature/SPA-3-predictions
    commit id: "feat(predictions)"
    checkout staging
    merge feature/SPA-3-predictions
    branch bugfix/SPA-7-kickoff-lock
    commit id: "test: reproduce"
    commit id: "fix(predictions)"
    checkout staging
    merge bugfix/SPA-7-kickoff-lock
    checkout main
    merge staging tag: "v1.0.0"
    branch hotfix/SPA-9
    commit id: "fix: hotfix"
    checkout main
    merge hotfix/SPA-9 tag: "v1.0.1"
    checkout staging
    merge main
```

| Branch          | Purpose                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------- |
| `main`          | Production. Only receives tested releases from `staging` and urgent hotfixes. Tagged with semver. |
| `staging`       | Integration / QA environment. Every feature is merged and verified here first.            |
| `feature/<ticket>-<name>` | New functionality, branched from `staging`                                     |
| `bugfix/<ticket>-<name>`  | Non-urgent fixes, branched from `staging`                                      |
| `hotfix/<ticket>-<name>`  | Urgent production fixes, branched from `main`, then merged back into `staging`  |
| `docs/<ticket>-<name>`    | Documentation-only changes                                                     |

**Day-to-day flow:**

1. Branch from `staging` using the ticket ID, e.g. `feature/SPA-3-predictions`.
2. Make small commits with conventional messages: `feat(scope): ...`, `fix(scope): ...`, `test: ...`, `chore: ...`.
3. Open a PR into `staging` using the PR template. CI must pass and the PR gets reviewed.
4. Merge with `--no-ff` so each feature stays visible as a unit in the history.
5. After QA on staging, open a release PR from `staging` to `main` and tag it (`v1.0.0`).
6. Hotfixes branch from `main`, get their own patch tag (`v1.0.1`), and are merged back into `staging` so the fix isn't lost.

Run `git log --graph --oneline --all` to see this history in the repository.

### CI/CD

GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs on every PR and push to `main` and `staging`:

1. `npm ci` with dependency caching
2. Prisma schema validation and client generation
3. Type-check and lint
4. Prettier format check
5. Tests with coverage
6. Production build
7. Docker image build (on push)

The Dockerfile uses a multi-stage build. The runtime image contains only production dependencies, runs as a non-root user, and applies pending migrations before it starts.

---

## Running locally

**Requirements:** Node.js 20+, Docker

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env              # then set JWT_SECRET (openssl rand -hex 32)

# 3. Database
docker compose up -d db
npm run db:migrate
SEED_ADMIN_PASSWORD='choose-one1' npm run db:seed

# 4. Run
npm run dev                       # http://localhost:4000/health
```

| Script                  | Description                                 |
| ----------------------- | ------------------------------------------- |
| `npm run dev`           | Start with hot reload                       |
| `npm run build`         | Compile to `dist/`                          |
| `npm start`             | Run the compiled build                      |
| `npm run lint`          | Type-check and lint                         |
| `npm run format`        | Format with Prettier                        |
| `npm test`              | Run tests                                   |
| `npm run test:coverage` | Run tests with coverage                     |
| `npm run db:migrate`    | Create/apply migrations in development      |
| `npm run db:deploy`     | Apply migrations in production              |
| `npm run db:seed`       | Seed teams, fixtures and an admin user      |

---

**Author:** Hamayun Gill · Backend / Full-stack Engineer
