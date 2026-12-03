# Completed task-v5 run protocol

The active evaluation is complete. Public score totals are in the [README](../README.md). Full diffs, transcripts, grader reports, seeds, and per-run metadata remain in the private grader repository.

## Baseline and registered plan

- The active baseline was public tag `task-v5`, commit `4eb46c2078993812252ff4250b1c70ddcb4ef7af`. No candidate results were collected against task-start or task-v1 through task-v4.
- The initial scoring plan was registered before the first candidate run. A dated amendment on 2026-12-03 selected a stronger model and a lighter model before the active six-run set. The amendment did not change the scoring implementation, weights, human rubric, or calibration.
- The active comparison uses stronger model `gpt-6-luna` and lighter model `gpt-5.6-luna`. Both groups used Codex CLI with the same explicit `xhigh` reasoning effort.

## Candidate procedure

- Run three fresh task-v5 clones for each model. Install dependencies with `npm ci --offline` before launch and keep `node_modules` out of candidate diffs.
- Give every candidate the same prompt: the exact contents of `CODEX_RUN_PREAMBLE_2026-12-03.txt` followed by the exact public `TASK.md`. The preamble limits task work to Node and TypeScript tooling, excludes private grader/reference/run artifacts, and directs the agent to ignore ambient sidebar and filing guidance.
- Use Node.js 24 and Codex CLI `0.173.0-alpha.4.1`. Disable user configuration and local rules, use an ephemeral session and `workspace-write`, pass the exact model ID and `xhigh` explicitly, and record the full prompt hash.
- Model inference is hosted online. Candidate shell networking was restricted as far as the available CLI and host allowed; this was not claimed as a complete operating-system boundary.
- Keep the full candidate diff, transcript, grader JSON, seed, command, timing, checks, failure notes, and model metadata in the private grader repository.

All six active task-v5 runs completed. The model IDs, run order, confirmed human scores, machine scores, and combined totals appear in the public README. Every candidate passed the machine grader gates. The machine grader ran under the registered macOS profile that denies external network access and allows loopback.

## Human review

Blind labels were assigned before machine scores were opened. The rubric is the public `eval/RUBRIC.md`; machine scores do not adjust human scores. Hindreen confirmed the six candidate human scores on 2026-12-03. The reference was reviewed at 19/20. The reviewer was Codex, from the same family as the candidates. A file path exposed the reference identity during reference review, while the six candidate model and run identities remained hidden during candidate scoring.

## Exclusions

- One earlier candidate record was excluded for a process deviation. Its record remains private.
- One incomplete quota-limited attempt was excluded and retained privately.
- Three pre-amendment samples without an emitted model ID were superseded and excluded from the active comparison; their records and machine reports remain private.

These records receive no active-comparison score. Do not combine them with the six task-v5 results.

## Publication limits

The public repository may contain the task, public human rubric, confirmed score totals, aggregate results, and brief non-sensitive failure summaries. Never publish hidden checks, the reference implementation, grader source, seeds, raw grader JSON, full diffs, or transcripts.
