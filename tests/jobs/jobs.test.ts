import { describe, expect, it } from "vitest";
import { FixedClock } from "../../src/clock.js";
import { findJob, listJobs } from "../../src/jobs/registry.js";
import { runDueJobs, runJob } from "../../src/jobs/runner.js";
import { seedDataset } from "../helpers/seed.js";
import { createTestDatabase, TEST_NOW } from "../helpers/database.js";

describe("job registry and runner", () => {
  it("registers reindex as the only starter job", () => {
    expect(listJobs().map((job) => job.name)).toEqual(["reindex"]);
    expect(findJob("reindex")?.description).toContain("search index");
  });

  it("rejects an unknown job name", async () => {
    const db = createTestDatabase();
    await expect(runJob(db, new FixedClock(TEST_NOW), "missing")).rejects.toThrow("Unknown job");
    db.close();
  });

  it("returns the number of active datasets scanned", async () => {
    const db = createTestDatabase();
    seedDataset(db, { name: "Orders" });
    seedDataset(db, { name: "Accounts" });
    const result = await runJob(db, new FixedClock(TEST_NOW), "reindex");
    expect(result.details["datasetsScanned"]).toBe(2);
    db.close();
  });

  it("marks a reindex result as dry-run when requested", async () => {
    const db = createTestDatabase();
    const result = await runJob(db, new FixedClock(TEST_NOW), "reindex", { dryRun: true });
    expect(result.dryRun).toBe(true);
    db.close();
  });

  it("runs all registered jobs in a due pass", async () => {
    const db = createTestDatabase();
    const results = await runDueJobs(db, new FixedClock(TEST_NOW));
    expect(results.map((result) => result.job)).toEqual(["reindex"]);
    db.close();
  });
});
