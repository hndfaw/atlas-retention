import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "@fastify/type-provider-zod";
import { z } from "zod";
import type { Clock } from "../clock.js";
import { toTimestamp } from "../clock.js";
import type { SqliteDatabase } from "../db/connection.js";
import { withTransaction } from "../db/connection.js";
import { getPrincipal } from "../auth/auth.js";
import { requireRole } from "../auth/permissions.js";
import { audit } from "../repos/audit.js";
import { countIngestRuns, createIngestRun, findIngestRunById, listIngestRuns, startIngestRun } from "../repos/ingestRuns.js";

const listQuery = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(20) });
const createBody = z.object({ source_name: z.string().trim().min(1).max(120) });
const runSchema = z.object({
  id: z.number().int(), source_name: z.string(), status: z.enum(["queued", "running", "completed", "failed"]),
  started_at: z.string().nullable(), completed_at: z.string().nullable(), records_seen: z.number().int(),
  records_written: z.number().int(), error_message: z.string().nullable(),
});

export function registerIngestRunRoutes(app: FastifyInstance, db: SqliteDatabase, clock: Clock): void {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  typed.get("/api/v1/ingest-runs", {
    schema: {
      tags: ["ingest-runs"],
      querystring: listQuery,
      response: { 200: z.object({ items: z.array(runSchema), page: z.number().int(), limit: z.number().int(), total: z.number().int() }) },
    },
  }, async (request) => {
    getPrincipal(request, db);
    return {
      items: listIngestRuns(db, request.query.page, request.query.limit),
      page: request.query.page,
      limit: request.query.limit,
      total: countIngestRuns(db),
    };
  });

  typed.post("/api/v1/ingest-runs", {
    schema: { tags: ["ingest-runs"], body: createBody, response: { 201: runSchema } },
  }, async (request, reply) => {
    const principal = getPrincipal(request, db);
    requireRole(principal, ["editor", "admin"]);
    const timestamp = toTimestamp(clock.now());
    let runId = 0;
    withTransaction(db, () => {
      const run = createIngestRun(db, request.body.source_name);
      runId = run.id;
      startIngestRun(db, run.id, timestamp);
      audit.record(db, {
        actor: principal.username,
        entityType: "ingest_run",
        entityId: run.id,
        action: "started",
        payload: { source_name: request.body.source_name },
        createdAt: timestamp,
      });
    });
    const run = findIngestRunById(db, runId);
    if (!run) throw new Error("Started ingest run could not be read back.");
    return reply.code(201).send(run);
  });
}
