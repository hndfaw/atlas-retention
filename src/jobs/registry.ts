import { reindexJob } from "./reindex.js";
import type { RegisteredJob } from "./types.js";

const jobs = new Map<string, RegisteredJob>([
  ["reindex", { name: "reindex", description: "Rebuild the local dataset search index.", handler: reindexJob }],
]);

export function listJobs(): RegisteredJob[] {
  return [...jobs.values()].sort((left, right) => left.name.localeCompare(right.name));
}

export function findJob(name: string): RegisteredJob | undefined {
  return jobs.get(name);
}

export function registerJob(job: RegisteredJob): void {
  if (jobs.has(job.name)) throw new Error("Job '" + job.name + "' is already registered.");
  jobs.set(job.name, job);
}
