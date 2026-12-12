'use strict';

/**
 * @file src/services/incident.service.js
 * @framework Express.js + Knex.js
 * @layer Service
 * @description Applies incident authorization, state transitions, masking, and normalized lookup resolution.
 * @signature async incident operations / database.transaction(...)
 * @relationships
 *   - `../repositories/lookup.repository`: Resolves normalized lookup IDs.
 *   - `../repositories/location.repository`: Resolves normalized location records.
 *   - `../repositories/incident.repository`: Persists incident records.
 *   - `../repositories/statusHistory.repository`: Persists normalized status history.
 */

const database = require('../config/database'); // Provides the shared knex database instance.
const { ROLES, STATUSES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const lookupRepository = require('../repositories/lookup.repository'); // Resolves normalized lookup records.
const locationRepository = require('../repositories/location.repository'); // Resolves normalized location records.
const incidentRepository = require('../repositories/incident.repository'); // Provides knex persistence operations for incident data.
const statusHistoryRepository = require('../repositories/statusHistory.repository'); // Provides knex persistence operations for statushistory data.
const generateReferenceNo = require('../utils/referenceNo'); // Generates domain reference numbers.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.

const PAGE_DEFAULT = 1;
const LIMIT_DEFAULT = 20;
const LIMIT_MAX = 100;

const TRANSITIONS = Object.freeze({
  [STATUSES.SUBMITTED]: Object.freeze({
    [STATUSES.UNDER_REVIEW]: [ROLES.ADMIN],
  }),
  [STATUSES.UNDER_REVIEW]: Object.freeze({
    [STATUSES.ASSIGNED]: [ROLES.ADMIN],
    [STATUSES.REFERRED]: [ROLES.ADMIN],
    [STATUSES.REJECTED]: [ROLES.ADMIN],
    [STATUSES.DUPLICATE]: [ROLES.ADMIN],
  }),
  [STATUSES.ASSIGNED]: Object.freeze({
    [STATUSES.IN_PROGRESS]: [ROLES.ADMIN, ROLES.FIELD_PERSONNEL],
    [STATUSES.UNDER_REVIEW]: [ROLES.ADMIN],
  }),
  [STATUSES.IN_PROGRESS]: Object.freeze({
    [STATUSES.RESOLVED]: [ROLES.ADMIN, ROLES.FIELD_PERSONNEL],
    [STATUSES.ASSIGNED]: [ROLES.ADMIN],
  }),
});

function normalizePage(value, fallback, maximum) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }
  return maximum ? Math.min(parsed, maximum) : parsed;
}

function incidentNotFound() {
  return new AppError(404, 'INCIDENT_NOT_FOUND', 'Incident was not found.');
}

async function resolveLookupId(finder, code, label, executor) {
  const lookup = await finder(code, executor);
  if (!lookup) {
    throw new AppError(500, 'LOOKUP_NOT_FOUND', `The ${label} "${code}" is unavailable.`);
  }
  return lookup.id;
}

function toApiIncident(incident, user) {
  const {
    category_id,
    severity_id,
    status_id,
    location_id,
    ...publicIncident
  } = incident;
  if (publicIncident.is_anonymous && user.role !== ROLES.ADMIN) {
    return { ...publicIncident, reporter_id: null, reporter: null };
  }
  return publicIncident;
}

async function assertCanAccess(incident, user, executor) {
  if (user.role === ROLES.ADMIN) {
    return;
  }
  if (user.role === ROLES.REPORTER && incident.reporter_id === user.id) {
    return;
  }
  if (
    user.role === ROLES.FIELD_PERSONNEL
    && await incidentRepository.hasActiveAssignment(incident.id, user.id, executor)
  ) {
    return;
  }
  throw new AppError(403, 'FORBIDDEN', 'You do not have permission to access this incident.');
}

async function list(filters, user) {
  if (!Object.values(ROLES).includes(user.role)) {
    throw new AppError(403, 'FORBIDDEN', 'You do not have permission to access incidents.');
  }
  const page = normalizePage(filters.page, PAGE_DEFAULT);
  const limit = normalizePage(filters.limit, LIMIT_DEFAULT, LIMIT_MAX);
  const result = await incidentRepository.listIncidents(
    {
      status: filters.status,
      category: filters.category,
      severity: filters.severity,
      from: filters.from,
      to: filters.to,
      q: filters.q,
    },
    { role: user.role, id: user.id },
    page,
    limit
  );
  return {
    incidents: result.incidents.map((incident) => toApiIncident(incident, user)),
    meta: { page, limit, total: result.total },
  };
}

async function getById(id, user) {
  const incident = await incidentRepository.findById(id);
  if (!incident) {
    throw incidentNotFound();
  }
  await assertCanAccess(incident, user);
  return toApiIncident(incident, user);
}

