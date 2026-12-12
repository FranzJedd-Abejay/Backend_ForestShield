'use strict';
const database = require('../config/database'); // Provides the shared knex database instance.

function toCounts(rows) {
  return rows.map((row) => ({ ...row, count: Number(row.count) }));
}

async function getSummary(executor = database) {
  const base = () => executor('incidents').whereNull('deleted_at');
  const [byStatus, byCategory, bySeverity, byMonth, byMunicipality] = await Promise.all([
    base().select('status').count({ count: '*' }).groupBy('status').orderBy('status'),
    base().select('category').count({ count: '*' }).groupBy('category').orderBy('category'),
    base().select('severity').count({ count: '*' }).groupBy('severity').orderBy('severity'),
    base()
      .select(executor.raw("DATE_FORMAT(created_at, '%Y-%m') AS month"))
      .count({ count: '*' })
      .groupByRaw("DATE_FORMAT(created_at, '%Y-%m')")
      .orderBy('month'),
    base().select('municipality').count({ count: '*' }).groupBy('municipality').orderBy('municipality'),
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
