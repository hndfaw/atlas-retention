CREATE TABLE dataset_tags (
  dataset_id INTEGER NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE RESTRICT,
  PRIMARY KEY (dataset_id, tag_id)
);

CREATE INDEX dataset_tags_tag_dataset_idx ON dataset_tags (tag_id, dataset_id);
