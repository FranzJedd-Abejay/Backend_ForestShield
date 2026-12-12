/**
 * @file tests/helpers.js
 * @framework Jest + Supertest
 * @layer Test
 * @description Provides shared Supertest application access and reusable test fixtures.
 * @signature Supertest request(app) / shared test fixtures
 * @relationships
 *   - `jsonwebtoken`: Signs and verifies jwt access tokens.
 *   - `supertest`: Issues http requests to the application in tests.
 *   - `../src/app`: Provides the configured express application.
 *   - `../src/config/env`: Provides validated runtime environment configuration.
 */

'use strict';


// 2. Third-Party Packages (Express / Knex / Security)
const jwt = require('jsonwebtoken'); // Signs and verifies jwt access tokens.
const request = require('supertest'); // Issues http requests to the application in tests.

// 3. Internal Project Modules (Layer Relationships)
const app = require('../src/app'); // Provides the configured express application.
const env = require('../src/config/env'); // Provides validated runtime environment configuration.

function fixtures() {
  return global.testFixtures;
}

function bearer(token) {
  return `Bearer ${token}`;
}

function accessToken(user, expiresIn = '15m') {
  return jwt.sign(
    { sub: user.id, role: user.role },
    env.JWT_ACCESS_SECRET,
    { algorithm: 'HS256', expiresIn },
  );
}

async function createIncident(token, overrides = {}) {
  const response = await request(app)
    .post('/api/incidents')
    .set('Authorization', bearer(token))
    .send({
      title: 'Illegal tree cutting near reserve',
      description: 'Several mature trees have been cut near the northern boundary.',
      category: 'TREE_CUTTING',
      ...overrides,
    });
  return response;
}

async function transitionIncident(incidentId, token, status, fields = {}) {
  return request(app)
    .patch(`/api/incidents/${incidentId}/status`)
    .set('Authorization', bearer(token))
    .send({ status, ...fields });
}

module.exports = {
  request,
  app,
  fixtures,
  bearer,
  accessToken,
  createIncident,
  transitionIncident,
};
