import type { FastifyRequest } from "fastify";
import type { SqliteDatabase } from "../db/connection.js";
import type { UserRole } from "../types.js";
import { AppError } from "../api/errors.js";
import { findUserByUsername } from "../repos/users.js";
import { findUserOwner } from "../repos/owners.js";

export interface Principal {
  id: number;
  username: string;
  role: UserRole;
  ownerId: number | null;
}

export function getPrincipal(request: FastifyRequest, db: SqliteDatabase): Principal {
  const header = request.headers["x-atlas-user"];
  if (typeof header !== "string" || header.trim() === "") {
    throw new AppError(401, "unauthorized", "A valid x-atlas-user header is required.");
  }
  const user = findUserByUsername(db, header.trim());
  if (!user) throw new AppError(401, "unauthorized", "A valid x-atlas-user header is required.");
  const owner = findUserOwner(db, user.username);
  return { id: user.id, username: user.username, role: user.role, ownerId: owner?.id ?? null };
}
