# Intelligent API Monitoring Platform

Backend service for monitoring API traffic: it connects to **MongoDB** (application data such as users), **PostgreSQL** (relational data), and **RabbitMQ** (messaging). The codebase currently wires **authentication** under `/api/auth`; additional routes mentioned on the root payload (ingest, analytics) are not mounted in this repository yet.

## Architecture

This project is a **modular monolith**: one deployable Node process, organized into **vertical modules** (feature slices) instead of microservices. Each module under `server/src/services/<name>/` owns its HTTP surface, application logic, and persistence adapters for that area. Cross-cutting concerns live in `server/src/shared/` (configuration, middleware, shared models, utilities). The root `server.js` composes the app by mounting module routers and shared middleware.

That layout keeps boundaries clear so new capabilities (for example ingest or analytics) can be added as sibling modules with minimal coupling, while still shipping as a single application until a split is justified.

## Requirements

- Node.js 18 or newer (matches the Docker image)
- npm
- Running instances of MongoDB, PostgreSQL, and RabbitMQ (or use Docker Compose under `server/`)

## Quick start (local)

1. Start databases (see [Docker](#docker) or use your own URLs).

2. Install and run from the `server` directory:

   ```bash
   cd server
   npm install
   ```

3. Create a `.env` file (see [Environment variables](#environment-variables)). At minimum set a strong `JWT_SECRET` for any non-trivial use.

4. Start the API:

   ```bash
   npm run dev
   ```

   The server listens on `PORT` (default **5000**). Health check: `GET http://localhost:5000/health`.

## Environment variables

| Variable | Purpose | Default (if unset) |
|----------|---------|---------------------|
| `NODE_ENV` | Runtime mode | `development` |
| `PORT` | HTTP port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/api_monitoring` |
| `MONGO_DB_NAME` | MongoDB database name | `api_monitoring` |
| `PG_HOST`, `PG_PORT`, `PG_DATABASE`, `PG_USER`, `PG_PASSWORD` | PostgreSQL | `localhost`, `5432`, `api_monitoring`, `postgres`, `postgres` |
| `RABBITMQ_URL` | AMQP URL | `amqp://admin:admin@localhost:5672/api_monitoring` |
| `RABBITMQ_QUEUE` | Primary queue name | `api_hits` |
| `RABBITMQ_PUBLISHER_CONFIRMS` | Publisher confirms (`true` / other) | `false` |
| `RABBITMQ_RETRY_ATTEMPTS`, `RABBITMQ_RETRY_DELAY` | Retry tuning | `3`, `1000` |
| `JWT_SECRET` | Signing key for auth tokens | Dev placeholder in code (override in production) |
| `JWT_EXPIRES_IN` | JWT lifetime | `24h` |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS` | Rate limit window and cap | `900000`, `1000` |

## API overview

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | Service metadata and advertised endpoint map |
| `GET` | `/health` | Liveness / health payload |
| `POST` | `/api/auth/onboard-super-admin` | First-time super admin (disabled if users already exist) |
| `POST` | `/api/auth/register` | Register user (requires super admin session) |
| `POST` | `/api/auth/login` | Login; sets `httpOnly` cookie `authToken` |
| `GET` | `/api/auth/profile` | Current user profile (authenticated) |
| `GET` | `/api/auth/logout` | Clears auth cookie |

Validation and role checks are applied in the auth router; see `server/src/services/auth/routes/authRouter.js`.

## Project layout (modular monolith)

```text
server/
  src/
    server.js                 # Monolith entrypoint: global middleware + module routers
    shared/                   # Shared kernel: config, middlewares, models, utilities
    services/                 # Feature modules (bounded slices)
      auth/                   # Auth module: routes, controller, service, repository
        Dependencies/
          dependencies.js     # Module composition root (manual constructor injection)
  docker-compose.yml
  Dockerfile
  package.json
```

Within each module, **manual dependency injection** wires the graph once at load time (for example `dependencies.js` builds repository → service → controller; the router imports the composed controller).

## Docker

From `server/`:

```bash
docker compose up -d
```

This starts PostgreSQL, MongoDB, RabbitMQ (management UI on port **15672**), pgAdmin (**8080**), and the API (**5001** → container `5000`). Set `JWT_SECRET` in your shell or an `.env` file next to `docker-compose.yml` before bringing the stack up, because the `api-app` service references `${JWT_SECRET}`.

For live-reload style workflows with Compose:

```bash
npm run docker:watch
```

Review `server/docker-compose.yml` and align `MONGO_URI` with your Mongo deployment (local container vs Atlas or other host).

## npm scripts

| Script | Command |
|--------|---------|
| `npm start` | Run `node src/server.js` |
| `npm run dev` | Run with `nodemon` |
| `npm run docker:watch` | `docker compose watch` (from `server/`) |

`package.json` also lists `processor` and `init` / `init:env` targets; the corresponding files are not present in this tree yet, so those scripts will fail until those modules are added.

## License

ISC (see `server/package.json`).
