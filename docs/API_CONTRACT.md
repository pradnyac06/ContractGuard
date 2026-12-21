# HTTP interface

Base path /api. Send application/json. A successful single resource is a plain object with id. Lists are JSON arrays. Successful deletion returns 204 without a body. Use the same shapes in the UI and verifier.

| Method and path | Request | Success |
|---|---|---|
| GET /health | — | 200 {"ok":true,"database":"connected"} only after DB connection |
| POST /apis | {"name":"Orders API"} | 201 {id,name} |
| GET /apis | — | 200 API list |
| DELETE /apis/:id | — | 204 with cascade |
| POST /apis/:id/versions | {"spec": <parsed JSON object>} | 201 {id,apiId,version,operations} |
| GET /apis/:id/versions | — | 200 summaries |
| POST /apis/:id/consumers | {"name":"Checkout","operations":["POST /orders"]} | 201 {id,apiId,name,operations} |
| GET /apis/:id/consumers | — | 200 consumers |
| DELETE /apis/:id/consumers/:consumerId | — | 204 |
| POST /apis/:id/reports | {"baselineId":"…","candidateId":"…"} | 201 full report |
| GET /apis/:id/reports | — | 200 newest first, enough fields to identify and open |
| GET /apis/:id/reports/:reportId | — | 200 saved full report |

The full report includes id, apiId, createdAt, baselineId, candidateId, baselineVersion, candidateVersion, registeredCount, verdict ("PASS" or "BLOCK"), counts, findings and impacted. Counts has integer breaking and additive. Findings are objects with code, severity ("breaking" or "additive"), operation, field (for example response.total or request.warehouse, use empty string if none), before, after, and fix. Use null for the absent side. Impacted holds only affected clients as {id,name,operations} where operations contains the distinct affected operations. Compute reasons by joining these to the breaking findings. Keep report JSON the download format.

Error shape is {"error":{"code":"INVALID_SPEC","message":"Explain how to fix it","path":"optional field path"}}. Return 400 for malformed identifiers, malformed JSON and invalid basic form values, 404 for valid missing records, 409 for duplicates, 413 for oversized inputs, 422 for invalid or unsupported OpenAPI, unknown subscriptions, equal versions or cross-API comparisons. Give a safe generic 500 for unexpected errors. Do not expose stack traces or MongoDB errors.
