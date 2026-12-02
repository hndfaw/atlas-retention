import type { SqliteDatabase } from "../db/connection.js";
import type { TagRow } from "../types.js";

export function findTagByName(db: SqliteDatabase, name: string): TagRow | undefined {
  return db.prepare("SELECT id, name, created_at FROM tags WHERE name = ? COLLATE NOCASE").get(name) as TagRow | undefined;
}

export function ensureTag(db: SqliteDatabase, name: string, createdAt: string): TagRow {
  const existing = findTagByName(db, name);
  if (existing) return existing;
  const result = db.prepare("INSERT INTO tags (name, created_at) VALUES (?, ?)").run(name, createdAt);
  const tag = db.prepare("SELECT id, name, created_at FROM tags WHERE id = ?").get(Number(result.lastInsertRowid)) as TagRow | undefined;
  if (!tag) throw new Error("Inserted tag could not be read back.");
  return tag;
}

export function listTags(db: SqliteDatabase, afterId: number, limit: number): TagRow[] {
  return db.prepare("SELECT id, name, created_at FROM tags WHERE id > ? ORDER BY id LIMIT ?").all(afterId, limit) as TagRow[];
}

export function findTagsByNames(db: SqliteDatabase, names: readonly string[]): TagRow[] {
  if (names.length === 0) return [];
  const placeholders = names.map(() => "?").join(", ");
  return db.prepare(`SELECT id, name, created_at FROM tags WHERE name COLLATE NOCASE IN (${placeholders}) ORDER BY id`).all(...names) as TagRow[];
}

export function addDatasetTag(db: SqliteDatabase, datasetId: number, tagId: number): void {
  db.prepare("INSERT OR IGNORE INTO dataset_tags (dataset_id, tag_id) VALUES (?, ?)").run(datasetId, tagId);
}

export function listTagsForDataset(db: SqliteDatabase, datasetId: number): TagRow[] {
  return db.prepare(`SELECT t.id, t.name, t.created_at FROM tags t
    JOIN dataset_tags dt ON dt.tag_id = t.id WHERE dt.dataset_id = ? ORDER BY t.id`).all(datasetId) as TagRow[];
}
