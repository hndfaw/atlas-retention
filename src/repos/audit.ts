import type { SqliteDatabase } from "../db/connection.js";

export interface AuditInput {
  actor: string;
  entityType: string;
  entityId: string | number;
  action: string;
  payload: unknown;
  createdAt: string;
}

export const audit = {
  record(tx: SqliteDatabase, input: AuditInput): number {
    const result = tx.prepare(`INSERT INTO audit_events
      (actor, entity_type, entity_id, action, payload_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`)
      .run(input.actor, input.entityType, String(input.entityId), input.action, JSON.stringify(input.payload), input.createdAt);
    return Number(result.lastInsertRowid);
  },
};

export function listAuditEvents(db: SqliteDatabase, entityType?: string, entityId?: string): Array<{
  id: number;
  actor: string;
  entity_type: string;
  entity_id: string;
  action: string;
  payload_json: string;
  created_at: string;
}> {
  if (entityType === undefined || entityId === undefined) {
    return db.prepare("SELECT * FROM audit_events ORDER BY id").all() as Array<{
      id: number; actor: string; entity_type: string; entity_id: string; action: string; payload_json: string; created_at: string;
    }>;
  }
  return db.prepare("SELECT * FROM audit_events WHERE entity_type = ? AND entity_id = ? ORDER BY id").all(entityType, entityId) as Array<{
    id: number; actor: string; entity_type: string; entity_id: string; action: string; payload_json: string; created_at: string;
  }>;
}
