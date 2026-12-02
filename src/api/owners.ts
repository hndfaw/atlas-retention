import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "@fastify/type-provider-zod";
import { z } from "zod";
import type { SqliteDatabase } from "../db/connection.js";
import { getPrincipal } from "../auth/auth.js";
import { listOwners } from "../repos/owners.js";
import { decodeCursor, makeCursorPage } from "./pagination.js";

const querySchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(20), cursor: z.string().optional() });
const ownerSchema = z.object({ id: z.number().int(), owner_type: z.enum(["user", "group"]), owner_key: z.string(), created_at: z.string() });

export function registerOwnerRoutes(app: FastifyInstance, db: SqliteDatabase): void {
  app.withTypeProvider<ZodTypeProvider>().get("/api/v1/owners", {
    schema: {
      tags: ["owners"],
      querystring: querySchema,
      response: { 200: z.object({ items: z.array(ownerSchema), next_cursor: z.string().nullable() }) },
    },
  }, async (request) => {
    getPrincipal(request, db);
    const afterId = decodeCursor(request.query.cursor);
    return makeCursorPage(listOwners(db, afterId, request.query.limit + 1), request.query.limit);
  });
}
