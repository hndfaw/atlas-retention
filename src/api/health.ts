import type { FastifyInstance } from "fastify";
import { z } from "zod";

export function registerHealthRoute(app: FastifyInstance): void {
  app.get("/health", {
    schema: {
      tags: ["health"],
      response: { 200: z.object({ status: z.literal("ok") }) },
    },
  }, async () => ({ status: "ok" as const }));
}
