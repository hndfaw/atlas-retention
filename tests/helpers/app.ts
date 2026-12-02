import { FixedClock } from "../../src/clock.js";
import { createTestDatabase, TEST_NOW } from "./database.js";
import { buildApp } from "../../src/server.js";

export async function createTestApp() {
  const db = createTestDatabase();
  const app = buildApp({ db, clock: new FixedClock(TEST_NOW) });
  await app.ready();
  return { app, db };
}
