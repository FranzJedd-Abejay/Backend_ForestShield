'use strict';

/**
 * @file src/repositories/dashboard.repository.js
 * @framework Knex.js
 * @layer Repository
 * @description Implements dashboard aggregations over normalized lookup relationships.
 * @signature db('incidents') / Knex aggregation methods
 * @relationships
 *   - `../config/database`: Provides the shared knex database instance.
 *   - `categories / severities / incident_statuses / locations`: Provide readable aggregation labels.
 */

const database = require('../config/database'); // Provides the shared knex database instance.

function toCounts(rows) {
  return rows.map((row) => ({ ...row, count: Number(row.count) }));
}

async function getSummary(executor = database) {
  const base = () => executor('incidents')
    .leftJoin('incident_statuses', 'incident_statuses.id', 'incidents.status_id')
    .leftJoin('categories', 'categories.id', 'incidents.category_id')
    .leftJoin('severities', 'severities.id', 'incidents.severity_id')
    .leftJoin('locations', 'locations.id', 'incidents.location_id')
    .whereNull('incidents.deleted_at');
  const [byStatus, byCategory, bySeverity, byMonth, byMunicipality] = await Promise.all([
    base().select('incident_statuses.code as status').count({ count: '*' }).groupBy('incident_statuses.code').orderBy('incident_statuses.code'),
    base().select('categories.code as category').count({ count: '*' }).groupBy('categories.code').orderBy('categories.code'),
    base().select('severities.code as severity').count({ count: '*' }).groupBy('severities.code').orderBy('severities.code'),
    base()
      .select(executor.raw("DATE_FORMAT(incidents.created_at, '%Y-%m') AS month"))
      .count({ count: '*' })
      .groupByRaw("DATE_FORMAT(incidents.created_at, '%Y-%m')")
      .orderBy('month'),
    base().select('locations.municipality').count({ count: '*' }).groupBy('locations.municipality').orderBy('locations.municipality'),
  ]);

  return {
    byStatus: toCounts(byStatus),
    byCategory: toCounts(byCategory),
    bySeverity: toCounts(bySeverity),
    byMonth: toCounts(byMonth),
    byMunicipality: toCounts(byMunicipality),
  };
}

module.exports = { getSummary };
