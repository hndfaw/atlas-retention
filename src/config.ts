import { resolve } from "node:path";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  ATLAS_DB_PATH: z.string().trim().min(1).default("./work/atlas.sqlite"),
  ATLAS_FIXED_NOW: z.string().datetime({ offset: true }).optional(),
  ATLAS_DEBUG_ROUTES: z.enum(["0", "1"]).default("0"),
});

export interface AppConfig {
  port: number;
  databasePath: string;
  fixedNow?: string;
  debugRoutesEnabled: boolean;
}

export function parseConfig(env: NodeJS.ProcessEnv): AppConfig {
  const parsed = envSchema.parse(env);
  const base = process.cwd();
  return {
    port: parsed.PORT,
    databasePath: parsed.ATLAS_DB_PATH === ":memory:" ? ":memory:" : resolve(base, parsed.ATLAS_DB_PATH),
    ...(parsed.ATLAS_FIXED_NOW ? { fixedNow: parsed.ATLAS_FIXED_NOW } : {}),
    debugRoutesEnabled: parsed.ATLAS_DEBUG_ROUTES === "1",
  };
}
