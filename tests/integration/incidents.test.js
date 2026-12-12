/**
 * @file tests/integration/incidents.test.js
 * @framework Jest + Supertest
 * @layer Test
 * @description Exercises incident API behavior, validation, and persistence against the test database.
 * @signature Jest describe()/test() / Supertest request(app)
 * @relationships
 *   - `../helpers`: Provides shared test helpers and fixtures.
 *   - `../../src/repositories/statusHistory.repository`: Provides normalized status-history reads.
 */

'use strict';


// 3. Internal Project Modules (Layer Relationships)
const {
  request,
  app,
  fixtures,
  createIncident,
} = require('../helpers'); // Provides shared test helpers and fixtures.
const statusHistoryRepository = require('../../src/repositories/statusHistory.repository'); // Provides normalized status-history reads.

describe('Incident API and RBAC', () => {
  test('submits a report with SUBMITTED status, reference number, and initial history', async () => {
    const response = await createIncident(fixtures().tokens.reporter);

    expect(response.status).toBe(201);
    expect(response.body.data.incident.status).toBe('SUBMITTED');
    expect(response.body.data.incident.reference_no).toMatch(/^FS-\d{4}-\d{6}$/);
    const history = await statusHistoryRepository.listByIncidentId(response.body.data.incident.id);
    expect(history).toHaveLength(1);
    expect(history[0].from_status).toBeNull();
    expect(history[0].to_status).toBe('SUBMITTED');
  });

  test('returns field-level details for an invalid report', async () => {
    const response = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`)
      .send({ title: '', category: 'INVALID' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'title' }),
      expect.objectContaining({ field: 'description' }),
      expect.objectContaining({ field: 'category' }),
    ]));
  });

  test('does not allow FIELD_PERSONNEL to submit a report', async () => {
    const response = await createIncident(fixtures().tokens.field);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  test('limits a REPORTER incident list to their own reports', async () => {
    const owned = await createIncident(fixtures().tokens.reporter);
    const other = await createIncident(fixtures().tokens.reporterTwo, {
      title: 'Second reporter incident',
      category: 'WASTE_DUMPING',
    });
    const response = await request(app)
      .get('/api/incidents')
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`);

    expect(response.status).toBe(200);
    expect(response.body.data.map((incident) => incident.id)).toContain(owned.body.data.incident.id);
    expect(response.body.data.map((incident) => incident.id)).not.toContain(other.body.data.incident.id);
  });

  test('returns filtered paginated results and a numeric total to ADMIN', async () => {
    await createIncident(fixtures().tokens.reporter, { title: 'Tree case one' });
    await createIncident(fixtures().tokens.reporterTwo, { title: 'Tree case two' });
    await createIncident(fixtures().tokens.reporter, {
      title: 'Waste case',
      category: 'WASTE_DUMPING',
    });
    const response = await request(app)
      .get('/api/incidents?status=SUBMITTED&category=TREE_CUTTING&page=1&limit=1')
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.meta).toEqual({ page: 1, limit: 1, total: 2 });
  });

  test('returns 403 when one reporter requests another reporter incident', async () => {
    const created = await createIncident(fixtures().tokens.reporterTwo);
    const response = await request(app)
      .get(`/api/incidents/${created.body.data.incident.id}`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  test('returns 404 for a valid but nonexistent incident UUID', async () => {
    const response = await request(app)
      .get('/api/incidents/99000000-0000-4000-8000-000000000001')
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`);

    expect(response.status).toBe(404);
  });

  test('does not allow a REPORTER to edit the severity field', async () => {
    const created = await createIncident(fixtures().tokens.reporter);
    const response = await request(app)
      .patch(`/api/incidents/${created.body.data.incident.id}`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`)
      .send({ severity: 'HIGH' });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  test('allows ADMIN to set incident severity', async () => {
    const created = await createIncident(fixtures().tokens.reporter);
    const response = await request(app)
      .patch(`/api/incidents/${created.body.data.incident.id}`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ severity: 'HIGH' });

    expect(response.status).toBe(200);
    expect(response.body.data.incident.severity).toBe('HIGH');
  });

  test('returns chronological status history to the incident reporter', async () => {
    const created = await createIncident(fixtures().tokens.reporter);
    const response = await request(app)
      .get(`/api/incidents/${created.body.data.incident.id}/history`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].to_status).toBe('SUBMITTED');
  });

  test('allows a reporter to edit permitted fields only while the report is submitted', async () => {
    const created = await createIncident(fixtures().tokens.reporter);
    const incidentId = created.body.data.incident.id;
    const edited = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`)
      .send({ title: 'Updated report title', location_description: 'North trail' });
    expect(edited.status).toBe(200);
    expect(edited.body.data.incident.title).toBe('Updated report title');

    await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ status: 'UNDER_REVIEW' })
      .expect(200);
    const locked = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`)
      .send({ title: 'Too late' });
    expect(locked.status).toBe(409);
  });

  test('requires a rejection reason and records a valid rejection', async () => {
    const created = await createIncident(fixtures().tokens.reporter);
    const incidentId = created.body.data.incident.id;
    await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ status: 'UNDER_REVIEW' })
      .expect(200);

    const missingReason = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ status: 'REJECTED' });
    expect(missingReason.status).toBe(400);

    const rejected = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ status: 'REJECTED', rejection_reason: 'Insufficient evidence.' });
    expect(rejected.status).toBe(200);
    expect(rejected.body.data.incident.status).toBe('REJECTED');
  });

  test('requires a valid duplicate target before transitioning to DUPLICATE', async () => {
    const original = await createIncident(fixtures().tokens.reporter);
    const duplicate = await createIncident(fixtures().tokens.reporterTwo, {
      title: 'Duplicate report target',
      category: 'FALLEN_TREE',
    });
    const incidentId = original.body.data.incident.id;
    await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ status: 'UNDER_REVIEW' })
      .expect(200);

    const missingTarget = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ status: 'DUPLICATE' });
    expect(missingTarget.status).toBe(400);

    const marked = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ status: 'DUPLICATE', duplicate_of_id: duplicate.body.data.incident.id });
    expect(marked.status).toBe(200);
    expect(marked.body.data.incident.duplicate_of_id).toBe(duplicate.body.data.incident.id);
  });

  test('allows an assigned field monitor to resolve an incident with a summary', async () => {
    const created = await createIncident(fixtures().tokens.reporter);
    const incidentId = created.body.data.incident.id;
    await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ status: 'UNDER_REVIEW' })
      .expect(200);
    await request(app)
      .post(`/api/incidents/${incidentId}/assignments`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ field_personnel_id: fixtures().users.field.id })
      .expect(201);
    await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${fixtures().tokens.field}`)
      .send({ status: 'IN_PROGRESS' })
      .expect(200);

    const resolved = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .set('Authorization', `Bearer ${fixtures().tokens.field}`)
      .send({ status: 'RESOLVED', resolution_summary: 'Trees safely removed.' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.incident.status).toBe('RESOLVED');
    expect(resolved.body.data.incident.resolution_summary).toBe('Trees safely removed.');
  });

  test('allows a reporter to withdraw a submitted incident', async () => {
    const created = await createIncident(fixtures().tokens.reporter);
    const response = await request(app)
      .delete(`/api/incidents/${created.body.data.incident.id}`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`);
    expect(response.status).toBe(200);
    expect(response.body.data.incident.deleted_at).toBeTruthy();
  });
});
