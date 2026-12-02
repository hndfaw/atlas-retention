CREATE INDEX datasets_name_idx ON datasets (name COLLATE NOCASE, id);
CREATE INDEX datasets_deleted_idx ON datasets (deleted_at, id);
CREATE INDEX ingest_runs_status_idx ON ingest_runs (status, id);

CREATE TABLE legacy_export_runs (
  id INTEGER PRIMARY KEY,
  actor TEXT NOT NULL,
  created_at TEXT NOT NULL,
  row_count INTEGER NOT NULL
);
