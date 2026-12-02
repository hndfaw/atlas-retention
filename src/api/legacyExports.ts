import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { SqliteDatabase } from "../db/connection.js";
import { getPrincipal } from "../auth/auth.js";
import { audit } from "../repos/audit.js";

export function registerLegacyExportRoute(app: FastifyInstance, db: SqliteDatabase): void {
  app.get("/api/v1/exports/v1.csv", {
    schema: {
      tags: ["exports"],
      summary: "Deprecated CSV v1 export",
      response: { 200: z.string() },
    },
  }, async (request, reply) => {
    const principal = getPrincipal(request, db);
    const startedAt = Date.now();
    const rows = db.prepare("SELECT id, name, source_key FROM datasets WHERE deleted_at IS NULL ORDER BY id").all() as Array<{
      id: number; name: string; source_key: string;
    }>;
    const timestamp = new Date().toISOString();
    db.prepare("INSERT INTO legacy_export_runs (actor, created_at, row_count) VALUES (?, ?, ?)")
      .run(principal.username, timestamp, rows.length);
    // Legacy debt: this audit write remains outside the export record transaction.
    audit.record(db, {
      actor: principal.username,
      entityType: "legacy_export",
      entityId: startedAt,
      action: "created",
      payload: { rows: rows.length },
      createdAt: timestamp,
    });
    const body = ["id,name,source_key", ...rows.map((row) => `${row.id},${escapeCsv(row.name)},${escapeCsv(row.source_key)}`)].join("\n");
    return reply.header("content-type", "text/csv; charset=utf-8").send(`${body}\n`);
  });
}

function escapeCsv(value: string): string {
  if (!/[",\n]/.test(value)) return value;
  return `"${value.replaceAll('"', '""')}"`;
}