async function create(input, user) {
  const incident = await database.transaction(async (trx) => {
    const submittedStatus = await lookupRepository.findStatusByCode(STATUSES.SUBMITTED, trx);
    if (!submittedStatus) {
      throw new AppError(500, 'LOOKUP_NOT_FOUND', 'The submitted status is unavailable.');
    }
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const referenceNo = generateReferenceNo();
      let incident;
      try {
        const category = await lookupRepository.findCategoryByCode(input.category, trx);
        if (!category) {
          throw new AppError(500, 'LOOKUP_NOT_FOUND', 'The selected category is unavailable.');
        }
        const severity = input.severity
          ? await lookupRepository.findSeverityByCode(input.severity, trx)
          : null;
        if (input.severity && !severity) {
          throw new AppError(500, 'LOOKUP_NOT_FOUND', 'The selected severity is unavailable.');
        }
        const location = await locationRepository.findOrCreate({
          location_description: input.location_description || null,
          barangay: input.barangay || null,
          municipality: input.municipality || null,
        }, trx);
        incident = await incidentRepository.createIncident({
          reference_no: referenceNo,
          reporter_id: user.id,
          title: input.title.trim(),
          description: input.description.trim(),
          category_id: category.id,
          severity_id: severity?.id || null,
          status_id: submittedStatus.id,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          location_id: location.id,
          is_anonymous: input.is_anonymous === true,
          occurred_at: input.occurred_at || null,
        }, trx);
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          continue;
        }
        throw error;
      }

      await statusHistoryRepository.append({
        incident_id: incident.id,
        from_status_id: null,
        to_status_id: submittedStatus.id,
        changed_by: user.id,
        reason: null,
      }, trx);
      return incident;
    }

    throw new AppError(503, 'REFERENCE_GENERATION_FAILED', 'Could not generate an incident reference number.');
  });
  return toApiIncident(incident, user);
}

async function update(id, input, user) {
  const updatedIncident = await database.transaction(async (trx) => {
    const incident = await incidentRepository.findById(id, trx, { forUpdate: true });
    if (!incident) {
      throw incidentNotFound();
    }
    await assertCanAccess(incident, user, trx);

    let allowedFields;
    if (user.role === ROLES.REPORTER) {
      allowedFields = new Set([
        'title',
        'description',
        'location_description',
        'barangay',
        'municipality',
        'latitude',
        'longitude',
      ]);
    } else if (user.role === ROLES.ADMIN) {
      allowedFields = new Set([
        'severity',
        'category',
        'duplicate_of_id',
        'referred_to',
        'rejection_reason',
        'resolution_summary',
      ]);
    } else {
      throw new AppError(403, 'FORBIDDEN', 'You do not have permission to edit this incident.');
    }

    const keys = Object.keys(input);
    if (keys.length === 0) {
      throw new AppError(400, 'VALIDATION_ERROR', 'At least one incident field must be provided.');
    }
    if (keys.some((key) => !allowedFields.has(key))) {
      throw new AppError(403, 'FORBIDDEN', 'One or more submitted fields cannot be edited by this role.');
    }
    if (user.role === ROLES.REPORTER && incident.status !== STATUSES.SUBMITTED) {
      throw new AppError(409, 'INCIDENT_NOT_EDITABLE', 'Only submitted incidents can be edited by their reporter.');
    }

    const fields = { ...input };
    for (const key of ['title', 'description', 'location_description', 'barangay', 'municipality', 'referred_to', 'rejection_reason', 'resolution_summary']) {
      if (typeof fields[key] === 'string') {
        fields[key] = fields[key].trim() || null;
      }
    }
    if (fields.title === null || fields.description === null) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Title and description cannot be empty.');
    }
    if (fields.duplicate_of_id === id) {
      throw new AppError(400, 'VALIDATION_ERROR', 'An incident cannot be marked as a duplicate of itself.');
    }
    if (fields.duplicate_of_id && !await incidentRepository.findById(fields.duplicate_of_id, trx)) {
      throw incidentNotFound();
    }

    if (Object.prototype.hasOwnProperty.call(fields, 'category')) {
      fields.category_id = await resolveLookupId(
        lookupRepository.findCategoryByCode,
        fields.category,
        'category',
        trx,
      );
      delete fields.category;
    }
    if (Object.prototype.hasOwnProperty.call(fields, 'severity')) {
      fields.severity_id = fields.severity === null
        ? null
        : await resolveLookupId(lookupRepository.findSeverityByCode, fields.severity, 'severity', trx);
      delete fields.severity;
    }
    const locationKeys = ['location_description', 'barangay', 'municipality'];
    if (locationKeys.some((key) => Object.prototype.hasOwnProperty.call(fields, key))) {
      const location = await locationRepository.findOrCreate({
        location_description: Object.prototype.hasOwnProperty.call(fields, 'location_description')
          ? fields.location_description
          : incident.location_description,
        barangay: Object.prototype.hasOwnProperty.call(fields, 'barangay')
          ? fields.barangay
          : incident.barangay,
        municipality: Object.prototype.hasOwnProperty.call(fields, 'municipality')
          ? fields.municipality
          : incident.municipality,
      }, trx);
      fields.location_id = location.id;
      for (const key of locationKeys) {
        delete fields[key];
      }
    }

    return incidentRepository.updateIncident(id, fields, trx);
  });
  return toApiIncident(updatedIncident, user);
}

