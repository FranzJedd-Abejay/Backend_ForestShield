/**
 * @file tests/unit/stateMachine.test.js
 * @framework Jest + Supertest
 * @layer Test
 * @description Verifies allowed incident status transitions and their status-history persistence.
 * @signature Jest describe()/test()/expect()
 * @relationships
 *   - `../helpers`: Provides shared test helpers and fixtures.
 *   - `../../src/config/database`: Provides the shared knex database instance.
 *   - `../../src/repositories/incident.repository`: Provides normalized incident reads.
 *   - `../../src/repositories/statusHistory.repository`: Provides knex persistence operations for statushistory data.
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
const incidentRepository = require('../../src/repositories/incident.repository'); // Provides normalized incident reads.
const statusHistoryRepository = require('../../src/repositories/statusHistory.repository'); // Provides knex persistence operations for statushistory data.

describe('Incident state machine transactions', () => {
  test('transitions SUBMITTED to UNDER_REVIEW and appends history', async () => {
    const created = await createIncident(fixtures().tokens.reporter);
    const incidentId = created.body.data.incident.id;
    const response = await transitionIncident(incidentId, fixtures().tokens.admin, 'UNDER_REVIEW');

    expect(response.status).toBe(200);
    expect(response.body.data.incident.status).toBe('UNDER_REVIEW');
    const history = await statusHistoryRepository.listByIncidentId(incidentId);
    expect(history).toHaveLength(2);
    expect(history[1].from_status).toBe('SUBMITTED');
    expect(history[1].to_status).toBe('UNDER_REVIEW');
  });

  test('rejects the illegal SUBMITTED to RESOLVED transition', async () => {
    const created = await createIncident(fixtures().tokens.reporter);
    const response = await transitionIncident(
      created.body.data.incident.id,
      fixtures().tokens.admin,
      'RESOLVED',
    );

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INVALID_TRANSITION');
  });

  test('does not allow a reporter to withdraw an incident under review', async () => {
    const created = await createIncident(fixtures().tokens.reporter);
    const incidentId = created.body.data.incident.id;
    const transitioned = await transitionIncident(incidentId, fixtures().tokens.admin, 'UNDER_REVIEW');
    expect(transitioned.status).toBe(200);

    const response = await request(app)
      .delete(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${fixtures().tokens.reporter}`);

    expect(response.status).toBe(409);
  });

  test('rolls back the status update if status history insertion fails', async () => {
    const created = await createIncident(fixtures().tokens.reporter);
    const incidentId = created.body.data.incident.id;
    const appendSpy = jest.spyOn(statusHistoryRepository, 'append')
      .mockRejectedValueOnce(new Error('forced audit insert failure'));
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const response = await transitionIncident(
        incidentId,
        fixtures().tokens.admin,
        'UNDER_REVIEW',
      );
      expect(response.status).toBe(500);
      const incident = await incidentRepository.findById(incidentId);
      const history = await statusHistoryRepository.listByIncidentId(incidentId);
      expect(incident.status).toBe('SUBMITTED');
      expect(history).toHaveLength(1);
      expect(history[0].to_status).toBe('SUBMITTED');
    } finally {
      appendSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });
});
