import { describe, expect, it } from "vitest";
import { FakeWarehouseSource } from "../../src/ingest/fakeWarehouseSource.js";

describe("fake warehouse source", () => {
  it("uses a stable source name", () => {
    expect(new FakeWarehouseSource([]).name).toBe("fake-warehouse");
  });

  it("returns the configured records", async () => {
    const source = new FakeWarehouseSource([{ sourceKey: "a", name: "A", description: "", versionKey: "v1", tags: [], metadata: {} }]);
    expect(await source.read()).toHaveLength(1);
  });

  it("returns cloned records", async () => {
    const source = new FakeWarehouseSource([{ sourceKey: "a", name: "A", description: "", versionKey: "v1", tags: ["x"], metadata: { n: 1 } }]);
    const read = await source.read();
    read[0]!.tags.push("y");
    expect((await source.read())[0]?.tags).toEqual(["x"]);
  });
});
