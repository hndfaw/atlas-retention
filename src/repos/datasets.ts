import type { SqliteDatabase } from "../db/connection.js";
import type { DatasetRow } from "../types.js";

export function findDatasetById(db: SqliteDatabase, id: number): DatasetRow | undefined {
  return db.prepare("SELECT * FROM datasets WHERE id = ?").get(id) as DatasetRow | undefined;
}

export function findDatasetBySourceKey(db: SqliteDatabase, sourceKey: string): DatasetRow | undefined {
  return db.prepare("SELECT * FROM datasets WHERE source_key = ?").get(sourceKey) as DatasetRow | undefined;
}

export function insertDataset(
  db: SqliteDatabase,
  input: { name: string; sourceKey: string; description?: string; createdAt: string },
): DatasetRow {
  const result = db.prepare(`INSERT INTO datasets (name, source_key, description, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)`)
    .run(input.name, input.sourceKey, input.description ?? "", input.createdAt, input.createdAt);
  const dataset = findDatasetById(db, Number(result.lastInsertRowid));
  if (!dataset) throw new Error("Inserted dataset could not be read back.");
  return dataset;
}

export function listDatasets(
  db: SqliteDatabase,
  options: { afterId?: number; limit: number; includeDeleted?: boolean },
): DatasetRow[] {
  const afterId = options.afterId ?? 0;
  const includeDeleted = options.includeDeleted ? "" : "AND deleted_at IS NULL";
  return db.prepare(`SELECT * FROM datasets WHERE id > ? ${includeDeleted} ORDER BY id LIMIT ?`).all(
    afterId,
    options.limit,
  ) as DatasetRow[];
}

export function updateDatasetDescription(db: SqliteDatabase, id: number, description: string, updatedAt: string): boolean {
  return db.prepare("UPDATE datasets SET description = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL")
    .run(description, updatedAt, id).changes > 0;
}

export function updateDatasetMetadata(
  db: SqliteDatabase,
  id: number,
  input: { name: string; description: string; updatedAt: string },
): boolean {
  return db.prepare("UPDATE datasets SET name = ?, description = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL")
    .run(input.name, input.description, input.updatedAt, id).changes > 0;
}

export function setCurrentVersion(db: SqliteDatabase, datasetId: number, versionId: number, updatedAt: string): boolean {
  return db.prepare("UPDATE datasets SET current_version_id = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL")
    .run(versionId, updatedAt, datasetId).changes > 0;
}

export function softDeleteDataset(db: SqliteDatabase, id: number, deletedAt: string): boolean {
  return db.prepare("UPDATE datasets SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL")
    .run(deletedAt, deletedAt, id).changes > 0;
}

export function countDatasets(db: SqliteDatabase): number {
  const row = db.prepare("SELECT COUNT(*) AS total FROM datasets WHERE deleted_at IS NULL").get() as { total: number };
  return row.total;
}
