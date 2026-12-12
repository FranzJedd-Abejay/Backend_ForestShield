# Skill: services/ (ForestShield Domain Business Logic)

## Scope
Governs all core domain workflows, Knex.js database operations, transactional consistency, and storage interactions inside `Backend_Forestshield/services/`.

## Owned Files & Responsibilities
- `auth.service.js` — Password hashing/verification, access + refresh token generation, refresh token persistence/rotation/revocation in `refresh_tokens`.
- `user.service.js` — User CRUD, role management, and profile queries against `users`.
- `incident.service.js` — Incident creation, filtering/pagination, lifecycle transitions in `incidents`, and mandatory audit logging into `status_history`.
- `photo.service.js` — Metadata persistence in `incident_photos` and coordination with `storage.service.js` for incident evidence photos.
- `storage.service.js` — Low-level file storage adapter (local/object storage save, URL resolution, and cleanup on rollback/deletion).
- `assignment.service.js` — Assigning and reassigning responders to `incidents` via `assignments`, validating user eligibility and incident state.
- `fieldUpdate.service.js` — Recording responder field updates in `field_updates` tied to active `incidents`/`assignments`.
- `dashboard.service.js` — Read-only aggregate queries (incident counts by status/severity, response metrics, active assignments) for ForestShield dashboards.

## Mandatory Rules
- **Framework-Agnostic Signatures:** Service functions accept plain JavaScript primitives/DTOs and return plain objects or throw typed errors; never pass Express `req` or `res` into `services/`.
- **Transactional State Changes:**
  - Any update to `incidents.status` in `incident.service.js` MUST execute inside a `knex.transaction(...)` that atomically updates `incidents` and inserts a row into `status_history`.
  - Any photo upload in `photo.service.js` MUST clean up stored files via `storage.service.js` if the `incident_photos` database insert fails.
  - Refresh token rotation in `auth.service.js` MUST invalidate the consumed token and issue the replacement atomically in `refresh_tokens`.
- **Least-Privilege Data Exposure:** Never return password hashes or raw refresh token secrets from `user.service.js` or `auth.service.js`.

## Verification
- Every service file must have corresponding Jest tests verifying happy paths, validation/not-found errors, and transaction rollback behavior (`coverage/lcov-report/services/`).