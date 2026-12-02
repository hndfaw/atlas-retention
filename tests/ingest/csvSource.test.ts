import { describe, expect, it } from "vitest";
import { CsvSourceError, parseCsvRecords, parseCsvRows } from "../../src/ingest/csvSource.js";

describe("CSV parser", () => {
  it("parses a simple header and record", () => {
    expect(parseCsvRecords("source_key,name\norders,Orders")).toEqual([
      { sourceKey: "orders", name: "Orders", description: "", versionKey: "v1", tags: [], metadata: {} },
    ]);
  });

  it("ignores a UTF-8 BOM at the start of the file", () => {
    expect(parseCsvRecords("\uFEFFsource_key,name\norders,Orders")[0]?.sourceKey).toBe("orders");
  });

  it("accepts CRLF row endings", () => {
    expect(parseCsvRecords("source_key,name\r\norders,Orders\r\n")).toHaveLength(1);
  });

  it("parses commas in quoted fields", () => {
    expect(parseCsvRecords('source_key,name\norders,"Orders, daily"')[0]?.name).toBe("Orders, daily");
  });

  it("unescapes doubled quotes", () => {
    expect(parseCsvRows('"a""b",c')).toEqual([["a\"b", "c"]]);
  });

  it("preserves line breaks in quoted fields", () => {
    expect(parseCsvRows('left,"line one\nline two"\nright,end')).toEqual([["left", "line one\nline two"], ["right", "end"]]);
  });

  it("skips empty physical rows", () => {
    expect(parseCsvRows("a,b\n\n1,2\n")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("splits pipe-separated tag names", () => {
    expect(parseCsvRecords("source_key,name,tags\norders,Orders,finance|legal")[0]?.tags).toEqual(["finance", "legal"]);
  });

  it("parses metadata JSON objects", () => {
    expect(parseCsvRecords('source_key,name,metadata_json\norders,Orders,"{""count"":3}"')[0]?.metadata).toEqual({ count: 3 });
  });

  it("rejects a file without a header", () => {
    expect(() => parseCsvRecords("")).toThrow(CsvSourceError);
  });

  it("requires source_key and name columns", () => {
    expect(() => parseCsvRecords("name\nOrders")).toThrow("source_key and name");
  });

  it("rejects duplicate header names", () => {
    expect(() => parseCsvRecords("source_key,name,name\norders,A,B")).toThrow("unique");
  });

  it("rejects a row without a source key", () => {
    expect(() => parseCsvRecords("source_key,name\n,Orders")).toThrow("requires source_key and name");
  });

  it("rejects a row with too many fields", () => {
    expect(() => parseCsvRecords("source_key,name\norders,Orders,extra")).toThrow("too many fields");
  });

  it("rejects an unterminated quoted field", () => {
    expect(() => parseCsvRows('a,"open')).toThrow("unterminated");
  });

  it("rejects invalid metadata JSON", () => {
    expect(() => parseCsvRecords('source_key,name,metadata_json\norders,Orders,"[1,2]"')).toThrow("invalid metadata_json");
  });
});
