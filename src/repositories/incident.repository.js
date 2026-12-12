'use strict';

/**
 * @file src/repositories/incident.repository.js
 * @framework Knex.js
 * @layer Repository
 * @description Implements incident persistence and normalized lookup/location joins.
 * @signature db('incidents') / Knex query-builder methods
 * @relationships
 *   - `node:crypto`: Provides cryptographic UUID generation.
 *   - `../config/database`: Provides the shared knex database instance.
 *   - `../config/constants`: Provides shared domain constants.
 *   - `categories / severities / incident_statuses / locations`: Provide normalized incident values.
 */

const { randomUUID } = require('node:crypto'); // Provides cryptographic UUID generation.
const database = require('../config/database'); // Provides the shared knex database instance.
const { ROLES } = require('../config/constants'); // Provides shared domain constants.

const INCIDENT_COLUMNS = [
  'incidents.id',
  'incidents.reference_no',
  'incidents.reporter_id',
  'incidents.duplicate_of_id',
  'incidents.title',
  'incidents.description',
  'categories.code as category',
  'severities.code as severity',
  'incident_statuses.code as status',
  'incidents.latitude',
  'incidents.longitude',
  'locations.location_description',
  'locations.barangay',
  'locations.municipality',
  'incidents.location_id',
  'incidents.is_anonymous',
  'incidents.referred_to',
  'incidents.rejection_reason',
  'incidents.resolution_summary',
  'incidents.occurred_at',
  'incidents.created_at',
  'incidents.updated_at',
  'incidents.resolved_at',
  'incidents.deleted_at',
];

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

function incidentQuery(executor) {
  return executor('incidents')
    .innerJoin('categories', 'categories.id', 'incidents.category_id')
    .leftJoin('severities', 'severities.id', 'incidents.severity_id')
    .innerJoin('incident_statuses', 'incident_statuses.id', 'incidents.status_id')
    .innerJoin('locations', 'locations.id', 'incidents.location_id');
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
  let query = incidentQuery(executor)
    .select(INCIDENT_COLUMNS)
    .where('incidents.id', id)
    .whereNull('incidents.deleted_at');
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

  const row = await incidentQuery(executor)
    .select(INCIDENT_COLUMNS)
    .where('incidents.id', id)
    .first();
  if (!row) {
    throw new Error('Deleted incident could not be reloaded.');
  }
  const incident = mapIncident(row);
  return (await attachReporters([incident], executor))[0];
}

async function listIncidents(filters, scope, page, limit, executor = database) {
  const query = incidentQuery(executor).whereNull('incidents.deleted_at');

  if (scope.role === ROLES.REPORTER) {
    query.where('incidents.reporter_id', scope.id);
  } else if (scope.role === ROLES.FIELD_PERSONNEL) {
    const activeAssignments = executor('assignments')
      .select('assignments.id')
      .whereColumn('assignments.incident_id', 'incidents.id')
      .where('assignments.field_personnel_id', scope.id)
      .where('assignments.is_active', true);
    query.whereExists(activeAssignments);
  }

  if (filters.status) query.where('incident_statuses.code', filters.status);
  if (filters.category) query.where('categories.code', filters.category);
  if (filters.severity) query.where('severities.code', filters.severity);
  if (filters.from) query.where('incidents.created_at', '>=', `${filters.from} 00:00:00`);
  if (filters.to) query.where('incidents.created_at', '<=', `${filters.to} 23:59:59`);
  if (filters.q) {
    const term = `%${filters.q.toLowerCase()}%`;
    query.where((builder) => {
      builder.whereRaw('LOWER(incidents.title) LIKE ?', [term])
        .orWhereRaw('LOWER(incidents.description) LIKE ?', [term])
        .orWhereRaw('LOWER(incidents.reference_no) LIKE ?', [term])
        .orWhereRaw('LOWER(locations.location_description) LIKE ?', [term])
        .orWhereRaw('LOWER(locations.barangay) LIKE ?', [term])
        .orWhereRaw('LOWER(locations.municipality) LIKE ?', [term]);
    });
  }

  const totalRow = await query.clone().count({ total: '*' }).first();
  const rows = await query.clone()
    .select(INCIDENT_COLUMNS)
    .orderBy('incidents.created_at', 'desc')
    .orderBy('incidents.id', 'asc')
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
