'use strict';

/**
 * @file src/repositories/lookup.repository.js
 * @framework Knex.js
 * @layer Repository
 * @description Resolves normalized lookup codes to IDs and lookup rows.
 * @signature lookupRepository.findXByCode(code, executor)
 * @relationships
 *   - `../config/database`: Provides the shared knex database instance.
 *   - `roles / categories / severities / incident_statuses`: Provide normalized domain values.
 */

const database = require('../config/database'); // Provides the shared knex database instance.

async function findByCode(tableName, code, executor) {
  return executor(tableName).where({ code }).first();
}

function createLookupFinder(tableName) {
  return (code, executor = database) => findByCode(tableName, code, executor);
}

module.exports = {
  findRoleByCode: createLookupFinder('roles'),
  findCategoryByCode: createLookupFinder('categories'),
  findSeverityByCode: createLookupFinder('severities'),
  findStatusByCode: createLookupFinder('incident_statuses'),
};
