import { describe, expect, it } from "vitest";
import { FixedClock } from "../src/clock.js";
import { runCliCommand } from "../src/cli/commands.js";
import { encodeCursor } from "../src/api/pagination.js";
import { seedDataset } from "./helpers/seed.js";
import { createTestDatabase, TEST_NOW } from "./helpers/database.js";

describe("CLI commands", () => {
  it("lists the registered jobs", async () => {
    const db = createTestDatabase();
    const output = await runCliCommand(["jobs", "list"], db, new FixedClock(TEST_NOW));
    expect(JSON.parse(output)).toContainEqual({ name: "reindex", description: "Rebuild the local dataset search index." });
    db.close();
  });

  it("runs the reindex alias", async () => {
    const db = createTestDatabase();
    const output = await runCliCommand(["reindex"], db, new FixedClock(TEST_NOW));
    expect(JSON.parse(output)).toMatchObject({ job: "reindex", dryRun: false });
    db.close();
  });

  it("runs a named job with dry-run enabled", async () => {
    const db = createTestDatabase();
    const output = await runCliCommand(["jobs", "run", "reindex", "--dry-run"], db, new FixedClock(TEST_NOW));
    expect(JSON.parse(output)).toMatchObject({ job: "reindex", dryRun: true });
    db.close();
  });

  it("rejects repeated dry-run flags", async () => {
    const db = createTestDatabase();
    await expect(runCliCommand(["jobs", "run", "reindex", "--dry-run", "--dry-run"], db, new FixedClock(TEST_NOW)))
      .rejects.toThrow("Usage");
    db.close();
  });

  it("lists datasets with a cursor page", async () => {
    const db = createTestDatabase();
    seedDataset(db, { name: "One" });
    seedDataset(db, { name: "Two" });
    const output = await runCliCommand(["datasets", "list", "--limit", "1"], db, new FixedClock(TEST_NOW));
    expect(JSON.parse(output)).toMatchObject({ items: [{ name: "One" }], next_cursor: encodeCursor(1) });
    db.close();
  });

  it("rejects invalid dataset list options", async () => {
    const db = createTestDatabase();
    await expect(runCliCommand(["datasets", "list", "--page", "3"], db, new FixedClock(TEST_NOW)))
      .rejects.toThrow("Usage");
    db.close();
  });

  it("runs the due job registry", async () => {
    const db = createTestDatabase();
    const output = await runCliCommand(["jobs", "run-due"], db, new FixedClock(TEST_NOW));
    expect((JSON.parse(output) as Array<{ job: string }>).some((result) => result.job === "reindex")).toBe(true);
    db.close();
  });

  it("rejects unknown command shapes", async () => {
    const db = createTestDatabase();
    await expect(runCliCommand(["jobs", "run"], db, new FixedClock(TEST_NOW))).rejects.toThrow("Usage");
    await expect(runCliCommand(["unknown"], db, new FixedClock(TEST_NOW))).rejects.toThrow("Commands:");
    db.close();
  });
});
