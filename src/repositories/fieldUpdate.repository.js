'use strict';
const { randomUUID } = require('node:crypto'); // Provides cryptographic and secure random-value utilities.
const database = require('../config/database'); // Provides the shared knex database instance.

async function createUpdate(fields, executor = database) {
  const id = randomUUID();
  await executor('field_updates').insert({ ...fields, id });
  const row = await executor('field_updates').select('*').where({ id }).first();
  if (!row) {
    throw new Error('Inserted field update could not be reloaded.');
  }
  return row;
}

async function listByIncidentId(incidentId, executor = database) {
  return executor('field_updates')
    .select(
      'field_updates.id',
      'assignments.incident_id',
      'field_updates.assignment_id',
      'field_updates.author_id',
      'field_updates.update_type',
      'field_updates.notes',
      'field_updates.created_at',
      'field_updates.updated_at',
      'users.full_name as author_name',
    )
    .join('users', 'users.id', 'field_updates.author_id')
    .join('assignments', 'assignments.id', 'field_updates.assignment_id')
    .where('assignments.incident_id', incidentId)
    .orderBy('field_updates.created_at', 'asc')
    .orderBy('field_updates.id', 'asc');
}

async function findById(incidentId, updateId, executor = database, { forUpdate = false } = {}) {
  let query = executor('field_updates')
    .select('field_updates.*')
    .join('assignments', 'assignments.id', 'field_updates.assignment_id')
    .where('assignments.incident_id', incidentId)
    .where('field_updates.id', updateId);
  if (forUpdate) {
    query = query.forUpdate();
  }
  return query.first();
}

async function updateById(incidentId, updateId, fields, executor = database) {
  await executor('field_updates')
    .where({ id: updateId })
    .whereIn('assignment_id', executor('assignments').select('id').where({ incident_id: incidentId }))
    .update({ ...fields, updated_at: new Date() });
  const row = await findById(incidentId, updateId, executor);
  if (!row) {
    throw new Error('Updated field update could not be reloaded.');
  }
  return row;
}

async function deleteById(incidentId, updateId, executor = database) {
  return executor('field_updates')
    .where({ id: updateId })
    .whereIn('assignment_id', executor('assignments').select('id').where({ incident_id: incidentId }))
    .delete();
}

module.exports = {
  createUpdate,
  listByIncidentId,
  findById,
  updateById,
  deleteById,
};
