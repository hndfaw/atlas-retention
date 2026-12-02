import { describe, expect, it } from "vitest";
import { normalizeRecord } from "../../src/ingest/normalize.js";
import type { SourceRecord } from "../../src/ingest/types.js";

const base: SourceRecord = {
  sourceKey: "  orders  ", name: "  Daily   Orders ", description: " notes ", versionKey: "  v2  ", tags: [" legal ", "LEGAL", "finance"], metadata: { count: 2 },
};

describe("record normalization", () => {
  it("trims identifiers and human text", () => {
    const result = normalizeRecord(base);
    expect(result.sourceKey).toBe("orders");
    expect(result.name).toBe("Daily Orders");
    expect(result.description).toBe("notes");
    expect(result.versionKey).toBe("v2");
  });

  it("deduplicates tags case-insensitively while keeping the first spelling", () => {
    expect(normalizeRecord(base).tags).toEqual(["legal", "finance"]);
  });

  it("removes blank tags", () => {
    expect(normalizeRecord({ ...base, tags: ["", "  ", "private"] }).tags).toEqual(["private"]);
  });

  it("defaults an empty version key", () => {
    expect(normalizeRecord({ ...base, versionKey: " " }).versionKey).toBe("v1");
  });

  it("rejects an empty source key", () => {
    expect(() => normalizeRecord({ ...base, sourceKey: " " })).toThrow("source key");
  });

  it("rejects an empty name", () => {
    expect(() => normalizeRecord({ ...base, name: " " })).toThrow("non-empty name");
  });

  it("clones metadata so callers cannot mutate normalized output", () => {
    const result = normalizeRecord(base);
    (result.metadata as { count: number }).count = 99;
    expect(base.metadata["count"]).toBe(2);
  });
});
