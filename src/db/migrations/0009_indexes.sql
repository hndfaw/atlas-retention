CREATE INDEX datasets_name_idx ON datasets (name COLLATE NOCASE, id);
CREATE INDEX datasets_deleted_idx ON datasets (deleted_at, id);
CREATE INDEX ingest_runs_status_idx ON ingest_runs (status, id);
