# Polaris portfolio: Atlas Retention

Atlas Retention is an independent personal software project by Hindreen Abdullah. It is a fictional TypeScript service and evaluation task inspired by public descriptions of the Polaris research-engineering role. It uses no employer code or data and is not official Polaris or DeepMind work.

The project contains a realistic dataset metadata service, a task-v5 prompt for implementing retention policies and a purge job, a public 20-point human rubric, a private 80-point machine grader, and a private reference solution. The initial starter contains 2,704 TypeScript lines across source and tests, 39 source modules, and 154 visible tests. The task-v5 evaluation baseline contains 155 visible tests.

Six fresh-clone runs compared the stronger `gpt-6-luna` model with the lighter `gpt-5.6-luna` model using Codex CLI, a shared prompt, Node and TypeScript task tooling, and the registered rubric. All six machine gates passed. Candidate totals ranged from 38.66 to 95.33 out of 100. Hindreen confirmed the human scores. The reference scored 80/80 machine and 19/20 human, for 99/100. The single reference point deduction reflects missing documentation explaining why policy owners, rather than dataset owners, control policy changes; the reference code and tests use policy-owner checks correctly.

See the [README results and limitations](../README.md), the [task](../TASK.md), and the [human rubric](../eval/RUBRIC.md). The human reviewer was from the same model family as the candidates, and the run set is a small descriptive sample. The private grader, hidden checks, reference code, candidate diffs, and transcripts remain private.

Related project: [Atlas Catalog](https://github.com/hndfaw/atlas-catalog), a TypeScript and React search migration evaluation task.
