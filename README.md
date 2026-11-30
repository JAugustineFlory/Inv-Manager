# Inv-Manager

Inv-Manager is a full-stack inventory management application. It has a React,
TypeScript, and Vite frontend; a FastAPI backend; and a PostgreSQL database.
The API supports account registration and login, a public global catalogue, and
authenticated personal inventory management.

The frontend is deployed at
[inv-manager-augustine.netlify.app](https://inv-manager-augustine.netlify.app).
The API and database are currently intended for local development; production
backend hosting is not configured in this repository yet.

## Features

- Register an account and sign in with a bearer token.
- Browse the global catalogue without signing in.
- View items belonging to the signed-in account.
- Create, increment, decrement, and delete personal inventory items.
- Store accounts and items in PostgreSQL.
- Run the local frontend, API, and database using Docker Compose.

## Repository layout

```text
backend/
  alembic/       Database migration configuration and revisions
  app/           FastAPI application, models, schemas, and security helpers
  scripts/       Database seed script
  Dockerfile     API container image
frontend/
  src/           React application and API client
  Dockerfile     Vite development container image
compose.yaml     Local frontend, API, and PostgreSQL services
.env.example    Environment-variable template
```

## Prerequisites

- Git
- Docker Desktop with Docker Compose

Docker Compose runs the frontend, API, and database in containers. Node.js is
only needed if you choose to run the frontend directly on your computer instead
of in its container.

## Local setup

1. Clone the repository and open a terminal in its root directory.
2. Copy `.env.example` to `.env`.
3. Replace the placeholder values in `.env`. Use separate strong values for
   `POSTGRES_PASSWORD`, `SEED_DEMO_PASSWORD`, and `JWT_SECRET_KEY`.

   Generate a JWT secret locally with:

   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(32))"
   ```

   Copy the generated output into `.env` after `JWT_SECRET_KEY=`. Do not put
   actual secrets in `.env.example`, commit `.env`, or expose backend secrets
   through frontend variables such as `VITE_*`.

4. Start the application from the repository root:

   ```bash
   docker compose up --build
   ```

5. Open:

   - Frontend: <http://127.0.0.1:5173>
   - API documentation: <http://127.0.0.1:8000/docs>
   - Public API catalogue: <http://127.0.0.1:8000/api/items>

The API service waits for PostgreSQL to become healthy, applies Alembic
migrations, runs the repeatable demo seed, and then starts Uvicorn. The database
is persisted in the `postgres_data` Docker volume.

### Start selected services

To run only the API and its required database:

```bash
docker compose up --build api
```

Compose starts `db` automatically because `api` depends on it. It will not start
the frontend.

To run the database and API in the background:

```bash
docker compose up -d api
docker compose logs -f api
```

To start only PostgreSQL, for example when running the frontend separately:

```bash
docker compose up -d db
```

### Run the frontend on the host for live styling updates

The Compose frontend image copies the frontend source during its build and does
not currently bind-mount your local source directory. For immediate Vite
hot-reload while editing styles, run the frontend directly on your computer:

1. Start the API and database with `docker compose up api`.
2. In another terminal, enter the frontend directory, install dependencies, and
   start Vite:

   ```bash
   cd frontend
   npm ci
   ```

3. Create `frontend/.env.development.local` with:

   ```dotenv
   VITE_API_BASE_URL=http://127.0.0.1:8000
   ```

   This local file is ignored by Git. Then run:

   ```bash
   npm run dev
   ```

4. Open <http://localhost:5173>.

The Vite development server reads `VITE_API_BASE_URL` when it starts. Restart it
after changing that variable.

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `POSTGRES_DB` | PostgreSQL container | Local database name |
| `POSTGRES_USER` | PostgreSQL container | Local database user |
| `POSTGRES_PASSWORD` | PostgreSQL container | Local database password |
| `DATABASE_URL` | Host-run API | Database URL using the host address |
| `DATABASE_URL_DOCKER` | Compose API | Database URL using Compose service name `db` |
| `SEED_DEMO_PASSWORD` | API seed script | Password assigned to seeded demo accounts |
| `JWT_SECRET_KEY` | API | Signs and verifies access tokens |
| `VITE_API_BASE_URL` | Frontend | Base URL used by the browser to call the API |

Variables in `.env.example` are templates only. The Compose API uses
`DATABASE_URL_DOCKER`; from inside the API container, PostgreSQL is reached at
the hostname `db`. A frontend running in the browser uses the published API
address, such as `http://127.0.0.1:8000` during local development.

