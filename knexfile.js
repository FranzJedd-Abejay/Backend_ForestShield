'use strict';
const env = require('./src/config/env'); // Provides validated runtime environment configuration.

function mysqlConnection(connectionString) {
  const parsed = new URL(connectionString);
  const database = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
  if (!database) {
    throw new Error('MySQL DATABASE_URL must include a database name.');
  }

  return {
    host: parsed.hostname,
    port: Number(parsed.port || 3306),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database,
    charset: 'utf8mb4',
    timezone: 'Z',
  };
}

function mysqlConfig(connectionString) {
  return {
    client: 'mysql2',
    connection: mysqlConnection(connectionString),
    pool: {
      min: 2,
      max: 10,
      afterCreate(connection, done) {
        connection.query("SET time_zone = '+00:00'", (error) => done(error, connection));
      },
    },
    migrations: {
      directory: './migrations',
      tableName: 'knex_migrations',
    },
    seeds: {
      directory: './seeds',
    },
  };
}

module.exports = {
  development: mysqlConfig(env.DATABASE_URL),
  test: mysqlConfig(env.TEST_DATABASE_URL),
  production: mysqlConfig(env.DATABASE_URL),
};
