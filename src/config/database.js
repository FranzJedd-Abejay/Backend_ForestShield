'use strict';

const knex = require('knex');
const env = require('./env');
const knexConfig = require('../../knexfile');

const databaseConfig = knexConfig[env.NODE_ENV];
if (!databaseConfig) {
  throw new Error(`No database configuration for NODE_ENV=${env.NODE_ENV}.`);
}

const database = knex(databaseConfig);

module.exports = database;
