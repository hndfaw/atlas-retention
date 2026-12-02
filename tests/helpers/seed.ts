import type { SqliteDatabase } from "../../src/db/connection.js";
import { addDatasetOwner, addGroupMember, ensureOwner } from "../../src/repos/owners.js";
import { insertDataset, setCurrentVersion } from "../../src/repos/datasets.js";
import { insertDatasetVersion } from "../../src/repos/datasetVersions.js";
import { addDatasetTag, ensureTag } from "../../src/repos/tags.js";
import { createUser } from "../../src/repos/users.js";

export function seedUser(db: SqliteDatabase, input: { username: string; role?: "admin" | "editor" | "viewer" }) {
  return createUser(db, { username: input.username, role: input.role ?? "editor", createdAt: "2026-01-01T00:00:00.000Z" });
}

export function seedGroup(db: SqliteDatabase, groupName: string) {
  return ensureOwner(db, "group", groupName, "2026-01-01T00:00:00.000Z");
}

export function seedMembership(db: SqliteDatabase, groupId: number, memberId: number): void {
  addGroupMember(db, groupId, memberId);
}

export function seedDataset(db: SqliteDatabase, input: {
  name: string;
  sourceKey?: string;
  ownerIds?: number[];
  tags?: string[];
  versionKey?: string;
}) {
  const createdAt = "2026-01-01T00:00:00.000Z";
  const dataset = insertDataset(db, {
    name: input.name,
    sourceKey: input.sourceKey ?? `${input.name.toLowerCase().replaceAll(" ", "-")}-source`,
    createdAt,
  });
  const version = insertDatasetVersion(db, {
    datasetId: dataset.id,
    versionKey: input.versionKey ?? "v1",
    metadata: { seed: true },
    createdAt,
  });
  setCurrentVersion(db, dataset.id, version.id, createdAt);
  for (const ownerId of input.ownerIds ?? []) addDatasetOwner(db, dataset.id, ownerId);
  for (const tagName of input.tags ?? []) {
    const tag = ensureTag(db, tagName, createdAt);
    addDatasetTag(db, dataset.id, tag.id);
  }
  return { dataset, version };
}
