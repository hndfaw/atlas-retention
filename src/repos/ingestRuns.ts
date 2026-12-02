import type { SqliteDatabase } from "../db/connection.js";
import type { IngestRunRow } from "../types.js";

export function findIngestRunById(db: SqliteDatabase, id: number): IngestRunRow | undefined {
  return db.prepare("SELECT * FROM ingest_runs WHERE id = ?").get(id) as IngestRunRow | undefined;
}

export function createIngestRun(db: SqliteDatabase, sourceName: string): IngestRunRow {
  const result = db.prepare("INSERT INTO ingest_runs (source_name, status) VALUES (?, 'queued')").run(sourceName);
  const run = findIngestRunById(db, Number(result.lastInsertRowid));
  if (!run) throw new Error("Inserted ingest run could not be read back.");
  return run;
}

export function startIngestRun(db: SqliteDatabase, id: number, startedAt: string): boolean {
  return db.prepare("UPDATE ingest_runs SET status = 'running', started_at = ? WHERE id = ? AND status = 'queued'")
    .run(startedAt, id).changes > 0;
}

export function finishIngestRun(
  db: SqliteDatabase,
  input: { id: number; completedAt: string; recordsSeen: number; recordsWritten: number; errorMessage?: string },
): boolean {
  const status = input.errorMessage ? "failed" : "completed";
  return db.prepare(`UPDATE ingest_runs SET status = ?, completed_at = ?, records_seen = ?, records_written = ?, error_message = ?
    WHERE id = ? AND status = 'running'`).run(
    status,
    input.completedAt,
    input.recordsSeen,
    input.recordsWritten,
    input.errorMessage ?? null,
    input.id,
  ).changes > 0;
}

export function listIngestRuns(db: SqliteDatabase, page: number, limit: number): IngestRunRow[] {
  const offset = (page - 1) * limit;
  return db.prepare("SELECT * FROM ingest_runs ORDER BY id DESC LIMIT ? OFFSET ?").all(limit, offset) as IngestRunRow[];
}

export function countIngestRuns(db: SqliteDatabase): number {
  const row = db.prepare("SELECT COUNT(*) AS total FROM ingest_runs").get() as { total: number };
  return row.total;
}
