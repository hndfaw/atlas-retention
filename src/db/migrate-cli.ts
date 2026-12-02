import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClock } from "../clock.js";
import { parseConfig } from "../config.js";
import { openDatabase } from "./connection.js";
import { applyMigrations } from "./migrate.js";

export function runMigrations(): string {
  const config = parseConfig(process.env);
  const db = openDatabase(config.databasePath);
  try {
    const result = applyMigrations(db, resolve("src/db/migrations"), createClock(config.fixedNow));
    const applied = result.applied.length === 0 ? "No pending migrations." : `Applied: ${result.applied.join(", ")}`;
    return `${applied}\n`;
  } finally {
    db.close();
  }
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? "")).href) {
  process.stdout.write(runMigrations());
}
