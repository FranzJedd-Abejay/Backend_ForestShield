'use strict';

/**
 * @file src/repositories/statusHistory.repository.js
 * @framework Knex.js
 * @layer Repository
 * @description Implements status-history persistence with normalized status joins.
 * @signature db('status_history') / Knex query-builder methods
 * @relationships
 *   - `../config/database`: Provides the shared knex database instance.
 *   - `incident_statuses`: Provides normalized status codes.
 */

const database = require('../config/database'); // Provides the shared knex database instance.

function mapEntry(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    incident_id: row.incident_id,
    from_status: row.from_status,
    to_status: row.to_status,
    changed_by: row.changed_by,
    reason: row.reason,
    created_at: row.created_at,
  };
}

async function append(entry, executor = database) {
  const result = await executor('status_history').insert(entry);
  const id = Array.isArray(result) ? result[0] : result.insertId;
  if (id === undefined || id === null) {
    throw new Error('Inserted status history row did not return its MySQL id.');
  }

  const row = await executor('status_history')
    .select(
      'status_history.id',
      'status_history.incident_id',
      'from_status.code as from_status',
      'to_status.code as to_status',
      'status_history.changed_by',
      'status_history.reason',
      'status_history.created_at',
    )
    .leftJoin('incident_statuses as from_status', 'from_status.id', 'status_history.from_status_id')
    .innerJoin('incident_statuses as to_status', 'to_status.id', 'status_history.to_status_id')
    .where('status_history.id', id)
    .first();
  if (!row) {
    throw new Error('Inserted status history row could not be reloaded.');
  }
  return mapEntry(row);
}

async function listByIncidentId(incidentId, executor = database) {
  const rows = await executor('status_history')
    .select(
      'status_history.id',
      'status_history.incident_id',
      'from_status.code as from_status',
      'to_status.code as to_status',
      'status_history.changed_by',
      'status_history.reason',
      'status_history.created_at',
    )
    .leftJoin('incident_statuses as from_status', 'from_status.id', 'status_history.from_status_id')
    .innerJoin('incident_statuses as to_status', 'to_status.id', 'status_history.to_status_id')
    .where('status_history.incident_id', incidentId)
    .orderBy('status_history.created_at', 'asc')
    .orderBy('status_history.id', 'asc');
  return rows.map(mapEntry);
}

module.exports = {
  append,
  listByIncidentId,
};
