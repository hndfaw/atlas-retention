# Atlas Retention

Atlas Retention is a fictional dataset metadata service and a personal coding-agent evaluation project. It tracks datasets, owners, tags, versions, ingest runs and audit history. It uses no employer code or data and is not official Polaris or DeepMind work.

This is the first substantial TypeScript service of this kind that I have built. Codex assisted with scaffolding and implementation. The design and evaluation decisions are personal work.

## Starter snapshot

The task-start starter contains 2,704 TypeScript lines across source and tests, 39 source modules, and 154 visible tests. The count includes the generated OpenAPI client types.

The follow-on task asks an agent to add retention policies and a scheduled purge job. The original task-v1 through task-v4 tags are preserved. Before any agent runs, task-v2 updates the starter job inventory checks so they continue to require reindex while allowing the purge job required by the prompt. Task-v3 makes migration idempotency tests compatible with the required additive migration. Task-v4 corrects Swagger route registration so the generated OpenAPI contract includes the live routes. Task-v5 clarifies that policy-list cursor traversal is snapshot stable if a new policy is created between requests. No candidate results were collected against earlier tags.

## Run locally

Use Node.js 24.

```sh
npm ci
npm run migrate
npm run start
```

Set ATLAS_DB_PATH to choose a database file and PORT to choose the HTTP port. Set ATLAS_FIXED_NOW to freeze the application clock. The CLI uses the same environment:

```sh
npm run cli -- datasets list
npm run cli -- jobs list
npm run cli -- jobs run reindex --dry-run
```

The HTTP API and public database contract are documented in docs/API.md and docs/ARCHITECTURE.md.

## Evaluation scope

The task is designed around 80 hidden machine points and a 20 point human rubric. Public evaluation materials and results will be added after the scoring plan is registered and the runs are complete. No scores are claimed in this starter snapshot.

The scoring plan was registered before any candidate run. The private grader pre-registration commit is `44ee4ecb78cfd47c5ba967b9d340c556526bb64e`.
