/**
 * @file tests/integration/fieldUpdates.test.js
 * @framework Jest + Supertest
 * @layer Test
 * @description Exercises field-update API behavior, including persistence and authorization, against the test database.
 * @signature Jest describe()/test() / Supertest request(app)
 * @relationships
 *   - `../helpers`: Provides shared test helpers and fixtures.
 *   - `../../src/config/database`: Provides the shared knex database instance.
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

describe('Field update API', () => {
  test('allows an assigned monitor to post an update and rejects an unassigned monitor', async () => {
    const incident = await createIncident(fixtures().tokens.reporter);
    const incidentId = incident.body.data.incident.id;
    await transitionIncident(incidentId, fixtures().tokens.admin, 'UNDER_REVIEW');
    const assignment = await request(app)
      .post(`/api/incidents/${incidentId}/assignments`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ field_personnel_id: fixtures().users.field.id });
    expect(assignment.status).toBe(201);

    const accepted = await request(app)
      .post(`/api/incidents/${incidentId}/updates`)
      .set('Authorization', `Bearer ${fixtures().tokens.field}`)
      .send({ update_type: 'OBSERVATION', notes: 'The site has been inspected.' });
    expect(accepted.status).toBe(201);
    expect(accepted.body.data.update.assignment_id).toBe(assignment.body.data.assignment.id);
    const updateId = accepted.body.data.update.id;

    const reporterView = await request(app)
      .get(`/api/incidents/${incidentId}/updates`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`);
    const assignedView = await request(app)
      .get(`/api/incidents/${incidentId}/updates`)
      .set('Authorization', `Bearer ${fixtures().tokens.field}`);
    const adminView = await request(app)
      .get(`/api/incidents/${incidentId}/updates`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`);
    expect(reporterView.status).toBe(200);
    expect(reporterView.body.data).toHaveLength(1);
    expect(assignedView.status).toBe(200);
    expect(adminView.status).toBe(200);

    const edited = await request(app)
      .patch(`/api/incidents/${incidentId}/updates/${updateId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.field}`)
      .send({ notes: 'Updated field observation.' });
    expect(edited.status).toBe(200);
    expect(edited.body.data.update.notes).toBe('Updated field observation.');

    await database('field_updates')
      .where({ id: updateId })
      .update({ created_at: new Date(Date.now() - 31 * 60 * 1000) });
    const expired = await request(app)
      .patch(`/api/incidents/${incidentId}/updates/${updateId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.field}`)
      .send({ notes: 'Outside the edit window.' });
    expect(expired.status).toBe(403);
    expect(expired.body.error.code).toBe('EDIT_WINDOW_EXPIRED');

    const wrongAuthor = await request(app)
      .patch(`/api/incidents/${incidentId}/updates/${updateId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.fieldTwo}`)
      .send({ notes: 'A different monitor cannot edit this.' });
    expect(wrongAuthor.status).toBe(403);

    const rejected = await request(app)
      .post(`/api/incidents/${incidentId}/updates`)
      .set('Authorization', `Bearer ${fixtures().tokens.fieldTwo}`)
      .send({ update_type: 'ACTION_TAKEN', notes: 'Not assigned to this incident.' });
    expect(rejected.status).toBe(403);
    expect(rejected.body.error.code).toBe('NOT_ASSIGNED');

    const reporterCannotPost = await request(app)
      .post(`/api/incidents/${incidentId}/updates`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`)
      .send({ update_type: 'OBSERVATION', notes: 'Reporter cannot author updates.' });
    expect(reporterCannotPost.status).toBe(403);
    expect(reporterCannotPost.body.error.code).toBe('NOT_ASSIGNED');

    const removed = await request(app)
      .delete(`/api/incidents/${incidentId}/updates/${updateId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`);
    expect(removed.status).toBe(200);
  });
});
