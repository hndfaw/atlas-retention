import type { Clock } from "../clock.js";
import { toTimestamp } from "../clock.js";
import type { SqliteDatabase } from "../db/connection.js";
import { findJob, listJobs } from "./registry.js";
import type { JobResult } from "./types.js";

export async function runJob(
  db: SqliteDatabase,
  clock: Clock,
  name: string,
  options: { dryRun?: boolean; actor?: string } = {},
): Promise<JobResult> {
  const job = findJob(name);
  if (!job) throw new Error("Unknown job '" + name + "'.");
  const result = await job.handler(
    { db, clock, actor: options.actor ?? "cli" },
    { dryRun: options.dryRun ?? false },
  );
  return result;
}

export async function runDueJobs(db: SqliteDatabase, clock: Clock): Promise<JobResult[]> {
  const results: JobResult[] = [];
  for (const job of listJobs()) {
    results.push(await runJob(db, clock, job.name));
  }
  return results;
}

export function jobTimestamp(clock: Clock): string {
  return toTimestamp(clock.now());
}
