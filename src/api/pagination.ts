import { AppError } from "./errors.js";

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export interface CursorPage<T> {
  items: T[];
  next_cursor: string | null;
}

export function parseLimit(value: string | number | undefined, fallback = DEFAULT_PAGE_SIZE): number {
  if (value === undefined) return fallback;
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(number) || number < 1 || number > MAX_PAGE_SIZE) {
    throw new AppError(400, "validation_error", `limit must be an integer from 1 to ${MAX_PAGE_SIZE}.`);
  }
  return number;
}

export function encodeCursor(afterId: number): string {
  if (!Number.isSafeInteger(afterId) || afterId < 1) throw new Error("Cursor ids must be positive integers.");
  return Buffer.from(JSON.stringify({ version: 1, after: afterId })).toString("base64url");
}

export function decodeCursor(cursor: string | undefined): number {
  if (cursor === undefined || cursor === "") return 0;
  try {
    const decoded = Buffer.from(cursor, "base64url").toString("utf8");
    if (Buffer.from(decoded, "utf8").toString("base64url") !== cursor) throw new Error("Non-canonical cursor.");
    const value: unknown = JSON.parse(decoded);
    if (
      typeof value !== "object" || value === null ||
      !("version" in value) || value.version !== 1 ||
      !("after" in value) || typeof value.after !== "number" ||
      !Number.isSafeInteger(value.after) || value.after < 1
    ) {
      throw new Error("Invalid cursor payload.");
    }
    return value.after;
  } catch {
    throw new AppError(400, "validation_error", "cursor is not valid.");
  }
}

export function makeCursorPage<T extends { id: number }>(rows: T[], limit: number): CursorPage<T> {
  const items = rows.slice(0, limit);
  const hasMore = rows.length > limit;
  const last = items.at(-1);
  return { items, next_cursor: hasMore && last ? encodeCursor(last.id) : null };
}
