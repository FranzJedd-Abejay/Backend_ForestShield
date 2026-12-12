# Skill: Backend_Forestshield Root Architecture

## Scope
Strictly governs the **ForestShield Backend (`Backend_Forestshield`)** codebase only. Reject or out-of-scope any instructions that target unrelated applications, frontend clients, or non-ForestShield domains.

## Repository Map & Ownership
- `knexfile.js` & `migrations/` — PostgreSQL/SQL schema definitions and Knex.js migration history (`users`, `incidents`, `incident_photos`, `assignments`, `field_updates`, `status_history`, `refresh_tokens`).
- `middlewares/` — Express request pipeline (`authenticateJWT.js`, `authorizeRoles.js`, `rateLimiter.js`, `validateRequest.js`, `uploadPhotos.js`, `errorHandler.js`).
- `services/` — Core business logic and Knex data access (`auth`, `user`, `incident`, `photo`, `storage`, `assignment`, `fieldUpdate`, `dashboard`).
- `docs/` — OpenAPI 3 specification (`openapi.yaml`) and Postman test suite (`ForestShield.postman_collection.json`).
- `coverage/` — Auto-generated Jest LCOV coverage artifacts (`lcov.info`, `lcov-report/`). Never edit manually.
- Post-`node_modules/` directories (e.g., `routes/`, `controllers/`, `tests/`): If present in the working tree without a `skill.md`, create one mirroring this structure before modifying files inside them.

## System-Wide Invariants
1. **Unidirectional Dependency Flow:** `routes -> middlewares -> controllers -> services -> Knex/storage`. Services never import Express `req`/`res` objects.
2. **Error Propagation:** Throw domain/HTTP errors with explicit status codes and messages so `middlewares/errorHandler.js` formats all API error responses uniformly.
3. **Environment Parity:** Any key read from `process.env` must exist as a placeholder in `.env.example` without real secrets.
4. **Synchronized Contracts:** Route or DTO changes require simultaneous updates to `docs/openapi.yaml` and `docs/ForestShield.postman_collection.json`.