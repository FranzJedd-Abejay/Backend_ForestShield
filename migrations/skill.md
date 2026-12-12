# Skill: migrations/ (Knex.js Schema Management)

## Scope
Governs database schema evolution for `Backend_Forestshield` using `knexfile.js` and timestamped migration files in `migrations/`.

## Existing Schema Baseline (Immutable)
1. `202610210001_create_users.js` — Core user accounts, credentials, and RBAC roles.
2. `202610210002_create_incidents.js` — Forestry/environmental incident records, severity/status fields, and reporter references.
3. `202610210003_create_incident_photos.js` — Photo attachments linked to `incidents` and storage keys.
4. `202610210004_create_assignments.js` — Responder/team assignments linked to `incidents` and `users`.
5. `202610210005_create_field_updates.js` — Field progress reports linked to `incidents`/`assignments` and `users`.
6. `202610210006_create_status_history.js` — Immutable audit log of incident status transitions and actors.
7. `202610210007_create_refresh_tokens.js` — Persisted JWT refresh tokens for rotation and revocation.

## Mandatory Rules
- **Append-Only Migrations:** Never modify or delete `202610210001` through `202610210007`. Create new migrations using `YYYYMMDDHHMM_<action>_<table>.js`.
- **Reversibility:** Every migration must implement both `exports.up` and `exports.down` cleanly without leaving orphaned foreign keys or enums.
- **Referential Integrity:** Explicitly define foreign key constraints (`references`, `inTable`, `onDelete`) matching parent tables (`users`, `incidents`, `assignments`) and index frequently queried foreign keys and status columns.
- **Timestamps:** Maintain consistent `created_at` / `updated_at` conventions across tables.

## Verification
- Run `npx knex migrate:latest --env test` and `npx knex migrate:rollback --env test` to prove forward and backward compatibility.