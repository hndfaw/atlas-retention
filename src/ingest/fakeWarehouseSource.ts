import type { IngestSource, SourceRecord } from "./types.js";

export class FakeWarehouseSource implements IngestSource {
  readonly name = "fake-warehouse";

  constructor(private readonly records: readonly SourceRecord[]) {}

  async read(): Promise<SourceRecord[]> {
    return structuredClone(this.records) as SourceRecord[];
  }
}
