import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { SqliteDatabase } from "../../src/db/connection.js";
import { createTestApp } from "../helpers/app.js";
import { seedDataset, seedGroup, seedMembership, seedUser } from "../helpers/seed.js";
import { findUserOwner } from "../../src/repos/owners.js";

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

describe("dataset API", () => {
  it("reports an unauthenticated request with the standard 401 shape", async () => {
    const { app } = await setup();
    const response = await app.inject({ method: "GET", url: "/api/v1/datasets" });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ error: { code: "unauthorized", message: "A valid x-atlas-user header is required.", details: [] } });
  });

  it("rejects an unknown user", async () => {
    const { app } = await setup();
    const response = await app.inject({ method: "GET", url: "/api/v1/datasets", headers: { "x-atlas-user": "missing" } });
    expect(response.statusCode).toBe(401);
  });

  it("returns an empty cursor page to a known user", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    const response = await app.inject({ method: "GET", url: "/api/v1/datasets", headers: { "x-atlas-user": "ava" } });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ items: [], next_cursor: null });
  });

  it("lists datasets in id order and returns a next cursor", async () => {
    const { app, db } = await setup();
    const user = seedUser(db, { username: "ava" });
    seedDataset(db, { name: "First", ownerIds: [findUserOwner(db, user.username)!.id] });
    seedDataset(db, { name: "Second", ownerIds: [findUserOwner(db, user.username)!.id] });
    seedDataset(db, { name: "Third", ownerIds: [findUserOwner(db, user.username)!.id] });
    const response = await app.inject({ method: "GET", url: "/api/v1/datasets?limit=2", headers: { "x-atlas-user": "ava" } });
    const body = response.json() as { items: Array<{ name: string }>; next_cursor: string };
    expect(body.items.map((item) => item.name)).toEqual(["First", "Second"]);
    expect(body.next_cursor).toBeTruthy();
  });

  it("continues after the cursor without repeating an item", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    for (const name of ["One", "Two", "Three"]) seedDataset(db, { name });
    const first = await app.inject({ method: "GET", url: "/api/v1/datasets?limit=2", headers: { "x-atlas-user": "ava" } });
    const cursor = (first.json() as { next_cursor: string }).next_cursor;
    const next = await app.inject({ method: "GET", url: `/api/v1/datasets?limit=2&cursor=${cursor}`, headers: { "x-atlas-user": "ava" } });
    expect((next.json() as { items: Array<{ name: string }> }).items.map((item) => item.name)).toEqual(["Three"]);
  });

  it("rejects an invalid cursor", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    const response = await app.inject({ method: "GET", url: "/api/v1/datasets?cursor=bad", headers: { "x-atlas-user": "ava" } });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("validation_error");
  });

  it("rejects a limit above the documented maximum", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    const response = await app.inject({ method: "GET", url: "/api/v1/datasets?limit=101", headers: { "x-atlas-user": "ava" } });
    expect(response.statusCode).toBe(400);
  });

  it("returns a dataset with tags by id", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    seedDataset(db, { name: "Users", tags: ["private"] });
    const response = await app.inject({ method: "GET", url: "/api/v1/datasets/1", headers: { "x-atlas-user": "ava" } });
    expect(response.statusCode).toBe(200);
    expect(response.json().tags.map((tag: { name: string }) => tag.name)).toEqual(["private"]);
  });

  it("returns 404 for a missing dataset", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    expect((await app.inject({ method: "GET", url: "/api/v1/datasets/999", headers: { "x-atlas-user": "ava" } })).statusCode).toBe(404);
  });

  it("creates a dataset, first version, owner, and audit record", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    const response = await app.inject({
      method: "POST", url: "/api/v1/datasets", headers: { "x-atlas-user": "ava" },
      payload: { name: "Orders", source_key: "orders-prod", metadata: { count: 3 } },
    });
    expect(response.statusCode).toBe(201);
    expect(response.json().dataset.current_version_id).toBe(1);
    expect(db.prepare("SELECT COUNT(*) AS n FROM dataset_versions").get()).toEqual({ n: 1 });
    expect(db.prepare("SELECT COUNT(*) AS n FROM dataset_owners").get()).toEqual({ n: 1 });
    expect(db.prepare("SELECT action FROM audit_events").get()).toEqual({ action: "created" });
  });

  it("attaches existing tags case-insensitively", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    db.prepare("INSERT INTO tags (name, created_at) VALUES (?, ?)").run("Finance", "2026-01-01T00:00:00.000Z");
    const response = await app.inject({
      method: "POST", url: "/api/v1/datasets", headers: { "x-atlas-user": "ava" },
      payload: { name: "Orders", source_key: "orders-prod", tags: ["FINANCE"] },
    });
    expect(response.statusCode).toBe(201);
    expect(response.json().tags[0].name).toBe("Finance");
  });

  it("rejects unknown tags without creating a dataset", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    const response = await app.inject({
      method: "POST", url: "/api/v1/datasets", headers: { "x-atlas-user": "ava" },
      payload: { name: "Orders", source_key: "orders-prod", tags: ["unknown"] },
    });
    expect(response.statusCode).toBe(400);
    expect(db.prepare("SELECT COUNT(*) AS n FROM datasets").get()).toEqual({ n: 0 });
  });

  it("returns 409 for a duplicate source key", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    const payload = { name: "Orders", source_key: "orders-prod" };
    await app.inject({ method: "POST", url: "/api/v1/datasets", headers: { "x-atlas-user": "ava" }, payload });
    const response = await app.inject({ method: "POST", url: "/api/v1/datasets", headers: { "x-atlas-user": "ava" }, payload });
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe("conflict");
  });

  it("denies viewers the create operation", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava", role: "viewer" });
    const response = await app.inject({ method: "POST", url: "/api/v1/datasets", headers: { "x-atlas-user": "ava" }, payload: { name: "Orders", source_key: "orders-prod" } });
    expect(response.statusCode).toBe(403);
  });

  it("allows the dataset owner to update a description", async () => {
    const { app, db } = await setup();
    const user = seedUser(db, { username: "ava" });
    seedDataset(db, { name: "Orders", ownerIds: [findUserOwner(db, user.username)!.id] });
    const response = await app.inject({ method: "PATCH", url: "/api/v1/datasets/1", headers: { "x-atlas-user": "ava" }, payload: { description: "Reviewed" } });
    expect(response.statusCode).toBe(200);
    expect(response.json().dataset.description).toBe("Reviewed");
  });

  it("denies an editor who does not own the dataset", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "owner" });
    seedUser(db, { username: "other" });
    const owner = findUserOwner(db, "owner")!;
    seedDataset(db, { name: "Orders", ownerIds: [owner.id] });
    expect((await app.inject({ method: "PATCH", url: "/api/v1/datasets/1", headers: { "x-atlas-user": "other" }, payload: { description: "No" } })).statusCode).toBe(403);
  });

  it("allows an admin to update any dataset", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "admin", role: "admin" });
    seedDataset(db, { name: "Orders" });
    expect((await app.inject({ method: "PATCH", url: "/api/v1/datasets/1", headers: { "x-atlas-user": "admin" }, payload: { description: "Admin" } })).statusCode).toBe(200);
  });

  it("allows a nested group owner to update a dataset", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    const ava = findUserOwner(db, "ava")!;
    const child = seedGroup(db, "child");
    const parent = seedGroup(db, "parent");
    seedMembership(db, child.id, ava.id);
    seedMembership(db, parent.id, child.id);
    seedDataset(db, { name: "Orders", ownerIds: [parent.id] });
    expect((await app.inject({ method: "PATCH", url: "/api/v1/datasets/1", headers: { "x-atlas-user": "ava" }, payload: { description: "Nested" } })).statusCode).toBe(200);
  });

  it("soft deletes a dataset and preserves its row", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    const owner = findUserOwner(db, "ava")!;
    seedDataset(db, { name: "Orders", ownerIds: [owner.id] });
    const response = await app.inject({ method: "DELETE", url: "/api/v1/datasets/1", headers: { "x-atlas-user": "ava" } });
    expect(response.statusCode).toBe(200);
    expect(db.prepare("SELECT deleted_at FROM datasets WHERE id = 1").get()).toEqual({ deleted_at: "2026-01-01T00:00:00.000Z" });
    expect((await app.inject({ method: "GET", url: "/api/v1/datasets/1", headers: { "x-atlas-user": "ava" } })).statusCode).toBe(404);
  });

  it("rolls a description change back if the audit write fails", async () => {
    const { app, db } = await setup();
    seedUser(db, { username: "ava" });
    const owner = findUserOwner(db, "ava")!;
    seedDataset(db, { name: "Orders", ownerIds: [owner.id] });
    db.exec("CREATE TRIGGER fail_audit BEFORE INSERT ON audit_events BEGIN SELECT RAISE(ABORT, 'forced'); END;");
    const response = await app.inject({ method: "PATCH", url: "/api/v1/datasets/1", headers: { "x-atlas-user": "ava" }, payload: { description: "Rejected" } });
    expect(response.statusCode).toBe(500);
    expect(db.prepare("SELECT description FROM datasets WHERE id = 1").get()).toEqual({ description: "" });
  });
});
