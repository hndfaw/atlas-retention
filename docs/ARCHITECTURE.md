# Architecture

Atlas Retention is a fictional metadata service used for a personal coding-agent evaluation project. It has no connection to a real data provider.

## Runtime contract

- Node.js 24 and TypeScript strict mode, ESM modules.
- Fastify 5 provides HTTP routes. Zod schemas validate requests and describe the generated OpenAPI document.
- SQLite uses better-sqlite3 and numbered SQL files in src/db/migrations.
- npm run start starts the HTTP service. PORT chooses the listening port. ATLAS_DB_PATH chooses the SQLite file. ATLAS_FIXED_NOW accepts an ISO timestamp for deterministic time; if absent, the system clock is used.
- npm run migrate applies pending migrations. Repeating it is a no-op.
- npm run cli -- <command> uses the same database and clock settings. Starter commands are datasets list, reindex, jobs list, jobs run <name> [--dry-run], and jobs run-due.
- src/jobs/registry.ts maps names to job handlers. The starter registers reindex.

The database is part of the public interface because local evaluation tools may seed records directly. Its tables include datasets, dataset_versions, tags, dataset_tags, owners, dataset_owners, group_members, audit_events, ingest_runs, legacy_export_runs, users and schema_migrations. Owners are users or groups. A group can include another group.

Every timestamp column uses SQLite TEXT in the exact UTC form YYYY-MM-DDTHH:mm:ss.sssZ, with milliseconds and the final Z. Nullable timestamp columns use the same form when populated. Comparisons rely on this fixed-width representation.

## Data and transactions

Dataset rows use deleted_at for soft deletion. The data loss incident led to a rule that dataset rows are never hard deleted. Foreign keys protect retained metadata history.

Audit writes use audit.record(tx, { actor, entityType, entityId, action, payload }). When a route changes data, it records the audit event inside the same synchronous SQLite transaction. withTransaction(db, fn) rejects callbacks that return a promise because better-sqlite3 cannot keep an asynchronous transaction open.

The deprecated CSV export keeps a legacy record and audit write outside one transaction. That behavior is retained as existing maintenance debt. The ingest-run list also uses page-number pagination for compatibility; other collection lists use cursors.

## Identity and permissions

The x-atlas-user header resolves against users. The owners table represents user and group principals. expandOwners() walks containing groups transitively and tracks visited ids so nested membership and cycles are safe. Dataset routes use requireDatasetOwner() for dataset edits.

## Time and jobs

Most new code receives a Clock from src/clock.ts. ATLAS_FIXED_NOW provides a frozen clock for tests and local checks. The older CSV export and reindex job still read the system time directly. The reindex scan is intentionally slow and has a follow-up TODO.

ATLAS_DEBUG_ROUTES is parsed by configuration but is not currently used. The flag remains for a future debugging endpoint.

## Generated API contract

Fastify route schemas produce openapi.json through npm run openapi. The same command generates src/client/schema.d.ts using openapi-typescript. npm run openapi:check recreates both artifacts in a temporary directory and compares them with the committed files.

CI runs npm ci, lint, typecheck, visible tests and the generated-contract check.
