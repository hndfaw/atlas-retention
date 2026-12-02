import { openDatabase, type SqliteDatabase } from "../../src/db/connection.js";
import { applyMigrations } from "../../src/db/migrate.js";
import { FixedClock } from "../../src/clock.js";

export const TEST_NOW = "2026-01-01T00:00:00.000Z";

export function createTestDatabase(): SqliteDatabase {
  const db = openDatabase(":memory:");
  applyMigrations(db, `${process.cwd()}/src/db/migrations`, new FixedClock(TEST_NOW));
  return db;
}
