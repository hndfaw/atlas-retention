import type { SqliteDatabase } from "../db/connection.js";
import type { UserRole } from "../types.js";
import { AppError } from "../api/errors.js";
import type { Principal } from "./auth.js";
import { expandOwners, listOwnersForDataset } from "../repos/owners.js";

export function requireRole(principal: Principal, allowed: readonly UserRole[]): void {
  if (!allowed.includes(principal.role)) {
    throw new AppError(403, "forbidden", "You do not have permission to perform this action.");
  }
}

export function requireDatasetOwner(db: SqliteDatabase, principal: Principal, datasetId: number): void {
  if (principal.role === "admin") return;
  if (principal.ownerId === null) {
    throw new AppError(403, "forbidden", "Dataset ownership is required.");
  }
  const accessibleOwners = expandOwners(db, [principal.ownerId]);
  const owners = listOwnersForDataset(db, datasetId);
  if (!owners.some((owner) => accessibleOwners.has(owner.id))) {
    throw new AppError(403, "forbidden", "Dataset ownership is required.");
  }
}
