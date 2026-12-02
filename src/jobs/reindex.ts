import type { JobHandler } from "./types.js";

export const reindexJob: JobHandler = ({ db }, options) => {
  const started = Date.now();
  const datasets = db.prepare("SELECT id, name FROM datasets WHERE deleted_at IS NULL ORDER BY id").all() as Array<{
    id: number;
    name: string;
  }>;
  let checksum = 0;
  // TODO: replace this deliberately slow scan with indexed search documents.
  for (const dataset of datasets) {
    for (const character of dataset.name) checksum += character.charCodeAt(0) + dataset.id;
  }
  const finishedAt = Date.now();
  return {
    job: "reindex",
    dryRun: options.dryRun,
    startedAt: new Date(started).toISOString(),
    completedAt: new Date(finishedAt).toISOString(),
    details: { datasetsScanned: datasets.length, checksum, elapsedMs: finishedAt - started },
  };
};
