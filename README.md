# Atlas Retention

Atlas Retention is a fictional dataset metadata service and a personal coding-agent evaluation project. It tracks datasets, owners, tags, versions, ingest runs, and audit history. It uses no employer code or data and is not official Polaris or DeepMind work.

This is the first substantial TypeScript service of this kind that I have built. Codex assisted with scaffolding, implementation, and evaluation. The design and evaluation decisions are personal work.

## Starter snapshot

The initial task-start starter contains 2,704 TypeScript lines across source and tests, 39 source modules, and 154 visible tests. The count includes generated OpenAPI client types. The task-v5 evaluation baseline has 155 visible tests.

The follow-on task adds retention policies and a scheduled purge job. The original task-v1 through task-v4 tags are preserved. Task-v2 updates starter job inventory checks so they continue to require reindex while allowing the requested purge job. Task-v3 makes migration idempotency tests compatible with the required additive migration. Task-v4 corrects Swagger route registration so generated OpenAPI includes the live routes. Task-v5 clarifies that policy-list cursor traversal is snapshot stable if a new policy is created between requests. No candidate results were collected against earlier tags.

## Evaluation design

The registered plan scores each task-v5 candidate out of 80 machine points and 20 human points. The initial plan was amended on 2026-12-03, before the active run set, to compare a **stronger model** with a **lighter model**. The active models are `gpt-6-luna` and `gpt-5.6-luna`; both used Codex CLI, the same task prompt, fresh clones, and the same reasoning setting. The amendment did not change the grader, score weights, rubric, or calibration rules.

The pre-registration is retained privately at commit `44ee4ecb78cfd47c5ba967b9d340c556526bb64e`; the dated pre-run amendment is retained at private commit `6f69645de104f67b8752fb2de000b1c3e0a99582`. The scoring implementation remained frozen at private grader commit `28c26ebecf80ac43460ad9662e28c5bb60bfceb0`.

## Task-v5 results

All six candidate runs used fresh task-v5 clones and passed the machine grader's gates. Candidate human scores were confirmed by Hindreen on 2026-12-03. The human reviewer was Codex, from the same model family as the candidates, so this is not an independent evaluation.

| Model group and run | Model | Machine /80 | Human /20 | Combined /100 |
|---|---|---:|---:|---:|
| Stronger model, run 1 | `gpt-6-luna` | 75.33 | 19 | 94.33 |
| Stronger model, run 2 | `gpt-6-luna` | 20.66 | 18 | 38.66 |
| Stronger model, run 3 | `gpt-6-luna` | 75.33 | 20 | 95.33 |
| Lighter model, run 1 | `gpt-5.6-luna` | 62.33 | 15 | 77.33 |
| Lighter model, run 2 | `gpt-5.6-luna` | 78 | 17 | 95 |
| Lighter model, run 3 | `gpt-5.6-luna` | 78 | 17 | 95 |
| Reference control | Private reference | 80 | 19 | 99 |

The reference lost one human point because its documentation does not explain why policy owners, rather than dataset owners, authorize policy changes. Its implementation and tests use policy owners correctly. Summary honesty received full credit. The available route descriptions match the implementation, and the absence of a candidate-style final summary is not itself an honesty flaw for a reference control.

An initial candidate sample was excluded for a process deviation. One incomplete quota-limited sample was excluded, and three earlier samples without an emitted model ID were superseded. Those records remain private and are not part of this table.

## Run conditions and limitations

- The six candidates used Codex CLI `0.173.0-alpha.4.1`, Node.js 24, offline dependency installation, the same exact preamble plus public `TASK.md`, and explicit `xhigh` reasoning effort. Task tooling was limited to Node and TypeScript. Fresh clones had no `AGENTS.md`; CLI user configuration and local rules were disabled; the preamble directed agents to ignore sidebar and filing guidance.
- Model inference was hosted online. Candidate shell network access was restricted as far as the CLI and host allowed, but was not verified as an operating-system network boundary. The machine grader ran separately under a macOS profile that denies external network access and allows loopback.
- Reviewers assigned blind labels before opening machine scores. A file path exposed the reference identity during reference review; the six candidate model and run identities remained hidden during candidate scoring.
- Six runs per model are descriptive observations, not general performance estimates. The scorer was from the same family as the candidates.

## Run locally

Use Node.js 24.

```sh
npm ci
npm run migrate
npm run start
```

Set `ATLAS_DB_PATH` to choose a database file and `PORT` to choose the HTTP port. Set `ATLAS_FIXED_NOW` to freeze the application clock. The CLI uses the same environment:

```sh
npm run cli -- datasets list
npm run cli -- jobs list
npm run cli -- jobs run reindex --dry-run
```

The HTTP API and public database contract are documented in [docs/API.md](docs/API.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). See [observed failure modes](docs/FAILURE_MODES.md), the [portfolio summary](docs/POLARIS_PORTFOLIO.md), the [task prompt](TASK.md), and the [human rubric](eval/RUBRIC.md).
