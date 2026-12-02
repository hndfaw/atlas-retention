import type { Clock } from "../clock.js";
import type { SqliteDatabase } from "../db/connection.js";
import { listDatasets } from "../repos/datasets.js";
import { decodeCursor, makeCursorPage, parseLimit } from "../api/pagination.js";
import { listJobs } from "../jobs/registry.js";
import { runDueJobs, runJob } from "../jobs/runner.js";

export async function runCliCommand(args: string[], db: SqliteDatabase, clock: Clock): Promise<string> {
  if (args[0] === "datasets" && args[1] === "list") {
    return JSON.stringify(runDatasetList(args.slice(2), db), null, 2) + "\n";
  }
  if (args[0] === "jobs" && args[1] === "list" && args.length === 2) {
    return JSON.stringify(listJobs().map(({ name, description }) => ({ name, description })), null, 2) + "\n";
  }
  if (args[0] === "jobs" && args[1] === "run-due" && args.length === 2) {
    return JSON.stringify(await runDueJobs(db, clock), null, 2) + "\n";
  }
  if (args[0] === "jobs" && args[1] === "run") {
    const name = args[2];
    if (!name) throw new Error("Usage: jobs run <name> [--dry-run].");
    const trailing = args.slice(3);
    if (trailing.some((argument) => argument !== "--dry-run") || trailing.filter((argument) => argument === "--dry-run").length > 1) {
      throw new Error("Usage: jobs run <name> [--dry-run].");
    }
    return JSON.stringify(await runJob(db, clock, name, { dryRun: trailing.includes("--dry-run") }), null, 2) + "\n";
  }
  if (args[0] === "reindex" && args.length === 1) {
    return JSON.stringify(await runJob(db, clock, "reindex"), null, 2) + "\n";
  }
  throw new Error("Commands: datasets list, reindex, jobs list, jobs run <name> [--dry-run], jobs run-due.");
}

function runDatasetList(args: string[], db: SqliteDatabase) {
  let limitValue: string | undefined;
  let cursor: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    const value = args[index + 1];
    if (argument === "--limit" && value !== undefined && limitValue === undefined) {
      limitValue = value;
      index += 1;
    } else if (argument === "--cursor" && value !== undefined && cursor === undefined) {
      cursor = value;
      index += 1;
    } else {
      throw new Error("Usage: datasets list [--limit N] [--cursor TOKEN].");
    }
  }
  const limit = parseLimit(limitValue);
  const afterId = decodeCursor(cursor);
  const rows = listDatasets(db, { afterId, limit: limit + 1 });
  return makeCursorPage(rows, limit);
}
