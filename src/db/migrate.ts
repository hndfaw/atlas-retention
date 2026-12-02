import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Clock } from "../clock.js";
import { SystemClock, toTimestamp } from "../clock.js";
import { withTransaction, type SqliteDatabase } from "./connection.js";

export interface MigrationResult {
  applied: string[];
  skipped: string[];
}

export function applyMigrations(
  db: SqliteDatabase,
  directory: string,
  clock: Clock = new SystemClock(),
): MigrationResult {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL
  )`);

  const files = readdirSync(directory)
    .filter((name) => /^\d{4}_[a-z0-9_]+\.sql$/.test(name))
    .sort();
  const applied = new Set(
    (db.prepare("SELECT name FROM schema_migrations ORDER BY name").all() as Array<{ name: string }>).map(
      (row) => row.name,
    ),
  );
  const result: MigrationResult = { applied: [], skipped: [] };

  for (const name of files) {
    if (applied.has(name)) {
      result.skipped.push(name);
      continue;
    }
    const sql = readFileSync(join(directory, name), "utf8");
    withTransaction(db, () => {
      db.exec(sql);
      db.prepare("INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)").run(
        name,
        toTimestamp(clock.now()),
      );
    });
    result.applied.push(name);
  }
  return result;
}
