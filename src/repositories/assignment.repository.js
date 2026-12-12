'use strict';
const { randomUUID } = require('node:crypto'); // Provides cryptographic and secure random-value utilities.
const database = require('../config/database'); // Provides the shared knex database instance.

function mapAssignment(row) {
  if (!row) {
    return null;
  }
  const assignment = { ...row };
  delete assignment.active_assignment_marker;
  return {
    ...assignment,
    is_active: assignment.is_active === true || assignment.is_active === 1 || assignment.is_active === '1',
  };
}

async function createAssignment(fields, executor = database) {
  const id = randomUUID();
  await executor('assignments').insert({ ...fields, id });
  const row = await executor('assignments').select('*').where({ id }).first();
  if (!row) {
    throw new Error('Inserted assignment could not be reloaded.');
  }
  return mapAssignment(row);
}

async function findById(incidentId, assignmentId, executor = database, { forUpdate = false } = {}) {
  let query = executor('assignments')
    .select('*')
    .where({ incident_id: incidentId, id: assignmentId });
  if (forUpdate) {
    query = query.forUpdate();
  }
  return mapAssignment(await query.first());
}

async function findActiveByIncidentPersonnel(incidentId, personnelId, executor = database, { forUpdate = false } = {}) {
  let query = executor('assignments')
    .select('*')
    .where({
      incident_id: incidentId,
      field_personnel_id: personnelId,
      is_active: true,
    })
    .first();
  if (forUpdate) {
    query = query.forUpdate();
  }
  return mapAssignment(await query);
}

async function listByIncidentId(incidentId, executor = database, fieldPersonnelId) {
  let query = executor('assignments')
    .select(
      'assignments.*',
      'personnel.full_name as field_personnel_name',
      'assigner.full_name as assigned_by_name',
    )
    .leftJoin('users as personnel', 'personnel.id', 'assignments.field_personnel_id')
    .leftJoin('users as assigner', 'assigner.id', 'assignments.assigned_by')
    .where('assignments.incident_id', incidentId)
    .orderBy('assignments.assigned_at', 'desc')
    .orderBy('assignments.id', 'asc');
  if (fieldPersonnelId) {
    query = query.where('assignments.field_personnel_id', fieldPersonnelId);
  }
  return (await query).map(mapAssignment);
}

async function updateAssignment(incidentId, assignmentId, fields, executor = database) {
  await executor('assignments')
    .where({ incident_id: incidentId, id: assignmentId })
    .update(fields);
  const row = await executor('assignments')
    .select('*')
    .where({ incident_id: incidentId, id: assignmentId })
    .first();
  if (!row) {
    throw new Error('Updated assignment could not be reloaded.');
  }
  return mapAssignment(row);
}

module.exports = {
  createAssignment,
  findById,
  findActiveByIncidentPersonnel,
  listByIncidentId,
  updateAssignment,
};
