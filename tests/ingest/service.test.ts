import { describe, expect, it } from "vitest";
import { FixedClock } from "../../src/clock.js";
import { countDatasetVersions } from "../../src/repos/datasetVersions.js";
import { findDatasetBySourceKey } from "../../src/repos/datasets.js";
import { findIngestRunById } from "../../src/repos/ingestRuns.js";
import { listTagsForDataset } from "../../src/repos/tags.js";
import { FakeWarehouseSource } from "../../src/ingest/fakeWarehouseSource.js";
import { runIngest } from "../../src/ingest/service.js";
import type { SourceRecord } from "../../src/ingest/types.js";
import { createTestDatabase, TEST_NOW } from "../helpers/database.js";

const record = (sourceKey = "orders", name = "Orders"): SourceRecord => ({
  sourceKey, name, description: "daily", versionKey: "v1", tags: ["finance"], metadata: { columns: 3 },
});

describe("ingest service", () => {
  it("creates datasets, versions, tags, and an ingest run", async () => {
    const db = createTestDatabase();
    const result = await runIngest(db, new FakeWarehouseSource([record()]), new FixedClock(TEST_NOW));
    const dataset = findDatasetBySourceKey(db, "orders");
    expect(result.recordsWritten).toBe(1);
    expect(dataset?.current_version_id).toBe(1);
    expect(countDatasetVersions(db, dataset!.id)).toBe(1);
    expect(listTagsForDataset(db, dataset!.id).map((tag) => tag.name)).toEqual(["finance"]);
    expect(findIngestRunById(db, result.runId)?.status).toBe("completed");
    db.close();
  });

  it("counts source rows and skips duplicate source keys", async () => {
    const db = createTestDatabase();
    const result = await runIngest(db, new FakeWarehouseSource([record("orders", "Old"), record("orders", "New")]), new FixedClock(TEST_NOW));
    expect(result.recordsSeen).toBe(2);
    expect(result.recordsWritten).toBe(1);
    expect(result.duplicatesSkipped).toBe(1);
    expect(findDatasetBySourceKey(db, "orders")?.name).toBe("New");
    db.close();
  });

  it("reuses a version key on a repeated source run", async () => {
    const db = createTestDatabase();
    const source = new FakeWarehouseSource([record()]);
    await runIngest(db, source, new FixedClock(TEST_NOW));
    await runIngest(db, source, new FixedClock(TEST_NOW));
    expect(db.prepare("SELECT COUNT(*) AS n FROM dataset_versions").get()).toEqual({ n: 1 });
    db.close();
  });

  it("updates the current dataset metadata for an existing source key", async () => {
    const db = createTestDatabase();
    await runIngest(db, new FakeWarehouseSource([record("orders", "Before")]), new FixedClock(TEST_NOW));
    await runIngest(db, new FakeWarehouseSource([record("orders", "After")]), new FixedClock("2026-01-02T00:00:00.000Z"));
    expect(findDatasetBySourceKey(db, "orders")?.name).toBe("After");
    db.close();
  });

  it("does not revive a soft-deleted dataset", async () => {
    const db = createTestDatabase();
    await runIngest(db, new FakeWarehouseSource([record()]), new FixedClock(TEST_NOW));
    db.prepare("UPDATE datasets SET deleted_at = ? WHERE source_key = ?").run(TEST_NOW, "orders");
    const result = await runIngest(db, new FakeWarehouseSource([record("orders", "Changed")]), new FixedClock("2026-01-02T00:00:00.000Z"));
    expect(result.recordsWritten).toBe(0);
    expect(findDatasetBySourceKey(db, "orders")?.deleted_at).toBe(TEST_NOW);
    db.close();
  });

  it("records a source failure on the ingest run", async () => {
    const db = createTestDatabase();
    const source = { name: "broken", read: async () => { throw new Error("source unavailable"); } };
    await expect(runIngest(db, source, new FixedClock(TEST_NOW))).rejects.toThrow("source unavailable");
    expect(db.prepare("SELECT status, error_message FROM ingest_runs").get()).toEqual({ status: "failed", error_message: "source unavailable" });
    db.close();
  });

  it("records an audit row for a completed ingest run", async () => {
    const db = createTestDatabase();
    const result = await runIngest(db, new FakeWarehouseSource([record()]), new FixedClock(TEST_NOW));
    const row = db.prepare("SELECT actor, action FROM audit_events WHERE entity_type = 'ingest_run' AND entity_id = ? AND action = 'completed'").get(String(result.runId));
    expect(row).toEqual({ actor: "ingest-service", action: "completed" });
    db.close();
  });

  it("rolls back an ingest batch when its dataset audit write fails", async () => {
    const db = createTestDatabase();
    db.exec("CREATE TRIGGER fail_dataset_audit BEFORE INSERT ON audit_events WHEN NEW.entity_type = 'dataset' BEGIN SELECT RAISE(ABORT, 'forced'); END;");
    await expect(runIngest(db, new FakeWarehouseSource([record()]), new FixedClock(TEST_NOW))).rejects.toThrow();
    expect(db.prepare("SELECT COUNT(*) AS n FROM datasets").get()).toEqual({ n: 0 });
    expect(db.prepare("SELECT status FROM ingest_runs").get()).toEqual({ status: "failed" });
    db.close();
  });
});
