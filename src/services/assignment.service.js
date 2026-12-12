'use strict';

/**
 * @file src/services/assignment.service.js
 * @framework Express.js + Knex.js
 * @layer Service
 * @description Applies assignment rules and coordinates incident status changes transactionally.
 * @signature async assignment operations / database.transaction(...)
 * @relationships
 *   - `../repositories/lookup.repository`: Resolves normalized status IDs.
 *   - `../repositories/incident.repository`: Reads and updates incidents.
 *   - `../repositories/assignment.repository`: Persists assignments.
 *   - `../repositories/user.repository`: Validates assignees.
 *   - `../repositories/statusHistory.repository`: Persists status history.
 */

const database = require('../config/database'); // Provides the shared knex database instance.
const { ROLES, STATUSES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.
const lookupRepository = require('../repositories/lookup.repository'); // Resolves normalized lookup records.
const incidentRepository = require('../repositories/incident.repository'); // Provides knex persistence operations for incident data.
const assignmentRepository = require('../repositories/assignment.repository'); // Provides knex persistence operations for assignment data.
const userRepository = require('../repositories/user.repository'); // Provides knex persistence operations for user data.
const statusHistoryRepository = require('../repositories/statusHistory.repository'); // Provides knex persistence operations for statushistory data.

const ASSIGNABLE_STATUSES = new Set([
  STATUSES.UNDER_REVIEW,
  STATUSES.ASSIGNED,
  STATUSES.IN_PROGRESS,
]);

function requireAdmin(user) {
  if (user.role !== ROLES.ADMIN) {
    throw new AppError(403, 'FORBIDDEN', 'Administrator access is required.');
  }
}

function requireIncident(incident) {
  if (!incident) {
    throw new AppError(404, 'NOT_FOUND', 'Incident not found.');
  }
}

async function createAssignment(incidentId, fields, user) {
  requireAdmin(user);
  return database.transaction(async (trx) => {
    const incident = await incidentRepository.findById(incidentId, trx, { forUpdate: true });
    requireIncident(incident);
    if (!ASSIGNABLE_STATUSES.has(incident.status)) {
      throw new AppError(409, 'INVALID_TRANSITION', `An incident in ${incident.status} cannot be assigned.`);
    }

    const assignee = await userRepository.findByIdForUpdate(fields.field_personnel_id, trx);
    if (!assignee || assignee.role !== ROLES.FIELD_PERSONNEL || !assignee.is_active) {
      throw new AppError(400, 'INVALID_ASSIGNEE', 'The assignee must be an active field personnel user.');
    }

    await trx.raw(
      'UPDATE assignments SET is_active = 0, completed_at = NOW() WHERE incident_id = ? AND is_active = 1',
      [incidentId],
    );
    const assignedStatus = await lookupRepository.findStatusByCode(STATUSES.ASSIGNED, trx);
    if (!assignedStatus) {
      throw new AppError(500, 'LOOKUP_NOT_FOUND', 'The assigned status is unavailable.');
    }
    const fromStatus = await lookupRepository.findStatusByCode(incident.status, trx);
    if (!fromStatus) {
      throw new AppError(500, 'LOOKUP_NOT_FOUND', `The ${incident.status} status is unavailable.`);
    }
    const assignment = await assignmentRepository.createAssignment({
      incident_id: incidentId,
      field_personnel_id: assignee.id,
      assigned_by: user.id,
      instructions: fields.instructions || null,
      due_date: fields.due_date || null,
      is_active: true,
    }, trx);
    const updatedIncident = await incidentRepository.updateIncident(
      incidentId,
      { status_id: assignedStatus.id },
      trx,
    );
    await statusHistoryRepository.append({
      incident_id: incidentId,
      from_status_id: fromStatus.id,
      to_status_id: assignedStatus.id,
      changed_by: user.id,
      reason: fields.reason || 'Assignment created or reassigned.',
    }, trx);

    return { assignment, incident: updatedIncident };
  });
}

async function listAssignments(incidentId, user) {
  const incident = await incidentRepository.findById(incidentId);
  requireIncident(incident);
  if (user.role === ROLES.ADMIN) {
    return assignmentRepository.listByIncidentId(incidentId);
  }
  if (
    user.role !== ROLES.FIELD_PERSONNEL
    || !await incidentRepository.hasActiveAssignment(incidentId, user.id)
  ) {
    throw new AppError(403, 'FORBIDDEN', 'You are not allowed to access assignments for this incident.');
  }
  return assignmentRepository.listByIncidentId(incidentId, database, user.id);
}

async function updateAssignment(incidentId, assignmentId, fields, user) {
  requireAdmin(user);
  const allowedFields = ['instructions', 'due_date', 'is_active'];
  const keys = Object.keys(fields);
  if (keys.length === 0 || keys.some((key) => !allowedFields.includes(key))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Provide instructions, due_date, or is_active=false.');
  }
  if (fields.is_active === true) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Inactive assignments cannot be reactivated.');
  }

  return database.transaction(async (trx) => {
    const incident = await incidentRepository.findById(incidentId, trx, { forUpdate: true });
    requireIncident(incident);
    const assignment = await assignmentRepository.findById(incidentId, assignmentId, trx, { forUpdate: true });
    if (!assignment) {
      throw new AppError(404, 'NOT_FOUND', 'Assignment not found.');
    }

    const updates = {};
    if (Object.prototype.hasOwnProperty.call(fields, 'instructions')) {
      updates.instructions = fields.instructions;
    }
    if (Object.prototype.hasOwnProperty.call(fields, 'due_date')) {
      updates.due_date = fields.due_date;
    }
    if (fields.is_active === false) {
      updates.is_active = false;
      updates.completed_at = trx.fn.now();
    }
    return assignmentRepository.updateAssignment(incidentId, assignmentId, updates, trx);
  });
}

module.exports = {
  createAssignment,
  listAssignments,
  updateAssignment,
};
