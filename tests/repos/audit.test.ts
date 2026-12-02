import { describe, expect, it } from "vitest";
import { listAuditEvents, audit } from "../../src/repos/audit.js";
import { createTestDatabase, TEST_NOW } from "../helpers/database.js";

describe("audit history", () => {
  it("sees an audit event after a delayed writer completes", async () => {
    const db = createTestDatabase();
    const before = listAuditEvents(db);
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        audit.record(db, {
          actor: "scheduler",
          entityType: "dataset",
          entityId: 42,
          action: "reindexed",
          payload: { source: "scheduled" },
          createdAt: TEST_NOW,
        });
        resolve();
      }, 120);
    });
    expect(before).toHaveLength(0);
    expect(listAuditEvents(db)).toHaveLength(1);
    db.close();
  });
});
