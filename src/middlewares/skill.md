# Skill: middlewares/ (Security, Validation & Error Handling)

## Scope
Governs HTTP request interception, authentication, authorization, rate limiting, file uploads, payload validation, and centralized error responses in `Backend_Forestshield/middlewares/`.

## Owned Files
- `authenticateJWT.js` — Verifies Bearer JWT access tokens and attaches decoded user identity/role context to `req.user`.
- `authorizeRoles.js` — Enforces role-based access control (RBAC) against `req.user.role` for protected ForestShield endpoints.
- `rateLimiter.js` — Throttles abusive traffic (especially auth, incident creation, and photo upload endpoints).
- `validateRequest.js` — Validates `req.body`, `req.params`, and `req.query` before controller/service execution.
- `uploadPhotos.js` — Handles multipart form-data image uploads, enforcing allowed MIME types, file size caps, and file count limits before passing files to `photo.service.js` / `storage.service.js`.
- `errorHandler.js` — Terminal Express error-handling middleware `(err, req, res, next)` formatting consistent JSON error payloads and HTTP status codes.

## Mandatory Rules
- **Execution Order:** Protected endpoints must compose middlewares in strict order: `rateLimiter` -> `authenticateJWT` -> `authorizeRoles(...)` -> `uploadPhotos` (if multipart) -> `validateRequest` -> controller.
- **Zero Business Queries:** Middlewares must not contain complex domain workflows or multi-table Knex transactions; delegate user/token lookups to `auth.service.js` or `user.service.js`.
- **Safe Upload Handling:** `uploadPhotos.js` must reject non-image MIME types and oversized payloads early with `400`/`413` errors forwarded to `next(err)` rather than writing unvalidated files to disk or cloud storage.
- **No Secret Leakage:** `errorHandler.js` must strip stack traces and internal SQL errors in production responses while preserving actionable validation details for `4xx` errors.

## Verification
- Maintain branch coverage in `coverage/lcov-report/middlewares/` via Jest tests covering valid requests, missing/expired JWTs, unauthorized roles, malformed payloads, and invalid file uploads.