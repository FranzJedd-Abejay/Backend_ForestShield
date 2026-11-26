'use strict';

const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const env = require('../src/config/env');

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