Never put database credentials, the seed password, or the JWT signing key in a
`VITE_*` variable. Vite variables are included in browser-delivered frontend
code and are not secret.

## API endpoints

The interactive API reference is available at <http://127.0.0.1:8000/docs>
while the local API is running.

| Method | Path | Authentication | Description |
| --- | --- | --- | --- |
| `GET` | `/api/items` | Public | List all items in the global catalogue |
| `POST` | `/api/users` | Public | Register an account |
| `POST` | `/api/auth/token` | Public | Verify credentials and issue a bearer token |
| `GET` | `/api/users/me/items` | Bearer token | List the signed-in user's items |
| `POST` | `/api/items` | Bearer token | Create an item for the signed-in user |
| `PATCH` | `/api/items/{item_id}` | Bearer token | Update an item owned by the signed-in user |
| `DELETE` | `/api/items/{item_id}` | Bearer token | Delete an item owned by the signed-in user |

For protected routes, send:

```http
Authorization: Bearer <access_token>
```

The token expires after 30 minutes. Item ownership is assigned and checked by
the API; clients should not send a `user_id` to claim ownership. The global
catalogue is intentionally public and includes items across users, so only
include information that is acceptable to expose publicly in that endpoint.

## Seed data

On API startup, `scripts.seed` creates five demo accounts and sample items if
they do not already exist. All demo accounts use the password configured by
`SEED_DEMO_PASSWORD` in `.env`.

Demo account emails:

- `demo@example.test`
- `alex.chen@example.test`
- `priya.patel@example.test`
- `jordan.brooks@example.test`
- `sam.rivera@example.test`

Use the configured local demo password to sign in as any of these accounts.
Do not use demo credentials for a publicly deployed application.

## Database and Docker lifecycle

Stop the containers while preserving the database:

```bash
docker compose down
```

Start them again:

```bash
docker compose up
```

Delete the local database and all its data (destructive):

```bash
docker compose down -v
```

Use `down -v` only when you intentionally want a fresh database. Changing
`POSTGRES_PASSWORD` in `.env` does not change the password inside an already
initialized PostgreSQL volume; recreating the volume causes PostgreSQL to
initialize using the current environment values.

## Development checks

Frontend production build:

```bash
cd frontend
npm run build
```

Frontend tests:

```bash
cd frontend
npm test
```

Frontend lint:

```bash
cd frontend
npm run lint
```

Backend lint (from the backend directory):

```bash
cd backend
uv run --group dev ruff check app
```

## Deployment status and next hosting steps

The frontend is hosted on Netlify. The FastAPI backend is not currently hosted,
and the local Docker Compose configuration is for development only.

To connect a deployed frontend to a hosted API:

1. Deploy the FastAPI application to a host that supports Python or Docker and
   provide a managed PostgreSQL database.
2. Configure backend secrets (`DATABASE_URL`, `JWT_SECRET_KEY`, and any required
   seed settings) through the backend host's secret/environment-variable
   settings.
3. Configure the Netlify site environment variable
   `VITE_API_BASE_URL` to the public HTTPS URL of the API, then redeploy the
   frontend. Vite embeds this value at build time.
4. Add the exact deployed Netlify site origin to the FastAPI CORS
   `allow_origins` list.
5. Confirm that database migrations run safely during deployment and that demo
   seeding is disabled or appropriate for production.

Do not expose a database URL, password, JWT secret, or other server credential
in Netlify's frontend `VITE_*` variables.
