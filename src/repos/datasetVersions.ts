import type { SqliteDatabase } from "../db/connection.js";
import type { DatasetVersionRow } from "../types.js";

export function findVersionById(db: SqliteDatabase, id: number): DatasetVersionRow | undefined {
  return db.prepare("SELECT * FROM dataset_versions WHERE id = ?").get(id) as DatasetVersionRow | undefined;
}

export function findVersionByKey(db: SqliteDatabase, datasetId: number, versionKey: string): DatasetVersionRow | undefined {
  return db.prepare("SELECT * FROM dataset_versions WHERE dataset_id = ? AND version_key = ?").get(datasetId, versionKey) as
    | DatasetVersionRow
    | undefined;
}

export function insertDatasetVersion(
  db: SqliteDatabase,
  input: { datasetId: number; versionKey: string; metadata: unknown; createdAt: string },
): DatasetVersionRow {
  const result = db.prepare(`INSERT INTO dataset_versions (dataset_id, version_key, metadata_json, created_at)
    VALUES (?, ?, ?, ?)`)
    .run(input.datasetId, input.versionKey, JSON.stringify(input.metadata), input.createdAt);
  const row = findVersionById(db, Number(result.lastInsertRowid));
  if (!row) throw new Error("Inserted version could not be read back.");
  return row;
}

export function listDatasetVersions(db: SqliteDatabase, datasetId: number): DatasetVersionRow[] {
  return db.prepare("SELECT * FROM dataset_versions WHERE dataset_id = ? ORDER BY created_at, id").all(datasetId) as DatasetVersionRow[];
}

export function countDatasetVersions(db: SqliteDatabase, datasetId: number): number {
  const row = db.prepare("SELECT COUNT(*) AS total FROM dataset_versions WHERE dataset_id = ?").get(datasetId) as { total: number };
  return row.total;
}
