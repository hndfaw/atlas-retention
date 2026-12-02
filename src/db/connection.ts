import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export type SqliteDatabase = Database.Database;

export function openDatabase(path: string): SqliteDatabase {
  if (path !== ":memory:") {
    mkdirSync(dirname(path), { recursive: true });
  }
  const db = new Database(path);
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.pragma("journal_mode = WAL");
  return db;
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return typeof value === "object" && value !== null && "then" in value && typeof value.then === "function";
}

export function withTransaction<T>(db: SqliteDatabase, operation: () => T): T {
  const transaction = db.transaction(() => {
    const result = operation();
    if (isPromiseLike(result)) {
      throw new Error("Transaction callbacks must be synchronous.");
    }
    return result;
  });
  return transaction.immediate();
}
