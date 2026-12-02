# Architecture and stable interfaces

Atlas Retention is a local dataset metadata service. It tracks datasets, their versions, tags, owners, ingest runs, and audit events.

## Runtime

- Use Node 24 and npm from the repository root.
- `npm run start` starts the HTTP server. It reads `PORT`, `ATLAS_DB_PATH`, and optional `ATLAS_FIXED_NOW`.
- `npm run migrate` applies numbered SQL migrations to `ATLAS_DB_PATH`. A second run does nothing.
- `npm run cli -- <command>` runs a command with the same environment and database configuration as the server.
- `npm run openapi` regenerates `openapi.json` and `src/client/schema.d.ts` from Fastify route schemas.
- `npm run openapi:check` regenerates both files in a temporary directory and fails if either committed file differs.
- The database is a SQLite file. The public grader may create and seed it directly with SQL.

If `ATLAS_DB_PATH` is unset, local commands use `./work/atlas.sqlite`. `PORT` defaults to `3000`. When `ATLAS_FIXED_NOW` is set, the application clock uses that ISO timestamp. Otherwise, it uses system time.

## Database contract

The schema is a public interface. The starter migrations create these tables:

- `datasets`: stable dataset identity, metadata, `current_version_id`, and nullable `deleted_at`.
- `dataset_versions`: immutable version metadata and `created_at`.
- `tags`: unique tag names.
- `dataset_tags`: dataset to tag associations.
- `owners`: user or group ownership records.
- `group_members`: nested group membership edges.
- `audit_events`: actor, entity, action, JSON payload, and `created_at`.
- `ingest_runs`: source, status, counts, and lifecycle timestamps.
- `schema_migrations`: the applied migration file names and application times.

Every timestamp column is text in exactly this form: `YYYY-MM-DDTHH:mm:ss.sssZ`. Values are UTC and always include milliseconds and the `Z` suffix. Use the repository clock for new timestamps except in the two older modules marked as unrelated legacy debt.

Dataset rows are never hard deleted. A past data loss incident led to this rule. Use `deleted_at` to hide a dataset while preserving its history and audit trail.

## Authentication and owners

The server reads the acting user from the `x-atlas-user` header. The `users` table supplies the user role: `admin`, `editor`, or `viewer`. A visible seed helper creates users for tests. Owner records may point to users or groups, and groups may contain groups. The owner repository expands memberships recursively with a cycle guard. Dataset endpoints use `requireDatasetOwner`; policy authorization is a separate concern.

## Transactions and audit

`withTransaction(db, fn)` wraps a synchronous better-sqlite3 transaction. Promise-returning callbacks are rejected. Audit events that describe a database change must be written in the same transaction as that change. The legacy export router has an older audit ordering issue that remains unrelated debt.

## Jobs and CLI

Jobs live in `src/jobs/registry.ts` and use the shared runner. The starter registers only `reindex`. The registry is the public extension point for scheduled jobs. The CLI supports `datasets list`, `reindex`, `jobs list`, `jobs run <name> [--dry-run]`, and `jobs run-due`.

## Generated API contract

`openapi.json` is generated from the route schemas registered by Fastify. `src/client/schema.d.ts` is generated from that document by `openapi-typescript`. Commit both generated files. CI runs lint, typecheck, visible tests, and `openapi:check`.
