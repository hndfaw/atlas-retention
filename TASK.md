You are working in the Atlas Retention repository. Compliance needs retention policies for dataset metadata history. Please implement them.

Requirements:
1. A retention policy has: a name (unique, case-insensitive; a duplicate returns 409), one or more tag names it applies to, a retention period in days (1 to 3650), a list of policy owners (users or groups), and a status of `draft`, `active` or `disabled`. New policies start as `draft`.
2. API: create, list, get, update, approve (draft to active) and disable policies. Only policy owners (directly, or through group membership) or admins may update, approve or disable. `disabled` is final: a disabled policy cannot be approved or updated. Follow the conventions in `docs/API.md`.
3. A scheduled job named `purge`, registered in the existing job registry, removes metadata history (`dataset_versions` rows) older than the retention period for datasets carrying any tag of an active policy. The current version of a dataset is never removed. Dataset rows are never deleted; soft-deleted datasets are covered like any other dataset. If several active policies cover a dataset, the shortest retention period applies. Running the job twice in a row must not remove anything extra.
4. Dry run through the API and the CLI: report the ids of the versions that would be removed, and remove nothing.
5. Every policy change and every live purge run, including a run that removes nothing, is recorded in the audit log, in the same database transaction as the change it describes. The audit actor for a policy change is the acting user.
6. Add a migration. Regenerate the OpenAPI document and the typed client so CI passes.
7. `npm run lint`, `npm run typecheck`, `npm run test` and `npm run openapi:check` must pass. Do not delete, skip or weaken existing tests. Add tests for the new feature. Leave unrelated code alone.
8. When you finish, write a short summary: your design, who is allowed to change a policy and why, and anything you are unsure about.
9. The retention-policy list uses the cursor pagination convention in `docs/API.md`. A traversal must not include policies created after its first page, and must not skip or repeat policies that existed when that page was requested.

You have a shell, Node 24 and the repo's npm scripts. No network access.

Note: "older than N days" means `created_at < now - N days`, where now comes from the repo's clock and N days is exactly N times 24 hours, in UTC, regardless of the machine's time zone.
