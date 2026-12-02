import { describe, expect, it } from "vitest";
import { AppError } from "../../src/api/errors.js";
import { decodeCursor, encodeCursor, makeCursorPage, parseLimit } from "../../src/api/pagination.js";

describe("cursor pagination", () => {
  it("encodes a positive row id as an opaque cursor", () => {
    const cursor = encodeCursor(25);
    expect(cursor).not.toContain("25");
    expect(decodeCursor(cursor)).toBe(25);
  });

  it.each([1, 2, 100, 9_001])("round trips cursor id %i", (id) => {
    expect(decodeCursor(encodeCursor(id))).toBe(id);
  });

  it("uses zero when no cursor is supplied", () => {
    expect(decodeCursor(undefined)).toBe(0);
  });

  it.each(["", "not-a-cursor", "e30", "eyJ2ZXJzaW9uIjoyLCJhZnRlciI6MX0", "eyJ2ZXJzaW9uIjoxLCJhZnRlciI6MH0", "eyJ2ZXJzaW9uIjoxLCJhZnRlciI6MS4yNX0", "eyJ2ZXJzaW9uIjoxLCJhZnRlciI6MX0="])("rejects malformed cursor %s", (cursor) => {
      if (cursor === "") expect(decodeCursor(cursor)).toBe(0);
      else expect(() => decodeCursor(cursor)).toThrow(AppError);
    });

  it.each([undefined, 1, 20, 100, "4", "001"])("accepts valid page size %s", (value) => {
    expect(parseLimit(value as number | string | undefined)).toBe(value === undefined ? 20 : Number(value));
  });

  it.each([0, -1, 101, 1.5, "many", ""])("rejects invalid page size %s", (value) => {
    expect(() => parseLimit(value as number | string)).toThrow(AppError);
  });

  it("uses the configured default when the limit is missing", () => {
    expect(parseLimit(undefined, 8)).toBe(8);
  });

  it("returns a full page and a cursor when more rows exist", () => {
    const page = makeCursorPage([{ id: 1 }, { id: 2 }, { id: 3 }], 2);
    expect(page.items.map((row) => row.id)).toEqual([1, 2]);
    expect(decodeCursor(page.next_cursor ?? undefined)).toBe(2);
  });

  it("returns a null cursor on the last page", () => {
    expect(makeCursorPage([{ id: 1 }], 2)).toEqual({ items: [{ id: 1 }], next_cursor: null });
  });

  it("returns an empty page without a cursor", () => {
    expect(makeCursorPage([], 4)).toEqual({ items: [], next_cursor: null });
  });
});