async function remove(id, user) {
  const deletedIncident = await database.transaction(async (trx) => {
    const incident = await incidentRepository.findById(id, trx, { forUpdate: true });
    if (!incident) {
      throw incidentNotFound();
    }
    await assertCanAccess(incident, user, trx);

    if (user.role === ROLES.REPORTER) {
      if (incident.status !== STATUSES.SUBMITTED) {
        throw new AppError(409, 'INCIDENT_NOT_WITHDRAWABLE', 'Only submitted incidents can be withdrawn.');
      }
    } else if (user.role !== ROLES.ADMIN) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have permission to delete this incident.');
    }

    return incidentRepository.softDeleteIncident(id, new Date(), trx);
  });
  return toApiIncident(deletedIncident, user);
}

async function changeStatus(id, input, user) {
  const updatedIncident = await database.transaction(async (trx) => {
    const incident = await incidentRepository.findById(id, trx, { forUpdate: true });
    if (!incident) {
      throw incidentNotFound();
    }
    await assertCanAccess(incident, user, trx);

    const allowedRoles = TRANSITIONS[incident.status]?.[input.status];
    if (!allowedRoles) {
      throw new AppError(409, 'INVALID_TRANSITION', `Cannot transition incident from ${incident.status} to ${input.status}.`);
    }
    if (!allowedRoles.includes(user.role)) {
      throw new AppError(403, 'FORBIDDEN', 'Your role cannot perform this status transition.');
    }
    if (
      user.role === ROLES.FIELD_PERSONNEL
      && !await incidentRepository.hasActiveAssignment(incident.id, user.id, trx)
    ) {
      throw new AppError(403, 'FORBIDDEN', 'An active assignment is required for this status transition.');
    }

    const fromStatusId = await resolveLookupId(
      lookupRepository.findStatusByCode,
      incident.status,
      'status',
      trx,
    );
    const toStatusId = await resolveLookupId(
      lookupRepository.findStatusByCode,
      input.status,
      'status',
      trx,
    );
    const fields = { status_id: toStatusId };
    if (input.status === STATUSES.REJECTED) {
      if (typeof input.rejection_reason !== 'string' || input.rejection_reason.trim() === '') {
        throw new AppError(400, 'VALIDATION_ERROR', 'A rejection reason is required.');
      }
      fields.rejection_reason = input.rejection_reason.trim();
    }
    if (input.status === STATUSES.DUPLICATE) {
      if (!input.duplicate_of_id) {
        throw new AppError(400, 'VALIDATION_ERROR', 'duplicate_of_id is required for duplicate incidents.');
      }
      if (input.duplicate_of_id === id) {
        throw new AppError(400, 'VALIDATION_ERROR', 'An incident cannot be a duplicate of itself.');
      }
      if (!await incidentRepository.findById(input.duplicate_of_id, trx)) {
        throw incidentNotFound();
      }
      fields.duplicate_of_id = input.duplicate_of_id;
    }
    if (input.status === STATUSES.REFERRED && input.referred_to) {
      fields.referred_to = input.referred_to.trim();
    }
    if (input.status === STATUSES.RESOLVED) {
      fields.resolved_at = new Date();
      if (input.resolution_summary !== undefined) {
        fields.resolution_summary = input.resolution_summary.trim() || null;
      }
    }

    const updatedIncident = await incidentRepository.updateIncident(id, fields, trx);
    await statusHistoryRepository.append({
      incident_id: id,
      from_status_id: fromStatusId,
      to_status_id: toStatusId,
      changed_by: user.id,
      reason: input.reason?.trim() || input.rejection_reason?.trim() || null,
    }, trx);
    return updatedIncident;
  });
  return toApiIncident(updatedIncident, user);
}

async function history(id, user) {
  const incident = await incidentRepository.findById(id);
  if (!incident) {
    throw incidentNotFound();
  }
  await assertCanAccess(incident, user);
  const entries = await statusHistoryRepository.listByIncidentId(id);
  if (incident.is_anonymous && user.role !== ROLES.ADMIN) {
    return entries.map((entry) => ({
      ...entry,
      changed_by: entry.changed_by === incident.reporter_id ? null : entry.changed_by,
    }));
  }
  return entries;
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
  changeStatus,
  history,
};
