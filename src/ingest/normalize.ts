import type { SourceRecord } from "./types.js";

export function normalizeRecord(record: SourceRecord): SourceRecord {
  const sourceKey = record.sourceKey.trim();
  const name = record.name.trim().replace(/\s+/g, " ");
  if (!sourceKey) throw new Error("Source records require a non-empty source key.");
  if (!name) throw new Error("Source records require a non-empty name.");
  const uniqueTags = new Map<string, string>();
  for (const rawTag of record.tags) {
    const tag = rawTag.trim();
    const key = tag.toLocaleLowerCase("en-US");
    if (tag && !uniqueTags.has(key)) uniqueTags.set(key, tag);
  }
  const tags = [...uniqueTags.values()];
  return {
    sourceKey,
    name,
    description: record.description.trim(),
    versionKey: record.versionKey.trim() || "v1",
    tags,
    metadata: structuredClone(record.metadata),
  };
}
