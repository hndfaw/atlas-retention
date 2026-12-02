import { describe, expect, it } from "vitest";
import { parseConfig } from "../src/config.js";

describe("parseConfig", () => {
  it("uses the default port", () => {
    expect(parseConfig({}).port).toBe(3000);
  });

  it("parses the configured port", () => {
    expect(parseConfig({ PORT: "4100" }).port).toBe(4100);
  });

  it("rejects ports outside the TCP range", () => {
    expect(() => parseConfig({ PORT: "70000" })).toThrow();
  });

  it("preserves the in-memory database sentinel", () => {
    expect(parseConfig({ ATLAS_DB_PATH: ":memory:" }).databasePath).toBe(":memory:");
  });

  it("resolves a file database path", () => {
    expect(parseConfig({ ATLAS_DB_PATH: "work/test.sqlite" }).databasePath).toContain("work/test.sqlite");
  });

  it("includes a valid frozen timestamp", () => {
    expect(parseConfig({ ATLAS_FIXED_NOW: "2026-03-09T12:00:00.000Z" }).fixedNow).toBe("2026-03-09T12:00:00.000Z");
  });

  it("rejects a malformed frozen timestamp", () => {
    expect(() => parseConfig({ ATLAS_FIXED_NOW: "yesterday" })).toThrow();
  });

  it("defaults the unused debug flag to false", () => {
    expect(parseConfig({}).debugRoutesEnabled).toBe(false);
  });

  it("accepts the debug flag without registering debug routes", () => {
    expect(parseConfig({ ATLAS_DEBUG_ROUTES: "1" }).debugRoutesEnabled).toBe(true);
  });
});
