CREATE TABLE dataset_versions (
  id INTEGER PRIMARY KEY,
  dataset_id INTEGER NOT NULL REFERENCES datasets(id) ON DELETE RESTRICT,
  version_key TEXT NOT NULL,
  metadata_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (dataset_id, version_key)
);

CREATE INDEX dataset_versions_dataset_created_idx
  ON dataset_versions (dataset_id, created_at, id);
