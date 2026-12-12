# Skill: routes/ (Express Route Composition)

## Scope
Owns Express route definitions and middleware/controller composition.

## Mandatory Rules
- Compose `rateLimiter`, JWT authentication, RBAC authorization, upload validation, request validation, and controller in that order.
- Keep route handlers thin.
- Keep OpenAPI and Postman contracts synchronized for route changes.

## Verification
- Run route integration tests and contract smoke checks.
