/**
 * @file tests/integration/users.test.js
 * @framework Jest + Supertest
 * @layer Test
 * @description Exercises user-management endpoints and their authorization and validation behavior through the API.
 * @signature Jest describe()/test() / Supertest request(app)
 * @relationships
 *   - `../helpers`: Provides shared test helpers and fixtures.
 */

'use strict';


// 3. Internal Project Modules (Layer Relationships)
const { request, app, fixtures } = require('../helpers'); // Provides shared test helpers and fixtures.

describe('User management API', () => {
  test('rejects FIELD_PERSONNEL access to the user directory', async () => {
    const response = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${fixtures().tokens.field}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  test('allows ADMIN to create a FIELD_PERSONNEL user', async () => {
    const response = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({
        full_name: 'New Field Monitor',
        email: 'new.monitor@forestshield.test',
        password: 'MonitorPass123',
        role: 'FIELD_PERSONNEL',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('FIELD_PERSONNEL');
    expect(response.body.data.user).not.toHaveProperty('password_hash');
  });

  test('deactivates a user and prevents subsequent login', async () => {
    const created = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({
        full_name: 'Deactivation Target',
        email: 'deactivation.target@forestshield.test',
        password: 'MonitorPass123',
        role: 'FIELD_PERSONNEL',
      });
    expect(created.status).toBe(201);

    const removed = await request(app)
      .delete(`/api/users/${created.body.data.user.id}`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`);
    expect(removed.status).toBe(200);
    expect(removed.body.data.user.is_active).toBe(false);

    const login = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'deactivation.target@forestshield.test',
        password: 'MonitorPass123',
      });
    expect(login.status).toBe(401);
  });

  test('lists, retrieves, and updates users as ADMIN', async () => {
    const listed = await request(app)
      .get('/api/users?role=FIELD_PERSONNEL&is_active=true&q=qa&page=1&limit=1')
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`);
    expect(listed.status).toBe(200);
    expect(listed.body.data).toHaveLength(1);
    expect(listed.body.meta.total).toBe(2);

    const retrieved = await request(app)
      .get(`/api/users/${fixtures().users.field.id}`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`);
    expect(retrieved.status).toBe(200);
    expect(retrieved.body.data.user.id).toBe(fixtures().users.field.id);

    const updated = await request(app)
      .patch(`/api/users/${fixtures().users.field.id}`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({
        full_name: 'Updated QA Monitor',
        email: 'UPDATED.FIELD@forestshield.test',
        phone: '+1234567890',
        role: 'FIELD_PERSONNEL',
        is_active: false,
        password: 'UpdatedMonitor123',
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data.user.full_name).toBe('Updated QA Monitor');
    expect(updated.body.data.user.email).toBe('updated.field@forestshield.test');
    expect(updated.body.data.user.is_active).toBe(false);
    expect(updated.body.data.user).not.toHaveProperty('password_hash');
  });

  test('rejects duplicate administrative user email addresses', async () => {
    const response = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({
        full_name: 'Duplicate User',
        email: fixtures().users.field.email,
        password: 'MonitorPass123',
        role: 'FIELD_PERSONNEL',
      });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_TAKEN');
  });
});
