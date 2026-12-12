# Skill: validators/ (Request Validation)

## Scope
Owns express-validator rule sets for ForestShield endpoints.

## Mandatory Rules
- Validate params, query, body, and multipart metadata only.
- Return validation rules for `validateRequest.js` to aggregate.
- Do not perform database lookups or business transitions.

## Verification
- Run integration tests covering valid and invalid request payloads.
