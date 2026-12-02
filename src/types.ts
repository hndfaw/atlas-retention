export type UserRole = "admin" | "editor" | "viewer";
export type OwnerType = "user" | "group";

export interface UserRow {
  id: number;
  username: string;
  role: UserRole;
  created_at: string;
}

export interface DatasetRow {
  id: number;
  name: string;
  source_key: string;
  description: string;
  current_version_id: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface DatasetVersionRow {
  id: number;
  dataset_id: number;
  version_key: string;
  metadata_json: string;
  created_at: string;
}

export interface TagRow {
  id: number;
  name: string;
  created_at: string;
}

export interface OwnerRow {
  id: number;
  owner_type: OwnerType;
  owner_key: string;
  created_at: string;
}

export interface IngestRunRow {
  id: number;
  source_name: string;
  status: "queued" | "running" | "completed" | "failed";
  started_at: string | null;
  completed_at: string | null;
  records_seen: number;
  records_written: number;
  error_message: string | null;
}

export interface AuditEventRow {
  id: number;
  actor: string;
  entity_type: string;
  entity_id: string;
  action: string;
  payload_json: string;
  created_at: string;
}
