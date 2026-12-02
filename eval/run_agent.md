# Agent run protocol

This file describes the planned run procedure. Exact run dates, tools, model versions, commands, and limitations will be recorded after each run. The scoring plan is registered in the private grader before any candidate run begins.

## Candidate setup

- Use three fresh clones of the public task-v5 commit for Codex and three for Antigravity. The original task-v1 through task-v4 tags remain unchanged. Task-v2 corrects starter job inventory checks, task-v3 makes migration idempotency tests compatible with the required additive migration, task-v4 corrects Swagger route registration so the generated OpenAPI contract includes the live routes, and task-v5 clarifies snapshot-stable policy pagination in the prompt and API docs. No candidate runs were collected against earlier tags.
- Install dependencies from the committed lockfile with npm ci before the agent starts. Confirm this works from the prepared local package cache. Keep node_modules out of the candidate diff.
- Give each run only the exact contents of TASK.md as the task message. Do not add hints or grader details.
- Use Node 24. Record the tool, model as reported by the CLI, date, elapsed time, start commit, final commit, and whether the run completed.
- Restrict candidate shell network access as far as the available tool permits. Model inference may still use a hosted service. Record what was actually blocked and what was not independently verified.

## Codex runs

Codex CLI runs inherit ambient Codex instructions. The current conversation includes sidebar filing instructions outside TASK.md. Unless the run environment can remove them, disclose that extra context in each run's private notes and in the public limitations.

## Antigravity runs

Use the Antigravity CLI and the requested Gemini model if available in the signed-in account. Record the model and quota tier exactly as reported. Do not retry with a different model if quota or credentials block a run. Keep tool-specific memory and sibling candidates outside the run environment where the sandbox permits.

## Candidate records

Keep the full candidate diff, terminal transcript, grader JSON, per-run seed, and private notes under the private grader repository. The public repository may publish only scores, short non-sensitive failure summaries, and aggregate results.

Record for each run:

- tool and model;
- task-v5 commit hash and random seed;
- command and elapsed time;
- final agent message;
- lint, typecheck, test, OpenAPI, migration and network gate results;
- machine score and failure categories;
- a short observed failure summary.

Never publish hidden tests, reference code, grader JSON, seeds, full diffs or transcripts.

## Human scoring

Assign random labels to the six candidate diffs and final messages. Score every run against eval/RUBRIC.md without using machine scores to adjust the rubric. Record the initial score, evidence, and whether Hindreen later confirmed or revised it. State that the scorer is the same agent family as some candidates.

## Calibration and environment notes

The private grader is calibrated on task-start and the reference before candidate runs. The final calibration is repeated five times for each. The final grader is also run once against both trees with the macOS network-denied profile when supported. Reports stay private.
