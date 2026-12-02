import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClock } from "./clock.js";
import { runCliCommand } from "./cli/commands.js";
import { parseConfig } from "./config.js";
import { openDatabase } from "./db/connection.js";
import { applyMigrations } from "./db/migrate.js";

export async function runCli(args = process.argv.slice(2)): Promise<void> {
  const config = parseConfig(process.env);
  const db = openDatabase(config.databasePath);
  try {
    applyMigrations(db, resolve("src/db/migrations"), createClock(config.fixedNow));
    process.stdout.write(await runCliCommand(args, db, createClock(config.fixedNow)));
  } finally {
    db.close();
  }
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? "")).href) {
  void runCli().catch((error: unknown) => {
    process.stderr.write((error instanceof Error ? error.message : "CLI command failed.") + "\n");
    process.exitCode = 1;
  });
}
