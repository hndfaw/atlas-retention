import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { SqliteDatabase } from "../../src/db/connection.js";
import { createIngestRun } from "../../src/repos/ingestRuns.js";
import { createTestApp } from "../helpers/app.js";
import { seedDataset, seedGroup, seedUser } from "../helpers/seed.js";

const opened: Array<{ app: FastifyInstance; db: SqliteDatabase }> = [];

async function setup() {
  const context = await createTestApp();
  opened.push(context);
  return context;
}

afterEach(async () => {
  for (const { app, db } of opened.splice(0)) {
    await app.close();
    db.close();
  }
});

describe("metadata collection routes", () => {
  it("returns the public health response without authentication", async () => {
    const { app } = await setup();
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });

  it("lists tags with a cursor", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    db.prepare("INSERT INTO tags (name, created_at) VALUES ('A', '2026-01-01T00:00:00.000Z'), ('B', '2026-01-01T00:00:00.000Z'), ('C', '2026-01-01T00:00:00.000Z')").run();
    const response = await app.inject({ method: "GET", url: "/api/v1/tags?limit=2", headers: { "x-atlas-user": "ava" } });
    expect(response.json().items.map((tag: { name: string }) => tag.name)).toEqual(["A", "B"]);
    expect(response.json().next_cursor).toBeTruthy();
  });

  it("rejects an invalid tag cursor", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    expect((await app.inject({ method: "GET", url: "/api/v1/tags?cursor=wrong", headers: { "x-atlas-user": "ava" } })).statusCode).toBe(400);
  });

  it("requires authentication to list tags", async () => {
    const { app } = await setup();
    expect((await app.inject({ method: "GET", url: "/api/v1/tags" })).statusCode).toBe(401);
  });

  it("lists user and group owners in stable id order", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    seedGroup(db, "analytics");
    const response = await app.inject({ method: "GET", url: "/api/v1/owners", headers: { "x-atlas-user": "ava" } });
    expect(response.json().items.map((owner: { owner_key: string }) => owner.owner_key)).toEqual(["ava", "analytics"]);
  });

  it("paginates owners without gaps", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    seedGroup(db, "analytics");
    seedGroup(db, "billing");
    const first = await app.inject({ method: "GET", url: "/api/v1/owners?limit=2", headers: { "x-atlas-user": "ava" } });
    const cursor = first.json().next_cursor as string;
    const second = await app.inject({ method: "GET", url: `/api/v1/owners?limit=2&cursor=${cursor}`, headers: { "x-atlas-user": "ava" } });
    expect(first.json().items.length + second.json().items.length).toBe(3);
  });

  it("requires authentication to list owners", async () => {
    const { app } = await setup();
    expect((await app.inject({ method: "GET", url: "/api/v1/owners" })).statusCode).toBe(401);
  });

  it("lists ingest runs with descending offset pagination", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    createIngestRun(db, "one");
    createIngestRun(db, "two");
    createIngestRun(db, "three");
    const pageOne = await app.inject({ method: "GET", url: "/api/v1/ingest-runs?page=1&limit=2", headers: { "x-atlas-user": "ava" } });
    const pageTwo = await app.inject({ method: "GET", url: "/api/v1/ingest-runs?page=2&limit=2", headers: { "x-atlas-user": "ava" } });
    expect(pageOne.json().items.map((run: { source_name: string }) => run.source_name)).toEqual(["three", "two"]);
    expect(pageTwo.json().items.map((run: { source_name: string }) => run.source_name)).toEqual(["one"]);
  });

  it("rejects a zero ingest page", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    expect((await app.inject({ method: "GET", url: "/api/v1/ingest-runs?page=0", headers: { "x-atlas-user": "ava" } })).statusCode).toBe(400);
  });

  it("starts an ingest run for an editor and records its actor", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    const response = await app.inject({ method: "POST", url: "/api/v1/ingest-runs", headers: { "x-atlas-user": "ava" }, payload: { source_name: "warehouse" } });
    expect(response.statusCode).toBe(201);
    expect(response.json().status).toBe("running");
    expect(db.prepare("SELECT actor FROM audit_events").get()).toEqual({ actor: "ava" });
  });

  it("denies a viewer from starting an ingest run", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava", role: "viewer" });
    expect((await app.inject({ method: "POST", url: "/api/v1/ingest-runs", headers: { "x-atlas-user": "ava" }, payload: { source_name: "warehouse" } })).statusCode).toBe(403);
  });

  it("requires authentication for the legacy export", async () => {
    const { app } = await setup();
    expect((await app.inject({ method: "GET", url: "/api/v1/exports/v1.csv" })).statusCode).toBe(401);
  });

  it("exports CSV and quotes delimiters and line breaks", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    seedDataset(db, { name: "A, \"quoted\"\nname", sourceKey: "source,1" });
    const response = await app.inject({ method: "GET", url: "/api/v1/exports/v1.csv", headers: { "x-atlas-user": "ava" } });
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.body).toContain('"A, ""quoted""\nname","source,1"');
    expect(db.prepare("SELECT row_count FROM legacy_export_runs").get()).toEqual({ row_count: 1 });
  });

  it("records an audit event for a legacy export", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    await app.inject({ method: "GET", url: "/api/v1/exports/v1.csv", headers: { "x-atlas-user": "ava" } });
    expect(db.prepare("SELECT action FROM audit_events WHERE entity_type = 'legacy_export'").get()).toEqual({ action: "created" });
  });

  it("retains the legacy export record when its later audit insert fails", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    db.exec("CREATE TRIGGER fail_audit BEFORE INSERT ON audit_events BEGIN SELECT RAISE(ABORT, 'forced'); END;");
    const response = await app.inject({ method: "GET", url: "/api/v1/exports/v1.csv", headers: { "x-atlas-user": "ava" } });
    expect(response.statusCode).toBe(500);
    expect(db.prepare("SELECT COUNT(*) AS n FROM legacy_export_runs").get()).toEqual({ n: 1 });
  });
});
