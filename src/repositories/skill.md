# Skill: repositories/ (Knex Data Access)

## Scope
Owns focused Knex query and persistence helpers used by services.

## Mandatory Rules
- Accept plain values and return plain query results.
- Do not pass Express request or response objects.
- Keep joins and mutations explicit and transactional work in services.

## Verification
- Run Jest integration tests against the configured test database.
