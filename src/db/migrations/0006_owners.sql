CREATE TABLE owners (
  id INTEGER PRIMARY KEY,
  owner_type TEXT NOT NULL CHECK (owner_type IN ('user', 'group')),
  owner_key TEXT NOT NULL COLLATE NOCASE,
  created_at TEXT NOT NULL,
  UNIQUE (owner_type, owner_key)
);

CREATE TABLE dataset_owners (
  dataset_id INTEGER NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
  owner_id INTEGER NOT NULL REFERENCES owners(id) ON DELETE RESTRICT,
  PRIMARY KEY (dataset_id, owner_id)
);

CREATE TABLE group_members (
  group_owner_id INTEGER NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
  member_owner_id INTEGER NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
  PRIMARY KEY (group_owner_id, member_owner_id),
  CHECK (group_owner_id <> member_owner_id)
);

CREATE INDEX group_members_member_idx ON group_members (member_owner_id, group_owner_id);
