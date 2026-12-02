import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("generated OpenAPI document", () => {
  it("contains the runtime routes rather than an empty path map", () => {
    const document = JSON.parse(readFileSync(new URL("../openapi.json", import.meta.url), "utf8")) as {
      paths: Record<string, unknown>;
    };
    expect(document.paths).toHaveProperty("/health");
    expect(document.paths).toHaveProperty("/api/v1/datasets");
    expect(Object.keys(document.paths).length).toBeGreaterThan(1);
  });
});
