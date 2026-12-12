/**
 * @file tests/setup.js
 * @framework Jest + Supertest
 * @layer Test
 * @description Configures the Jest test database and upload directory, then provisions and cleans test fixtures.
 * @signature Jest setup hooks / Knex fixture lifecycle
 * @relationships
 *   - `node:fs/promises`: Provides promise-based filesystem operations.
 *   - `node:os`: Provides operating-system and temporary-directory information.
 *   - `node:path`: Provides platform-aware filesystem path utilities.
 *   - `bcrypt`: Hashes and verifies user passwords.
 *   - `jsonwebtoken`: Signs and verifies jwt access tokens.
 *   - `../src/config/env`: Provides validated runtime environment configuration.
 *   - `../src/config/database`: Provides the shared knex database instance.
 *   - `../src/config/constants`: Provides shared domain constants and enumerations.
 */

'use strict';


// 1. Node.js Built-in Modules
const fs = require('node:fs/promises'); // Provides promise-based filesystem operations.
const os = require('node:os'); // Provides operating-system and temporary-directory information.
const path = require('node:path'); // Provides platform-aware filesystem path utilities.

process.env.NODE_ENV = 'test';
const testUploadDir = path.join(os.tmpdir(), `forestshield-jest-uploads-${process.pid}`);
process.env.UPLOAD_DIR = testUploadDir;

// 2. Third-Party Packages (Express / Knex / Security)
const bcrypt = require('bcrypt'); // Hashes and verifies user passwords.
const jwt = require('jsonwebtoken'); // Signs and verifies jwt access tokens.

// 3. Internal Project Modules (Layer Relationships)
const env = require('../src/config/env'); // Provides validated runtime environment configuration.
const database = require('../src/config/database'); // Provides the shared knex database instance.
const { ROLES } = require('../src/config/constants'); // Provides shared domain constants and enumerations.

const TEST_PASSWORD = 'ForestShieldTest1!';
const FIXTURE_USERS = [
  {
    key: 'admin',
    id: '11000000-0000-4000-8000-000000000001',
    full_name: 'QA Administrator',
    email: 'admin@forestshield.test',
    role: ROLES.ADMIN,
  },
  {
    key: 'field',
    id: '11000000-0000-4000-8000-000000000002',
    full_name: 'QA Field Monitor',
    email: 'field@forestshield.test',
    role: ROLES.FIELD_PERSONNEL,
  },
  {
    key: 'fieldTwo',
    id: '11000000-0000-4000-8000-000000000003',
    full_name: 'QA Second Monitor',
    email: 'field.two@forestshield.test',
    role: ROLES.FIELD_PERSONNEL,
  },
  {
    key: 'reporter',
    id: '11000000-0000-4000-8000-000000000004',
    full_name: 'QA Reporter',
    email: 'reporter@forestshield.test',
    role: ROLES.REPORTER,
  },
  {
    key: 'reporterTwo',
    id: '11000000-0000-4000-8000-000000000005',
    full_name: 'QA Second Reporter',
    email: 'reporter.two@forestshield.test',
    role: ROLES.REPORTER,
  },
];

const TABLES_TO_TRUNCATE = [
  'refresh_tokens',
  'status_history',
  'field_updates',
  'assignments',
  'incident_photos',
  'incidents',
  'users',
];

function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    env.JWT_ACCESS_SECRET,
    { algorithm: 'HS256', expiresIn: '15m' },
  );
}

beforeAll(async () => {
  const testDatabaseName = decodeURIComponent(new URL(env.TEST_DATABASE_URL).pathname.replace(/^\/+/, ''));
  if (testDatabaseName !== 'forestshield_test') {
    throw new Error('Jest may only use the forestshield_test database.');
  }
  await database.migrate.latest();
  await fs.mkdir(testUploadDir, { recursive: true });
  global.testFixtures = {
    password: TEST_PASSWORD,
    users: Object.fromEntries(FIXTURE_USERS.map((user) => [user.key, user])),
  };
});

beforeEach(async () => {
  await fs.rm(testUploadDir, { recursive: true, force: true });
  await fs.mkdir(testUploadDir, { recursive: true });

  const connection = await database.client.acquireConnection();
  try {
    await database.raw('SET FOREIGN_KEY_CHECKS = 0').connection(connection);
    for (const table of TABLES_TO_TRUNCATE) {
      await database.raw(`TRUNCATE TABLE ${table}`).connection(connection);
    }
  } finally {
    try {
      await database.raw('SET FOREIGN_KEY_CHECKS = 1').connection(connection);
    } finally {
      await database.client.releaseConnection(connection);
    }
  }

  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 4);
  const now = new Date();
  await database('users').insert(FIXTURE_USERS.map(({ key, ...user }) => ({
    ...user,
    password_hash: passwordHash,
    is_active: true,
    created_at: now,
    updated_at: now,
  })));
  global.testFixtures.tokens = Object.fromEntries(
    FIXTURE_USERS.map((user) => [user.key, signAccessToken(user)]),
  );
});

afterAll(async () => {
  await database.destroy();
  await fs.rm(testUploadDir, { recursive: true, force: true });
});
