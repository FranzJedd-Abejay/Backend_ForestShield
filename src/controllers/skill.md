# Skill: controllers/ (Express HTTP Adapters)

## Scope
Owns thin Express request handlers that delegate work to services.

## Mandatory Rules
- Read request values and call service functions.
- Catch or forward errors to `next(error)` for centralized handling.
- Do not execute SQL or contain transaction/storage logic.

## Verification
- Run integration tests for every modified controller route.
