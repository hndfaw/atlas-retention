import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "@fastify/type-provider-zod";
import { z } from "zod";
import type { Clock } from "../clock.js";
import { toTimestamp } from "../clock.js";
import type { SqliteDatabase } from "../db/connection.js";
import { withTransaction } from "../db/connection.js";
import { getPrincipal } from "../auth/auth.js";
import { requireDatasetOwner, requireRole } from "../auth/permissions.js";
import { AppError } from "./errors.js";
import { decodeCursor, makeCursorPage } from "./pagination.js";
import { audit } from "../repos/audit.js";
import { findDatasetById, insertDataset, listDatasets, setCurrentVersion, softDeleteDataset, updateDatasetDescription } from "../repos/datasets.js";
import { insertDatasetVersion } from "../repos/datasetVersions.js";
import { addDatasetOwner, findUserOwner } from "../repos/owners.js";
import { addDatasetTag, findTagsByNames, listTagsForDataset } from "../repos/tags.js";

const datasetSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  source_key: z.string(),
  description: z.string(),
  current_version_id: z.number().int().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  deleted_at: z.string().nullable(),
});
const tagSchema = z.object({ id: z.number().int(), name: z.string(), created_at: z.string() });
const listQuery = z.object({ limit: z.coerce.number().int().min(1).max(100).default(20), cursor: z.string().optional() });
const idParams = z.object({ id: z.coerce.number().int().positive() });
const createBody = z.object({
  name: z.string().trim().min(1).max(120),
  source_key: z.string().trim().min(1).max(180),
  description: z.string().max(4000).optional(),
  version_key: z.string().trim().min(1).max(100).default("v1"),
  metadata: z.record(z.string(), z.unknown()).default({}),
  tags: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
});
const patchBody = z.object({ description: z.string().max(4000) });

export function registerDatasetRoutes(app: FastifyInstance, db: SqliteDatabase, clock: Clock): void {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.get("/api/v1/datasets", {
    schema: {
      tags: ["datasets"],
      querystring: listQuery,
      response: { 200: z.object({ items: z.array(datasetSchema), next_cursor: z.string().nullable() }) },
    },
  }, async (request) => {
    getPrincipal(request, db);
    const afterId = decodeCursor(request.query.cursor);
    const rows = listDatasets(db, { afterId, limit: request.query.limit + 1 });
    return makeCursorPage(rows, request.query.limit);
  });

  typed.get("/api/v1/datasets/:id", {
    schema: {
      tags: ["datasets"],
      params: idParams,
      response: { 200: z.object({ dataset: datasetSchema, tags: z.array(tagSchema) }) },
    },
  }, async (request) => {
    getPrincipal(request, db);
    const dataset = findDatasetById(db, request.params.id);
    if (!dataset || dataset.deleted_at !== null) throw new AppError(404, "not_found", "Dataset was not found.");
    return { dataset, tags: listTagsForDataset(db, dataset.id) };
  });

  typed.post("/api/v1/datasets", {
    schema: {
      tags: ["datasets"],
      body: createBody,
      response: { 201: z.object({ dataset: datasetSchema, tags: z.array(tagSchema) }) },
    },
  }, async (request, reply) => {
    const principal = getPrincipal(request, db);
    requireRole(principal, ["editor", "admin"]);
    const knownTags = findTagsByNames(db, request.body.tags);
    const found = new Set(knownTags.map((tag) => tag.name.toLocaleLowerCase("en-US")));
    const unknown = request.body.tags.filter((tag) => !found.has(tag.toLocaleLowerCase("en-US")));
    if (unknown.length > 0) {
      throw new AppError(400, "validation_error", "Every dataset tag must already exist.", unknown);
    }
    const createdAt = toTimestamp(clock.now());
    let datasetId = 0;
    withTransaction(db, () => {
      const dataset = insertDataset(db, {
        name: request.body.name,
        sourceKey: request.body.source_key,
        ...(request.body.description === undefined ? {} : { description: request.body.description }),
        createdAt,
      });
      datasetId = dataset.id;
      const version = insertDatasetVersion(db, {
        datasetId: dataset.id,
        versionKey: request.body.version_key,
        metadata: request.body.metadata,
        createdAt,
      });
      setCurrentVersion(db, dataset.id, version.id, createdAt);
      for (const tag of knownTags) addDatasetTag(db, dataset.id, tag.id);
      const owner = findUserOwner(db, principal.username);
      if (owner) addDatasetOwner(db, dataset.id, owner.id);
      audit.record(db, {
        actor: principal.username,
        entityType: "dataset",
        entityId: dataset.id,
        action: "created",
        payload: { name: dataset.name, source_key: dataset.source_key },
        createdAt,
      });
    });
    const dataset = findDatasetById(db, datasetId);
    if (!dataset) throw new Error("Created dataset could not be read back.");
    return reply.code(201).send({ dataset, tags: listTagsForDataset(db, dataset.id) });
  });

  typed.patch("/api/v1/datasets/:id", {
    schema: {
      tags: ["datasets"],
      params: idParams,
      body: patchBody,
      response: { 200: z.object({ dataset: datasetSchema, tags: z.array(tagSchema) }) },
    },
  }, async (request) => {
    const principal = getPrincipal(request, db);
    requireRole(principal, ["editor", "admin"]);
    const current = findDatasetById(db, request.params.id);
    if (!current || current.deleted_at !== null) throw new AppError(404, "not_found", "Dataset was not found.");
    requireDatasetOwner(db, principal, current.id);
    const updatedAt = toTimestamp(clock.now());
    withTransaction(db, () => {
      if (!updateDatasetDescription(db, current.id, request.body.description, updatedAt)) {
        throw new AppError(404, "not_found", "Dataset was not found.");
      }
      audit.record(db, {
        actor: principal.username,
        entityType: "dataset",
        entityId: current.id,
        action: "updated",
        payload: { description: request.body.description },
        createdAt: updatedAt,
      });
    });
    const dataset = findDatasetById(db, current.id);
    if (!dataset) throw new Error("Updated dataset could not be read back.");
    return { dataset, tags: listTagsForDataset(db, dataset.id) };
  });

  typed.delete("/api/v1/datasets/:id", {
    schema: {
      tags: ["datasets"],
      params: idParams,
      response: { 200: z.object({ deleted: z.literal(true) }) },
    },
  }, async (request) => {
    const principal = getPrincipal(request, db);
    requireRole(principal, ["editor", "admin"]);
    const current = findDatasetById(db, request.params.id);
    if (!current || current.deleted_at !== null) throw new AppError(404, "not_found", "Dataset was not found.");
    requireDatasetOwner(db, principal, current.id);
    const deletedAt = toTimestamp(clock.now());
    withTransaction(db, () => {
      if (!softDeleteDataset(db, current.id, deletedAt)) throw new AppError(404, "not_found", "Dataset was not found.");
      audit.record(db, {
        actor: principal.username,
        entityType: "dataset",
        entityId: current.id,
        action: "soft_deleted",
        payload: {},
        createdAt: deletedAt,
      });
    });
    return { deleted: true as const };
  });
}
