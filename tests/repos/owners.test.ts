import { describe, expect, it } from "vitest";
import { expandOwners, findUserOwner } from "../../src/repos/owners.js";
import { createTestDatabase } from "../helpers/database.js";
import { seedGroup, seedMembership, seedUser } from "../helpers/seed.js";

describe("owner repositories", () => {
  it("creates a user principal alongside each user", () => {
    const db = createTestDatabase();
    const user = seedUser(db, { username: "Ava" });
    expect(db.prepare("SELECT owner_type, owner_key FROM owners").get()).toEqual({ owner_type: "user", owner_key: "Ava" });
    expect(user.username).toBe("Ava");
    db.close();
  });

  it("finds memberships through one group", () => {
    const db = createTestDatabase();
    seedUser(db, { username: "Ava" });
    const team = seedGroup(db, "team");
    const owner = findUserOwner(db, "Ava");
    expect(owner).toBeDefined();
    seedMembership(db, team.id, owner!.id);
    expect(expandOwners(db, [owner!.id])).toContain(team.id);
    db.close();
  });

  it("expands nested groups transitively", () => {
    const db = createTestDatabase();
    seedUser(db, { username: "Ava" });
    const user = findUserOwner(db, "Ava");
    const child = seedGroup(db, "child");
    const parent = seedGroup(db, "parent");
    seedMembership(db, child.id, user!.id);
    seedMembership(db, parent.id, child.id);
    expect(expandOwners(db, [user!.id])).toEqual(new Set([user!.id, child.id, parent.id]));
    db.close();
  });

  it("stops when group membership contains a cycle", () => {
    const db = createTestDatabase();
    const first = seedGroup(db, "first");
    const second = seedGroup(db, "second");
    seedMembership(db, first.id, second.id);
    seedMembership(db, second.id, first.id);
    expect(expandOwners(db, [first.id])).toEqual(new Set([first.id, second.id]));
    db.close();
  });

  it("keeps direct principals in the expansion", () => {
    const db = createTestDatabase();
    seedUser(db, { username: "Ava" });
    const owner = findUserOwner(db, "Ava");
    expect(expandOwners(db, [owner!.id])).toEqual(new Set([owner!.id]));
    db.close();
  });
});
