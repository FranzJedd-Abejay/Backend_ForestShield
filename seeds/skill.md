# Skill: seeds/ (Knex Seed Data)

## Scope
Owns repeatable ForestShield development seed data.

## Mandatory Rules
- Use the existing Knex schema and fixture conventions.
- Do not seed credentials or secrets.
- Keep seed operations idempotent where practical.

## Verification
- Run `npx knex seed:run --env test`.
