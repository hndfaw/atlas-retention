# HTTP API

The API is fictional and intended for local evaluation. Routes are under /api/v1 except for /health.

## Authentication

Send the username in the x-atlas-user request header. The username must exist in users. Roles are admin, editor and viewer. Requests without a known user receive 401.

## Responses and errors

Successful reads return JSON. Creation routes return 201. A malformed body, query or cursor returns 400. The error response shape is:

```json
{
  "error": {
    "code": "validation_error",
    "message": "The request is not valid.",
    "details": []
  }
}
```

The API uses 401 for missing or unknown users, 403 for a role or ownership denial, 404 for a missing resource, and 409 for a unique-value conflict. Error details are an array and may be empty.

## Routes

| Method | Path | Notes |
|---|---|---|
| GET | /health | Process health |
| GET | /api/v1/datasets | Cursor page of active datasets |
| POST | /api/v1/datasets | Create a dataset and its first version |
| GET | /api/v1/datasets/:id | Read an active dataset and its tags |
| PATCH | /api/v1/datasets/:id | Update an owned dataset description |
| DELETE | /api/v1/datasets/:id | Soft-delete an owned dataset |
| GET | /api/v1/tags | Cursor page of tags |
| GET | /api/v1/owners | Cursor page of users and groups |
| GET | /api/v1/ingest-runs | Page-number list of ingest runs |
| POST | /api/v1/ingest-runs | Start an ingest run |
| GET | /api/v1/exports/v1.csv | Deprecated CSV export |

Dataset creation requires existing tags. The API does not create tags implicitly.

## Pagination

Dataset, tag and owner lists accept limit and cursor. The default limit is 20 and the maximum is 100. Results are ordered by ascending id. next_cursor is either an opaque Base64URL token or null. Pass the token unchanged to request the next page. Invalid cursors return 400.

Retention-policy pages use the same ordering and limits. The first page fixes the highest policy id for that traversal. Policies created after that page are returned only by a new traversal, so inserts between requests do not change the pages already in progress.

The ingest-run list keeps its older page and limit parameters and returns page, limit and total. It is retained for compatibility.
