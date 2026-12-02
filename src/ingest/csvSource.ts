import { readFile } from "node:fs/promises";
import type { IngestSource, SourceRecord } from "./types.js";

export class CsvSourceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CsvSourceError";
  }
}

export function parseCsvRows(input: string): string[][] {
  const text = input.startsWith("\uFEFF") ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === undefined) continue;
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
      continue;
    }
    if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  if (quoted) throw new CsvSourceError("CSV contains an unterminated quoted field.");
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell !== "")) rows.push(row);
  }
  return rows;
}

export function parseCsvRecords(input: string): SourceRecord[] {
  const [rawHeader, ...rawRows] = parseCsvRows(input);
  if (!rawHeader) throw new CsvSourceError("CSV must include a header row.");
  const header = rawHeader.map((cell) => cell.trim().toLowerCase());
  if (new Set(header).size !== header.length) throw new CsvSourceError("CSV header names must be unique.");
  const sourceKeyIndex = header.indexOf("source_key");
  const nameIndex = header.indexOf("name");
  if (sourceKeyIndex < 0 || nameIndex < 0) throw new CsvSourceError("CSV must include source_key and name columns.");
  const value = (cells: string[], key: string): string => {
    const index = header.indexOf(key);
    return index < 0 ? "" : cells[index] ?? "";
  };
  return rawRows.map((cells, index) => {
    if (cells.length > header.length) throw new CsvSourceError(`CSV row ${index + 2} has too many fields.`);
    const sourceKey = value(cells, "source_key").trim();
    const name = value(cells, "name").trim();
    if (!sourceKey || !name) throw new CsvSourceError(`CSV row ${index + 2} requires source_key and name.`);
    const rawMetadata = value(cells, "metadata_json").trim();
    let metadata: Record<string, unknown> = {};
    if (rawMetadata) {
      try {
        const parsed: unknown = JSON.parse(rawMetadata);
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("Expected an object.");
        metadata = parsed as Record<string, unknown>;
      } catch {
        throw new CsvSourceError(`CSV row ${index + 2} has invalid metadata_json.`);
      }
    }
    return {
      sourceKey,
      name,
      description: value(cells, "description").trim(),
      versionKey: value(cells, "version_key").trim() || "v1",
      tags: value(cells, "tags").split("|").map((tag) => tag.trim()).filter(Boolean),
      metadata,
    };
  });
}

export class CsvFileSource implements IngestSource {
  readonly name = "csv";

  constructor(private readonly filePath: string) {}

  async read(): Promise<SourceRecord[]> {
    return parseCsvRecords(await readFile(this.filePath, "utf8"));
  }
}
