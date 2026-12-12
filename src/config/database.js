'use strict';
const knex = require('knex'); // Provides the sql query builder and connection manager.
const env = require('./env'); // Provides validated runtime environment configuration.
const knexConfig = require('../../knexfile'); // Provides environment-specific knex configuration.

const databaseConfig = knexConfig[env.NODE_ENV];
if (!databaseConfig) {
  throw new Error(`No database configuration for NODE_ENV=${env.NODE_ENV}.`);
}

const database = knex(databaseConfig);

module.exports = database;
