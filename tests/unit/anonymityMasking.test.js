'use strict';

const {
  request,
  app,
  fixtures,
  createIncident,
  transitionIncident,
} = require('../helpers');

describe('Anonymous incident identity masking', () => {
  test('masks reporter identity when assigned FIELD_PERSONNEL views an anonymous report', async () => {
    const created = await createIncident(fixtures().tokens.reporter, { is_anonymous: true });
    const incidentId = created.body.data.incident.id;
    await transitionIncident(incidentId, fixtures().tokens.admin, 'UNDER_REVIEW');
    await request(app)
      .post(`/api/incidents/${incidentId}/assignments`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`)
      .send({ field_personnel_id: fixtures().users.field.id })
      .expect(201);

    const response = await request(app)
      .get(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.field}`);

    expect(response.status).toBe(200);
    expect(response.body.data.incident.is_anonymous).toBe(true);
    expect(response.body.data.incident.reporter_id).toBeNull();
    expect(response.body.data.incident.reporter).toBeNull();

    const history = await request(app)
      .get(`/api/incidents/${incidentId}/history`)
      .set('Authorization', `Bearer ${fixtures().tokens.field}`);
    expect(history.status).toBe(200);
    expect(history.body.data[0].changed_by).toBeNull();

    const adminView = await request(app)
      .get(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.admin}`);
    expect(adminView.body.data.incident.reporter_id).toBe(fixtures().users.reporter.id);
  });
});
