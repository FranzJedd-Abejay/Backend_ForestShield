'use strict';
const path = require('node:path'); // Provides platform-aware filesystem path utilities.
const dotenv = require('dotenv'); // Loads environment variables from dotenv files.

dotenv.config();

function required(name) {
  const value = process.env[name];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }
  return port;
}

function parseCorsOrigins(value) {
  const origins = value.split(',').map((origin) => origin.trim()).filter(Boolean);
  if (origins.length === 0) {
    throw new Error('CORS_ORIGINS must contain at least one HTTP or HTTPS origin.');
  }

  return origins.map((origin) => {
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`Invalid CORS origin: ${origin}`);
    }

    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin) {
      throw new Error(`CORS_ORIGINS entries must be origins without paths: ${origin}`);
    }
    return origin;
  });
}

function validateDatabaseUrl(name) {
  const value = required(name);
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid MySQL connection URL.`);
  }
  if (parsed.protocol !== 'mysql:' || !parsed.hostname || !parsed.username || !parsed.pathname.replace(/^\/+/, '')) {
    throw new Error(`${name} must use mysql:// and include a username, host, and database name.`);
  }
  return value;
}

const databaseUrl = validateDatabaseUrl('DATABASE_URL');
const testDatabaseUrl = validateDatabaseUrl('TEST_DATABASE_URL');
const accessSecret = required('JWT_ACCESS_SECRET');
const refreshSecret = required('JWT_REFRESH_SECRET');
if (accessSecret.length < 32) {
  throw new Error('JWT_ACCESS_SECRET must be at least 32 characters long.');
}
if (refreshSecret.length < 32) {
  throw new Error('JWT_REFRESH_SECRET must be at least 32 characters long.');
}

const nodeEnv = required('NODE_ENV');
if (!['development', 'test', 'production'].includes(nodeEnv)) {
  throw new Error('NODE_ENV must be development, test, or production.');
}

module.exports = Object.freeze({
  PORT: parsePort(required('PORT')),
  NODE_ENV: nodeEnv,
  DATABASE_URL: databaseUrl,
  TEST_DATABASE_URL: testDatabaseUrl,
  JWT_ACCESS_SECRET: accessSecret,
  JWT_REFRESH_SECRET: refreshSecret,
  CORS_ORIGINS: parseCorsOrigins(required('CORS_ORIGINS')),
  UPLOAD_DIR: path.resolve(process.cwd(), required('UPLOAD_DIR')),
});
