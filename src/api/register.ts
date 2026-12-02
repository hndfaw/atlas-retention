import type { FastifyInstance } from "fastify";
import type { Clock } from "../clock.js";
import type { SqliteDatabase } from "../db/connection.js";
import { registerDatasetRoutes } from "./datasets.js";
import { registerHealthRoute } from "./health.js";
import { registerIngestRunRoutes } from "./ingestRuns.js";
import { registerLegacyExportRoute } from "./legacyExports.js";
import { registerOwnerRoutes } from "./owners.js";
import { registerTagRoutes } from "./tags.js";

export function registerApi(app: FastifyInstance, db: SqliteDatabase, clock: Clock): void {
  registerHealthRoute(app);
  registerDatasetRoutes(app, db, clock);
  registerTagRoutes(app, db);
  registerOwnerRoutes(app, db);
  registerIngestRunRoutes(app, db, clock);
  registerLegacyExportRoute(app, db);
}
