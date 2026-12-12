/**
 * @file tests/integration/dashboard.test.js
 * @framework Jest + Supertest
 * @layer Test
 * @description Exercises the dashboard summary endpoint and its role-protected response through the API.
 * @signature Jest describe()/test() / Supertest request(app)
 * @relationships
 *   - `../helpers`: Provides shared test helpers and fixtures.
 */

'use strict';


// 3. Internal Project Modules (Layer Relationships)
const { request, app, fixtures } = require('../helpers'); // Provides shared test helpers and fixtures.

describe('Dashboard analytics API', () => {
  test('allows ADMIN and rejects REPORTER', async () => {
    const adminResponse = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`);
    const reporterResponse = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`);

    expect(adminResponse.status).toBe(200);
    expect(adminResponse.body.data).toEqual(expect.objectContaining({
      byStatus: expect.any(Array),
      byCategory: expect.any(Array),
      bySeverity: expect.any(Array),
      byMonth: expect.any(Array),
      byMunicipality: expect.any(Array),
    }));
    expect(reporterResponse.status).toBe(403);
  });
});
