import Fastify, { type FastifyInstance } from "fastify";
import fastifySwagger from "@fastify/swagger";
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "@fastify/type-provider-zod";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClock, type Clock } from "./clock.js";
import { parseConfig } from "./config.js";
import { openDatabase, type SqliteDatabase } from "./db/connection.js";
import { applyMigrations } from "./db/migrate.js";
import { registerApi } from "./api/register.js";
import { registerErrorHandler } from "./api/errors.js";

export interface BuildAppOptions {
  db?: SqliteDatabase;
  clock?: Clock;
}

export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const config = parseConfig(process.env);
  const db = options.db ?? openDatabase(config.databasePath);
  const clock = options.clock ?? createClock(config.fixedNow);
  const app = Fastify({ logger: false });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.register(fastifySwagger, {
    openapi: {
      info: {
        title: "Atlas Retention API",
        description: "Fictional dataset metadata service API.",
        version: "1.0.0",
      },
      servers: [],
    },
    transform: jsonSchemaTransform,
  });
  registerErrorHandler(app);
  app.after(() => {
    registerApi(app.withTypeProvider<ZodTypeProvider>(), db, clock);
  });
  return app;
}

export async function startServer(): Promise<FastifyInstance> {
  const config = parseConfig(process.env);
  const db = openDatabase(config.databasePath);
  applyMigrations(db, resolve("src/db/migrations"), createClock(config.fixedNow));
  const app = buildApp({ db, clock: createClock(config.fixedNow) });
  await app.listen({ port: config.port, host: "0.0.0.0" });
  return app;
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? "")).href) {
  void startServer().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : "Server startup failed."}\n`);
    process.exitCode = 1;
  });
}
