'use strict';
const database = require('../config/database'); // Provides the shared knex database instance.

async function append(entry, executor = database) {
  const result = await executor('status_history').insert(entry);
  const id = Array.isArray(result) ? result[0] : result.insertId;
  if (id === undefined || id === null) {
    throw new Error('Inserted status history row did not return its MySQL id.');
  }

  const row = await executor('status_history').where({ id }).first();
  if (!row) {
    throw new Error('Inserted status history row could not be reloaded.');
  }
  return row;
}

async function listByIncidentId(incidentId, executor = database) {
  return executor('status_history')
    .select('id', 'incident_id', 'from_status', 'to_status', 'changed_by', 'reason', 'created_at')
    .where({ incident_id: incidentId })
    .orderBy('created_at', 'asc')
    .orderBy('id', 'asc');
}

module.exports = {
  append,
  listByIncidentId,
};
