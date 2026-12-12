/**
 * @file tests/integration/assignments.test.js
 * @framework Jest + Supertest
 * @layer Test
 * @description Exercises assignment API behavior, including authorization and persistence, against the test database.
 * @signature Jest describe()/test() / Supertest request(app)
 * @relationships
 *   - `../helpers`: Provides shared test helpers and fixtures.
 *   - `../../src/config/database`: Provides the shared knex database instance.
 *   - `../../src/repositories/statusHistory.repository`: Provides normalized status-history reads.
 */

'use strict';


// 3. Internal Project Modules (Layer Relationships)
const {
  request,
  app,
  fixtures,
  createIncident,
  transitionIncident,
} = require('../helpers'); // Provides shared test helpers and fixtures.
const database = require('../../src/config/database'); // Provides the shared knex database instance.
const statusHistoryRepository = require('../../src/repositories/statusHistory.repository'); // Provides normalized status-history reads.

describe('Personnel assignment API', () => {
  test('assigns active field personnel atomically and rejects a reporter assignee', async () => {
    const incident = await createIncident(fixtures().tokens.reporter);
    const incidentId = incident.body.data.incident.id;
    const review = await transitionIncident(incidentId, fixtures().tokens.admin, 'UNDER_REVIEW');
    expect(review.status).toBe(200);

    const assigned = await request(app)
      .post(`/api/incidents/${incidentId}/assignments`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({
        field_personnel_id: fixtures().users.field.id,
        instructions: 'Inspect the affected area.',
      });
    expect(assigned.status).toBe(201);
    expect(assigned.body.data.incident.status).toBe('ASSIGNED');
    expect(assigned.body.data.assignment.is_active).toBe(true);

    const rejected = await request(app)
      .post(`/api/incidents/${incidentId}/assignments`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ field_personnel_id: fixtures().users.reporter.id });
    expect(rejected.status).toBe(400);
    expect(rejected.body.error.code).toBe('INVALID_ASSIGNEE');

    const activeAssignments = await database('assignments')
      .where({ incident_id: incidentId, is_active: true });
    const history = await statusHistoryRepository.listByIncidentId(incidentId);
    expect(activeAssignments).toHaveLength(1);
    expect(history.at(-1).to_status).toBe('ASSIGNED');
  });

  test('lists assignments to administrators and the assigned monitor, and updates an assignment', async () => {
    const incident = await createIncident(fixtures().tokens.reporter);
    const incidentId = incident.body.data.incident.id;
    await transitionIncident(incidentId, fixtures().tokens.admin, 'UNDER_REVIEW');
    const created = await request(app)
      .post(`/api/incidents/${incidentId}/assignments`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ field_personnel_id: fixtures().users.field.id });
    const assignmentId = created.body.data.assignment.id;

    const adminList = await request(app)
      .get(`/api/incidents/${incidentId}/assignments`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`);
    const fieldList = await request(app)
      .get(`/api/incidents/${incidentId}/assignments`)
      .set('Authorization', `Bearer ${fixtures().tokens.field}`);
    expect(adminList.status).toBe(200);
    expect(fieldList.status).toBe(200);
    expect(fieldList.body.data).toHaveLength(1);

    const updated = await request(app)
      .patch(`/api/incidents/${incidentId}/assignments/${assignmentId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ instructions: 'Updated instructions.', due_date: '2026-12-01' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.assignment.instructions).toBe('Updated instructions.');
    expect(updated.body.data.assignment.due_date).toMatch(/2026-12-01/);

    const deactivated = await request(app)
      .patch(`/api/incidents/${incidentId}/assignments/${assignmentId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ is_active: false });
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.data.assignment.is_active).toBe(false);
    const reactivated = await request(app)
      .patch(`/api/incidents/${incidentId}/assignments/${assignmentId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ is_active: true });
    expect(reactivated.status).toBe(400);
  });

  test('does not assign an incident before it enters review', async () => {
    const incident = await createIncident(fixtures().tokens.reporter);
    const response = await request(app)
      .post(`/api/incidents/${incident.body.data.incident.id}/assignments`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ field_personnel_id: fixtures().users.field.id });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INVALID_TRANSITION');
  });
});
