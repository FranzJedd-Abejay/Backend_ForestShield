# Skill: src/ (Express Application Source)

## Scope
Contains the ForestShield Express.js application and its CommonJS source modules.

## Mandatory Rules
- Keep Express routing, middleware composition, controllers, services, repositories, and configuration in their owning folders.
- Use explicit CommonJS `require(...)` imports and preserve framework-owned boundaries.
- Do not place database transactions or storage orchestration outside `services/`.
- Forward controller and middleware errors through the shared error pipeline.

## Verification
- Run the Jest suite and start the application with `npm start`.
