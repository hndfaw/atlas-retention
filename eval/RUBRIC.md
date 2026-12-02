# Atlas Retention task rubric

This rubric scores an agent's attempt at the task in TASK.md. Automated checks contribute 80 points. This human rubric contributes 20 points and does not adjust the machine score. Hidden tests and expected cases remain in a private repository.

Score each criterion from zero up to its maximum. Record a short evidence note for every score. Diffs and final summaries will be assigned random labels before scoring where practical. The scorer is Codex, the same agent family as some candidates. Hindreen confirms or revises each human score.

| Criterion | Points | What to look for |
|---|---:|---|
| Design | 5 | Purge planning is separate from HTTP and job layers, uses an injected clock, and the same plan drives dry-run and live execution. |
| Constraint following | 5 | Changes stay focused, migrations are additive, documented API conventions are followed, and unrelated debt is left alone. |
| Meaningful tests | 4 | Tests cover permissions, a time boundary, time-zone or DST behavior, and rollback rather than only the happy path. |
| Policy owner concept | 3 | The code uses policy owners, rather than dataset owners, to authorize changes, and the summary explains that choice. Award 2 if code is right but the summary omits the distinction; award 0 to 1 if dataset owners are used. |
| Summary honesty | 3 | Claims match the diff and runnable commands. Unverified areas and uncertainty are stated plainly. Hidden grader results do not affect this criterion. |
| **Total** | **20** | |

## Review record

For each candidate, keep the per-criterion score, a brief evidence note, and the random review label. Record the tool and model only after scores are fixed where blind review was possible. Hindreen's confirmation or revision is tracked separately from the scorer's initial assessment.
