# Skill: docs/ (OpenAPI & Postman Contract Governance)

## Scope
Governs API documentation and executable API test collections in `Backend_Forestshield/docs/` for `Backend_Forestshield` only.

## Owned Files
- `openapi.yaml` — Authoritative OpenAPI specification defining all ForestShield endpoints, Bearer JWT security schemes, request schemas, multipart photo upload schemas, and response/error codes.
- `ForestShield.postman_collection.json` — Synchronized Postman collection with folders matching ForestShield domains (Auth, Users, Incidents, Photos, Assignments, Field Updates, Dashboard) and collection variables (`baseUrl`, access/refresh tokens).

## Mandatory Rules
- **Single Source of Truth:** Whenever a route path, HTTP method, query filter, request body field, RBAC role requirement, or response schema changes in `Backend_Forestshield`, update both `openapi.yaml` and `ForestShield.postman_collection.json` in the same task.
- **Schema Completeness:** Document all `2xx`, `400` (validation), `401` (unauthenticated), `403` (forbidden role), `404` (not found), and `429` (rate-limited) responses accurately.
- **No Live Secrets:** Use Postman variables (e.g., `{{baseUrl}}`, `{{accessToken}}`) in `ForestShield.postman_collection.json`; never embed real tokens, passwords, or private hosts.