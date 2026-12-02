export interface SourceRecord {
  sourceKey: string;
  name: string;
  description: string;
  versionKey: string;
  tags: string[];
  metadata: Record<string, unknown>;
}

export interface IngestSource {
  readonly name: string;
  read(): Promise<SourceRecord[]>;
}
