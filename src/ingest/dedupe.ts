import type { SourceRecord } from "./types.js";

export interface DedupedRecords {
  records: SourceRecord[];
  duplicates: number;
}

export function dedupeRecords(records: readonly SourceRecord[]): DedupedRecords {
  const bySourceKey = new Map<string, SourceRecord>();
  for (const record of records) bySourceKey.set(record.sourceKey.toLocaleLowerCase("en-US"), record);
  return { records: [...bySourceKey.values()], duplicates: records.length - bySourceKey.size };
}
