# Observed failure modes

This evaluation separates implementation behavior from the evidence in an agent's tests and final summary. Scores and model/run details are in the [README](../README.md); private diffs and grader reports are not published here.

## Areas reviewers examined

- **Time boundaries:** selecting versions exactly at a retention cutoff and using UTC consistently matter. Human reviews found different levels of test evidence for exact cutoffs and time-zone behavior.
- **Atomic writes:** a purge and its audit record should succeed or roll back together. Reviewers checked whether the tests demonstrated rollback, not just a successful purge.
- **Authorization:** policy changes belong to policy owners, including nested group members, with administrator oversight. Dataset ownership alone does not establish policy ownership. Candidate implementations used policy-owner authorization; one final summary did not explain that distinction clearly.
- **Pagination:** a cursor traversal should remain stable if a new policy is created between page requests. The task-v5 prompt and API documentation state this requirement.

## Grader calibration

The final private mutation calibration checked that harmless changes such as test-title edits, paired module/test moves, and a helper addition retained full credit. Mutations to time handling, authorization, transaction behavior, current-version protection, and pagination lost the expected points. These are calibration results, not claims that every candidate made those mistakes.

Several machine scores varied substantially across the six runs, from 20.66 to 78 out of 80. The human scores ranged from 15 to 20 out of 20. The small run set is descriptive and does not establish general model performance.
