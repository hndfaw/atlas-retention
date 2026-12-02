import type { SqliteDatabase } from "../db/connection.js";
import type { UserRole, UserRow } from "../types.js";

export function findUserByUsername(db: SqliteDatabase, username: string): UserRow | undefined {
  return db.prepare("SELECT id, username, role, created_at FROM users WHERE username = ? COLLATE NOCASE").get(username) as
    | UserRow
    | undefined;
}

export function findUserById(db: SqliteDatabase, id: number): UserRow | undefined {
  return db.prepare("SELECT id, username, role, created_at FROM users WHERE id = ?").get(id) as UserRow | undefined;
}

export function createUser(
  db: SqliteDatabase,
  input: { username: string; role: UserRole; createdAt: string },
): UserRow {
  const result = db.prepare("INSERT INTO users (username, role, created_at) VALUES (?, ?, ?)").run(
    input.username,
    input.role,
    input.createdAt,
  );
  const user = findUserById(db, Number(result.lastInsertRowid));
  if (!user) throw new Error("Inserted user could not be read back.");
  db.prepare("INSERT INTO owners (owner_type, owner_key, created_at) VALUES ('user', ?, ?)").run(user.username, input.createdAt);
  return user;
}

export function listUsers(db: SqliteDatabase): UserRow[] {
  return db.prepare("SELECT id, username, role, created_at FROM users ORDER BY id").all() as UserRow[];
}
