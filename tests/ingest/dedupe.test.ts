import { describe, expect, it } from "vitest";
import { dedupeRecords } from "../../src/ingest/dedupe.js";
import type { SourceRecord } from "../../src/ingest/types.js";

const record = (sourceKey: string, name: string): SourceRecord => ({
  sourceKey, name, description: "", versionKey: "v1", tags: [], metadata: {},
});

describe("source key deduplication", () => {
  it("keeps all distinct source keys", () => {
    expect(dedupeRecords([record("a", "A"), record("b", "B")]).records).toHaveLength(2);
  });

  it("counts removed duplicate rows", () => {
    expect(dedupeRecords([record("a", "A"), record("a", "A2")]).duplicates).toBe(1);
  });

  it("uses the last row for a repeated key", () => {
    expect(dedupeRecords([record("a", "Old"), record("a", "New")]).records[0]?.name).toBe("New");
  });

  it("compares source keys without regard to case", () => {
    expect(dedupeRecords([record("A", "First"), record("a", "Last")]).records).toHaveLength(1);
  });

  it("preserves the first-seen order of unique keys", () => {
    expect(dedupeRecords([record("a", "A"), record("b", "B"), record("a", "A2"), record("c", "C")]).records.map((row) => row.sourceKey)).toEqual(["a", "b", "c"]);
  });

  it("handles an empty input", () => {
    expect(dedupeRecords([])).toEqual({ records: [], duplicates: 0 });
  });
});
