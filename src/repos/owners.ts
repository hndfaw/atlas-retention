import type { SqliteDatabase } from "../db/connection.js";
import type { OwnerRow, OwnerType } from "../types.js";

export function findOwner(db: SqliteDatabase, ownerType: OwnerType, ownerKey: string): OwnerRow | undefined {
  return db.prepare("SELECT id, owner_type, owner_key, created_at FROM owners WHERE owner_type = ? AND owner_key = ? COLLATE NOCASE")
    .get(ownerType, ownerKey) as OwnerRow | undefined;
}

export function ensureOwner(db: SqliteDatabase, ownerType: OwnerType, ownerKey: string, createdAt: string): OwnerRow {
  const existing = findOwner(db, ownerType, ownerKey);
  if (existing) return existing;
  const result = db.prepare("INSERT INTO owners (owner_type, owner_key, created_at) VALUES (?, ?, ?)")
    .run(ownerType, ownerKey, createdAt);
  const row = db.prepare("SELECT id, owner_type, owner_key, created_at FROM owners WHERE id = ?")
    .get(Number(result.lastInsertRowid)) as OwnerRow | undefined;
  if (!row) throw new Error("Inserted owner could not be read back.");
  return row;
}

export function addDatasetOwner(db: SqliteDatabase, datasetId: number, ownerId: number): void {
  db.prepare("INSERT OR IGNORE INTO dataset_owners (dataset_id, owner_id) VALUES (?, ?)").run(datasetId, ownerId);
}

export function addGroupMember(db: SqliteDatabase, groupOwnerId: number, memberOwnerId: number): void {
  const group = db.prepare("SELECT owner_type FROM owners WHERE id = ?").get(groupOwnerId) as { owner_type: OwnerType } | undefined;
  const member = db.prepare("SELECT owner_type FROM owners WHERE id = ?").get(memberOwnerId) as { owner_type: OwnerType } | undefined;
  if (!group || group.owner_type !== "group") throw new Error("Group membership requires a group owner.");
  if (!member) throw new Error("Group member does not exist.");
  db.prepare("INSERT OR IGNORE INTO group_members (group_owner_id, member_owner_id) VALUES (?, ?)").run(groupOwnerId, memberOwnerId);
}

export function listOwnersForDataset(db: SqliteDatabase, datasetId: number): OwnerRow[] {
  return db.prepare(`SELECT o.id, o.owner_type, o.owner_key, o.created_at FROM owners o
    JOIN dataset_owners d ON d.owner_id = o.id WHERE d.dataset_id = ? ORDER BY o.id`).all(datasetId) as OwnerRow[];
}

export function listOwners(db: SqliteDatabase, afterId: number, limit: number): OwnerRow[] {
  return db.prepare("SELECT id, owner_type, owner_key, created_at FROM owners WHERE id > ? ORDER BY id LIMIT ?")
    .all(afterId, limit) as OwnerRow[];
}

export function findUserOwner(db: SqliteDatabase, username: string): OwnerRow | undefined {
  return findOwner(db, "user", username);
}

export function expandOwners(db: SqliteDatabase, ownerIds: readonly number[]): Set<number> {
  const expanded = new Set<number>();
  const queue = [...ownerIds];
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined || expanded.has(current)) continue;
    expanded.add(current);
    const parents = db.prepare("SELECT group_owner_id FROM group_members WHERE member_owner_id = ? ORDER BY group_owner_id")
      .all(current) as Array<{ group_owner_id: number }>;
    for (const parent of parents) {
      if (!expanded.has(parent.group_owner_id)) queue.push(parent.group_owner_id);
    }
  }
  return expanded;
}
