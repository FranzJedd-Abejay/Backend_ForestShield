# Skill: config/ (ForestShield Configuration)

## Scope
Owns validated environment and shared Knex database configuration.

## Mandatory Rules
- Read environment variables through `env.js`.
- Keep secrets out of source files and provide placeholders in `.env.example`.
- Export reusable configuration only; do not execute domain queries.

## Verification
- Run configuration and integration tests with `npm test`.
