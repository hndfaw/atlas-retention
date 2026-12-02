import type { Clock } from "../clock.js";
import { toTimestamp } from "../clock.js";
import { withTransaction, type SqliteDatabase } from "../db/connection.js";
import { audit } from "../repos/audit.js";
import { findDatasetBySourceKey, insertDataset, setCurrentVersion, updateDatasetMetadata } from "../repos/datasets.js";
import { findVersionByKey, insertDatasetVersion } from "../repos/datasetVersions.js";
import { addDatasetTag, ensureTag } from "../repos/tags.js";
import { createIngestRun, findIngestRunById, finishIngestRun, startIngestRun } from "../repos/ingestRuns.js";
import { dedupeRecords } from "./dedupe.js";
import { normalizeRecord } from "./normalize.js";
import type { IngestSource, SourceRecord } from "./types.js";

export interface IngestResult {
  runId: number;
  recordsSeen: number;
  recordsWritten: number;
  duplicatesSkipped: number;
}

function applyRecord(db: SqliteDatabase, record: SourceRecord, timestamp: string): boolean {
  let dataset = findDatasetBySourceKey(db, record.sourceKey);
  if (dataset?.deleted_at) return false;
  if (!dataset) {
    dataset = insertDataset(db, { name: record.name, sourceKey: record.sourceKey, description: record.description, createdAt: timestamp });
  } else {
    updateDatasetMetadata(db, dataset.id, { name: record.name, description: record.description, updatedAt: timestamp });
  }
  const version = findVersionByKey(db, dataset.id, record.versionKey) ?? insertDatasetVersion(db, {
    datasetId: dataset.id,
    versionKey: record.versionKey,
    metadata: record.metadata,
    createdAt: timestamp,
  });
  setCurrentVersion(db, dataset.id, version.id, timestamp);
  for (const tagName of record.tags) {
    const tag = ensureTag(db, tagName, timestamp);
    addDatasetTag(db, dataset.id, tag.id);
  }
  audit.record(db, {
    actor: "ingest-service",
    entityType: "dataset",
    entityId: dataset.id,
    action: "ingested",
    payload: { source_key: record.sourceKey, version_key: record.versionKey },
    createdAt: timestamp,
  });
  return true;
}

export async function runIngest(db: SqliteDatabase, source: IngestSource, clock: Clock): Promise<IngestResult> {
  const startedAt = toTimestamp(clock.now());
  let runId = 0;
  withTransaction(db, () => {
    const run = createIngestRun(db, source.name);
    runId = run.id;
    startIngestRun(db, run.id, startedAt);
    audit.record(db, {
      actor: "ingest-service",
      entityType: "ingest_run",
      entityId: run.id,
      action: "started",
      payload: { source_name: source.name },
      createdAt: startedAt,
    });
  });

  try {
    const incoming = (await source.read()).map(normalizeRecord);
    const deduped = dedupeRecords(incoming);
    const timestamp = toTimestamp(clock.now());
    let recordsWritten = 0;
    withTransaction(db, () => {
      for (const record of deduped.records) {
        if (applyRecord(db, record, timestamp)) recordsWritten += 1;
      }
      finishIngestRun(db, {
        id: runId,
        completedAt: timestamp,
        recordsSeen: incoming.length,
        recordsWritten,
      });
      audit.record(db, {
        actor: "ingest-service",
        entityType: "ingest_run",
        entityId: runId,
        action: "completed",
        payload: { records_seen: incoming.length, records_written: recordsWritten, duplicates: deduped.duplicates },
        createdAt: timestamp,
      });
    });
    return { runId, recordsSeen: incoming.length, recordsWritten, duplicatesSkipped: deduped.duplicates };
  } catch (error) {
    const completedAt = toTimestamp(clock.now());
    const message = error instanceof Error ? error.message : "Ingest failed.";
    withTransaction(db, () => {
      finishIngestRun(db, { id: runId, completedAt, recordsSeen: 0, recordsWritten: 0, errorMessage: message });
      audit.record(db, {
        actor: "ingest-service",
        entityType: "ingest_run",
        entityId: runId,
        action: "failed",
        payload: { error: message },
        createdAt: completedAt,
      });
    });
    throw error;
  }
}

export function readIngestRun(db: SqliteDatabase, id: number) {
  return findIngestRunById(db, id);
}
