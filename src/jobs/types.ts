import type { Clock } from "../clock.js";
import type { SqliteDatabase } from "../db/connection.js";

export interface JobContext {
  db: SqliteDatabase;
  clock: Clock;
  actor: string;
}

export interface JobOptions {
  dryRun: boolean;
}

export interface JobResult {
  job: string;
  dryRun: boolean;
  startedAt: string;
  completedAt: string;
  details: Record<string, unknown>;
}

export type JobHandler = (context: JobContext, options: JobOptions) => Promise<JobResult> | JobResult;

export interface RegisteredJob {
  name: string;
  description: string;
  handler: JobHandler;
}
