'use strict';
const { randomUUID } = require('node:crypto'); // Provides cryptographic and secure random-value utilities.
const database = require('../config/database'); // Provides the shared knex database instance.
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.

function toBoolean(value) {
  return value === true || value === 1 || value === '1';
}

function mapIncident(row) {
  if (!row) {
    return null;
  }
  return {
    ...row,
    is_anonymous: toBoolean(row.is_anonymous),
    latitude: row.latitude === null ? null : Number(row.latitude),
    longitude: row.longitude === null ? null : Number(row.longitude),
    reporter: null,
  };
}

async function attachReporters(incidents, executor) {
  const reporterIds = [...new Set(incidents.map((incident) => incident.reporter_id).filter(Boolean))];
  if (reporterIds.length === 0) {
    return incidents;
  }

  const reporters = await executor('users')
    .select('id', 'full_name')
    .whereIn('id', reporterIds);
  const reporterById = new Map(reporters.map((reporter) => [
    reporter.id,
    { id: reporter.id, full_name: reporter.full_name },
  ]));

  return incidents.map((incident) => ({
    ...incident,
    reporter: reporterById.get(incident.reporter_id) || null,
  }));
}

async function findById(id, executor = database, { forUpdate = false } = {}) {
  let query = executor('incidents').select('*').where({ id }).whereNull('deleted_at');
  if (forUpdate) {
    query = query.forUpdate();
  }
  const incident = mapIncident(await query.first());
  if (!incident) {
    return null;
  }
  return (await attachReporters([incident], executor))[0];
}

async function createIncident(fields, executor = database) {
  const id = randomUUID();
  await executor('incidents').insert({ ...fields, id });
  const incident = await findById(id, executor);
  if (!incident) {
    throw new Error('Inserted incident could not be reloaded.');
  }
  return incident;
}

async function updateIncident(id, fields, executor = database) {
  await executor('incidents')
    .where({ id })
    .whereNull('deleted_at')
    .update({
      ...fields,
      updated_at: new Date(),
    });

  const incident = await findById(id, executor);
  if (!incident) {
    throw new Error('Updated incident could not be reloaded.');
  }
  return incident;
}

async function softDeleteIncident(id, deletedAt, executor = database) {
  await executor('incidents')
    .where({ id })
    .whereNull('deleted_at')
    .update({
      deleted_at: deletedAt,
      updated_at: deletedAt,
    });

  const row = await executor('incidents').select('*').where({ id }).first();
  if (!row) {
    throw new Error('Deleted incident could not be reloaded.');
  }
  const incident = mapIncident(row);
  return (await attachReporters([incident], executor))[0];
}

async function listIncidents(filters, scope, page, limit, executor = database) {
  const query = executor('incidents').whereNull('deleted_at');

  if (scope.role === ROLES.REPORTER) {
    query.where('reporter_id', scope.id);
  } else if (scope.role === ROLES.FIELD_PERSONNEL) {
    const activeAssignments = executor('assignments')
      .select('assignments.id')
      .whereColumn('assignments.incident_id', 'incidents.id')
      .where('assignments.field_personnel_id', scope.id)
      .where('assignments.is_active', true);
    query.whereExists(activeAssignments);
  }

  if (filters.status) query.where('status', filters.status);
  if (filters.category) query.where('category', filters.category);
  if (filters.severity) query.where('severity', filters.severity);
  if (filters.from) query.where('created_at', '>=', `${filters.from} 00:00:00`);
  if (filters.to) query.where('created_at', '<=', `${filters.to} 23:59:59`);
  if (filters.q) {
    const term = `%${filters.q.toLowerCase()}%`;
    query.where((builder) => {
      builder.whereRaw('LOWER(title) LIKE ?', [term])
        .orWhereRaw('LOWER(description) LIKE ?', [term])
        .orWhereRaw('LOWER(reference_no) LIKE ?', [term])
        .orWhereRaw('LOWER(location_description) LIKE ?', [term])
        .orWhereRaw('LOWER(barangay) LIKE ?', [term])
        .orWhereRaw('LOWER(municipality) LIKE ?', [term]);
    });
  }

  const totalRow = await query.clone().count({ total: '*' }).first();
  const rows = await query.clone()
    .select('incidents.*')
    .orderBy('created_at', 'desc')
    .orderBy('id', 'asc')
    .limit(limit)
    .offset((page - 1) * limit);
  const incidents = rows.map(mapIncident);

  return {
    incidents: await attachReporters(incidents, executor),
    total: Number(totalRow.total),
  };
}

async function hasActiveAssignment(incidentId, fieldPersonnelId, executor = database) {
  const assignment = await executor('assignments')
    .select('id')
    .where({
      incident_id: incidentId,
      field_personnel_id: fieldPersonnelId,
      is_active: true,
    })
    .first();
  return Boolean(assignment);
}

module.exports = {
  findById,
  createIncident,
  updateIncident,
  softDeleteIncident,
  listIncidents,
  hasActiveAssignment,
};
