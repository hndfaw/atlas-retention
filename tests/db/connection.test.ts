import { describe, expect, it } from "vitest";
import { openDatabase, withTransaction } from "../../src/db/connection.js";

describe("SQLite transactions", () => {
  it("commits synchronous changes", () => {
    const db = openDatabase(":memory:");
    db.exec("CREATE TABLE values_table (value INTEGER NOT NULL)");
    withTransaction(db, () => db.prepare("INSERT INTO values_table VALUES (?)").run(1));
    expect(db.prepare("SELECT value FROM values_table").get()).toEqual({ value: 1 });
    db.close();
  });

  it("rolls back when the callback throws", () => {
    const db = openDatabase(":memory:");
    db.exec("CREATE TABLE values_table (value INTEGER NOT NULL)");
    expect(() => withTransaction(db, () => {
      db.prepare("INSERT INTO values_table VALUES (?)").run(1);
      throw new Error("stop");
    })).toThrow("stop");
    expect(db.prepare("SELECT COUNT(*) AS total FROM values_table").get()).toEqual({ total: 0 });
    db.close();
  });

  it("rejects an asynchronous callback", () => {
    const db = openDatabase(":memory:");
    db.exec("CREATE TABLE values_table (value INTEGER NOT NULL)");
    expect(() => withTransaction(db, async () => {
      db.prepare("INSERT INTO values_table VALUES (?)").run(1);
    })).toThrow("must be synchronous");
    expect(db.prepare("SELECT COUNT(*) AS total FROM values_table").get()).toEqual({ total: 0 });
    db.close();
  });

  it("enables foreign keys", () => {
    const db = openDatabase(":memory:");
    expect(db.pragma("foreign_keys", { simple: true })).toBe(1);
    db.close();
  });

  it("opens an in-memory database without creating a directory", () => {
    const db = openDatabase(":memory:");
    expect(db.prepare("SELECT 1 AS ok").get()).toEqual({ ok: 1 });
    db.close();
  });
});
