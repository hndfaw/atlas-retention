# API conventions

All routes are under `/api/v1`. JSON responses use snake case for multiword fields.

## Errors

An error response has this shape:

```json
{
  "error": {
    "code": "validation_error",
    "message": "The request is not valid.",
    "details": []
  }
}
```

Use `400` for validation errors, `401` when the user header is missing or unknown, `403` for a known user without permission, `404` for a missing resource, and `409` for a conflicting write. Unknown tag names in a resource that requires existing tags return `400` with code `validation_error`. Error responses must not expose SQL or stack traces.

## Authentication

Requests that act as a user include `x-atlas-user`. The value must match a row in `users`. Roles are `admin`, `editor`, and `viewer`.

## Cursor lists

List routes use an opaque base64url cursor. `limit` is optional and defaults to 20. The supported range is 1 to 100. Results are ordered by increasing numeric `id`. A response has this shape:

```json
{
  "items": [],
  "next_cursor": null
}
```

The cursor names the last returned id. A later page starts after that id. A malformed cursor returns `400` using the standard error shape. Do not expose page numbers or offsets on cursor list routes.

## Existing routes

- `GET /health` returns `{ "status": "ok" }`.
- `GET /api/v1/datasets` lists datasets with `limit` and `cursor` query parameters.
- `GET /api/v1/datasets/:id` returns one dataset or `404`.
- `GET /api/v1/tags` lists tags with cursor pagination.
- `GET /api/v1/owners` lists owners with cursor pagination.
- `GET /api/v1/ingest-runs` is a legacy endpoint that uses `page` and `limit` offset pagination.
- `GET /api/v1/exports/v1.csv` is a deprecated CSV endpoint and remains for compatibility.

Dataset mutation endpoints require an editor or admin. Dataset owner checks use the current ownership helpers. Viewer requests may read visible metadata but may not start ingest or change data.
