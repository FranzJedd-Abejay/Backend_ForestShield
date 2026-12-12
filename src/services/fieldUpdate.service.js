'use strict';
const database = require('../config/database'); // Provides the shared knex database instance.
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.
const incidentRepository = require('../repositories/incident.repository'); // Provides knex persistence operations for incident data.
const assignmentRepository = require('../repositories/assignment.repository'); // Provides knex persistence operations for assignment data.
const fieldUpdateRepository = require('../repositories/fieldUpdate.repository'); // Provides knex persistence operations for fieldupdate data.

const EDIT_WINDOW_MS = 30 * 60 * 1000;

function requireIncident(incident) {
  if (!incident) {
    throw new AppError(404, 'NOT_FOUND', 'Incident not found.');
  }
}

async function createUpdate(incidentId, fields, user) {
  if (user.role !== ROLES.FIELD_PERSONNEL) {
    throw new AppError(403, 'NOT_ASSIGNED', 'Only assigned field personnel may add updates.');
  }
  return database.transaction(async (trx) => {
    const incident = await incidentRepository.findById(incidentId, trx, { forUpdate: true });
    requireIncident(incident);
    const assignment = await assignmentRepository.findActiveByIncidentPersonnel(
      incidentId,
      user.id,
      trx,
      { forUpdate: true },
    );
    if (!assignment) {
      throw new AppError(403, 'NOT_ASSIGNED', 'You are not actively assigned to this incident.');
    }
    return fieldUpdateRepository.createUpdate({
      assignment_id: assignment.id,
      author_id: user.id,
      update_type: fields.update_type,
      notes: fields.notes,
    }, trx);
  });
}

async function listUpdates(incidentId, user) {
  const incident = await incidentRepository.findById(incidentId);
  requireIncident(incident);
  if (user.role === ROLES.ADMIN) {
    return fieldUpdateRepository.listByIncidentId(incidentId);
  }
  if (user.role === ROLES.REPORTER && incident.reporter_id === user.id) {
    return fieldUpdateRepository.listByIncidentId(incidentId);
  }
  if (
    user.role === ROLES.FIELD_PERSONNEL
    && await incidentRepository.hasActiveAssignment(incidentId, user.id)
  ) {
    return fieldUpdateRepository.listByIncidentId(incidentId);
  }
  throw new AppError(403, 'FORBIDDEN', 'You are not allowed to access updates for this incident.');
}

async function editUpdate(incidentId, updateId, fields, user) {
  const allowedFields = new Set(['notes', 'update_type']);
  const keys = Object.keys(fields);
  if (
    user.role !== ROLES.FIELD_PERSONNEL
    || keys.length === 0
    || keys.some((key) => !allowedFields.has(key))
  ) {
    if (user.role === ROLES.FIELD_PERSONNEL && keys.some((key) => !allowedFields.has(key))) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Only notes and update_type may be edited.');
    }
    throw new AppError(403, 'FORBIDDEN', 'Only the original author may edit this update.');
  }
  return database.transaction(async (trx) => {
    const incident = await incidentRepository.findById(incidentId, trx, { forUpdate: true });
    requireIncident(incident);
    const update = await fieldUpdateRepository.findById(incidentId, updateId, trx, { forUpdate: true });
    if (!update) {
      throw new AppError(404, 'NOT_FOUND', 'Field update not found.');
    }
    if (update.author_id !== user.id) {
      throw new AppError(403, 'FORBIDDEN', 'Only the original author may edit this update.');
    }
    const createdAt = new Date(update.created_at).getTime();
    const age = Date.now() - createdAt;
    if (!Number.isFinite(createdAt) || age < 0 || age > EDIT_WINDOW_MS) {
      throw new AppError(403, 'EDIT_WINDOW_EXPIRED', 'Field updates may only be edited within 30 minutes.');
    }
    return fieldUpdateRepository.updateById(incidentId, updateId, fields, trx);
  });
}

async function deleteUpdate(incidentId, updateId, user) {
  if (user.role !== ROLES.ADMIN) {
    throw new AppError(403, 'FORBIDDEN', 'Administrator access is required.');
  }
  return database.transaction(async (trx) => {
    const incident = await incidentRepository.findById(incidentId, trx, { forUpdate: true });
    requireIncident(incident);
    const update = await fieldUpdateRepository.findById(incidentId, updateId, trx, { forUpdate: true });
    if (!update) {
      throw new AppError(404, 'NOT_FOUND', 'Field update not found.');
    }
    await fieldUpdateRepository.deleteById(incidentId, updateId, trx);
    return { deleted: true };
  });
}

module.exports = {
  createUpdate,
  listUpdates,
  editUpdate,
  deleteUpdate,
};
