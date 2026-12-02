import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { buildApp } from "../src/server.js";
import { openDatabase } from "../src/db/connection.js";
import { applyMigrations } from "../src/db/migrate.js";

export async function makeOpenApiArtifacts(): Promise<{ document: string; types: string }> {
  const db = openDatabase(":memory:");
  applyMigrations(db, resolve("src/db/migrations"));
  const app = buildApp({ db });
  try {
    await app.ready();
    const document = JSON.stringify(app.swagger(), null, 2) + "\n";
    const directory = mkdtempSync(join(tmpdir(), "atlas-openapi-"));
    try {
      const input = join(directory, "openapi.json");
      const output = join(directory, "schema.d.ts");
      writeFileSync(input, document);
      execFileSync(resolve("node_modules/.bin/openapi-typescript"), [input, "--output", output], {
        cwd: process.cwd(),
        stdio: "pipe",
      });
      return { document, types: readFileSync(output, "utf8") };
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  } finally {
    await app.close();
    db.close();
  }
}

export async function writeOrCheckOpenApi(check = process.argv.includes("--check")): Promise<void> {
  const artifacts = await makeOpenApiArtifacts();
  const documentPath = resolve("openapi.json");
  const typesPath = resolve("src/client/schema.d.ts");
  if (check) {
    const mismatches = [
      readFileSync(documentPath, "utf8") === artifacts.document ? undefined : "openapi.json",
      readFileSync(typesPath, "utf8") === artifacts.types ? undefined : "src/client/schema.d.ts",
    ].filter((item): item is string => item !== undefined);
    if (mismatches.length > 0) throw new Error("Generated contract is stale: " + mismatches.join(", "));
    process.stdout.write("OpenAPI artifacts are current.\n");
    return;
  }
  writeFileSync(documentPath, artifacts.document);
  writeFileSync(typesPath, artifacts.types);
  process.stdout.write("Wrote openapi.json and src/client/schema.d.ts.\n");
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? "")).href) {
  void writeOrCheckOpenApi().catch((error: unknown) => {
    process.stderr.write((error instanceof Error ? error.message : "OpenAPI generation failed.") + "\n");
    process.exitCode = 1;
  });
}
