import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FixedClock } from "../../src/clock.js";
import { openDatabase } from "../../src/db/connection.js";
import { applyMigrations } from "../../src/db/migrate.js";

const directory = join(process.cwd(), "src/db/migrations");
const temporary: string[] = [];

function createDb() {
  const root = mkdtempSync(join(tmpdir(), "atlas-migrations-"));
  temporary.push(root);
  return openDatabase(join(root, "test.sqlite"));
}

afterEach(() => {
  for (const path of temporary.splice(0)) rmSync(path, { recursive: true, force: true });
});

describe("applyMigrations", () => {
  it("creates the task-start schema on an empty database", () => {
    const db = createDb();
    const result = applyMigrations(db, directory, new FixedClock("2026-01-01T00:00:00.000Z"));
    const tables = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as Array<{ name: string }>).map((row) => row.name);
    expect(result.applied).toEqual(expect.arrayContaining([
      "0001_users.sql",
      "0002_datasets.sql",
      "0003_dataset_versions.sql",
      "0004_tags.sql",
      "0005_dataset_tags.sql",
      "0006_owners.sql",
      "0007_audit_events.sql",
      "0008_ingest_runs.sql",
      "0009_indexes.sql",
    ]));
    expect(tables).toEqual(expect.arrayContaining(["datasets", "dataset_versions", "tags", "dataset_tags", "owners", "group_members", "audit_events", "ingest_runs", "schema_migrations", "users", "dataset_owners"]));
    db.close();
  });

  it("records migration timestamps in the public format", () => {
    const db = createDb();
    applyMigrations(db, directory, new FixedClock("2026-01-01T00:00:00.000Z"));
    const row = db.prepare("SELECT applied_at FROM schema_migrations LIMIT 1").get() as { applied_at: string };
    expect(row.applied_at).toBe("2026-01-01T00:00:00.000Z");
    db.close();
  });

  it("does not rerun applied migrations", () => {
    const db = createDb();
    const first = applyMigrations(db, directory);
    const second = applyMigrations(db, directory);
    expect(second.applied).toEqual([]);
    expect(second.skipped).toHaveLength(first.applied.length);
    db.close();
  });

  it("does not duplicate migration history when run twice", () => {
    const db = createDb();
    const first = applyMigrations(db, directory);
    applyMigrations(db, directory);
    const count = db.prepare("SELECT COUNT(*) AS total FROM schema_migrations").get() as { total: number };
    expect(count.total).toBe(first.applied.length);
    db.close();
  });
});
