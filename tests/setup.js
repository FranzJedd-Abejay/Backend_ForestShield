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
const { CATEGORIES, ROLES, SEVERITIES, STATUSES } = require('../src/config/constants'); // Provides shared domain constants and enumerations.

const TEST_PASSWORD = 'ForestShieldTest1!';
const LOOKUP_IDS = Object.freeze({
  roles: {
    [ROLES.REPORTER]: '50000000-0000-4000-8000-000000000001',
    [ROLES.ADMIN]: '50000000-0000-4000-8000-000000000002',
    [ROLES.FIELD_PERSONNEL]: '50000000-0000-4000-8000-000000000003',
  },
  categories: {
    [CATEGORIES.TREE_CUTTING]: '51000000-0000-4000-8000-000000000001',
    [CATEGORIES.WASTE_DUMPING]: '51000000-0000-4000-8000-000000000002',
    [CATEGORIES.FALLEN_TREE]: '51000000-0000-4000-8000-000000000003',
    [CATEGORIES.FIRE_HAZARD]: '51000000-0000-4000-8000-000000000004',
  },
  severities: {
    [SEVERITIES.LOW]: '52000000-0000-4000-8000-000000000001',
    [SEVERITIES.MEDIUM]: '52000000-0000-4000-8000-000000000002',
    [SEVERITIES.HIGH]: '52000000-0000-4000-8000-000000000003',
  },
  statuses: {
    [STATUSES.SUBMITTED]: '53000000-0000-4000-8000-000000000001',
    [STATUSES.UNDER_REVIEW]: '53000000-0000-4000-8000-000000000002',
    [STATUSES.ASSIGNED]: '53000000-0000-4000-8000-000000000003',
    [STATUSES.IN_PROGRESS]: '53000000-0000-4000-8000-000000000004',
    [STATUSES.RESOLVED]: '53000000-0000-4000-8000-000000000005',
    [STATUSES.REFERRED]: '53000000-0000-4000-8000-000000000006',
    [STATUSES.REJECTED]: '53000000-0000-4000-8000-000000000007',
    [STATUSES.DUPLICATE]: '53000000-0000-4000-8000-000000000008',
  },
});
const FIXTURE_USERS = [
  {
    key: 'admin',
    id: '11000000-0000-4000-8000-000000000001',
    full_name: 'QA Administrator',
    email: 'admin@forestshield.test',
    role: ROLES.ADMIN,
    role_id: LOOKUP_IDS.roles[ROLES.ADMIN],
  },
  {
    key: 'field',
    id: '11000000-0000-4000-8000-000000000002',
    full_name: 'QA Field Monitor',
    email: 'field@forestshield.test',
    role: ROLES.FIELD_PERSONNEL,
    role_id: LOOKUP_IDS.roles[ROLES.FIELD_PERSONNEL],
  },
  {
    key: 'fieldTwo',
    id: '11000000-0000-4000-8000-000000000003',
    full_name: 'QA Second Monitor',
    email: 'field.two@forestshield.test',
    role: ROLES.FIELD_PERSONNEL,
    role_id: LOOKUP_IDS.roles[ROLES.FIELD_PERSONNEL],
  },
  {
    key: 'reporter',
    id: '11000000-0000-4000-8000-000000000004',
    full_name: 'QA Reporter',
    email: 'reporter@forestshield.test',
    role: ROLES.REPORTER,
    role_id: LOOKUP_IDS.roles[ROLES.REPORTER],
  },
  {
    key: 'reporterTwo',
    id: '11000000-0000-4000-8000-000000000005',
    full_name: 'QA Second Reporter',
    email: 'reporter.two@forestshield.test',
    role: ROLES.REPORTER,
    role_id: LOOKUP_IDS.roles[ROLES.REPORTER],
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
  'locations',
  'incident_statuses',
  'severities',
  'categories',
  'roles',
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
}, 30000);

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
  await database('roles').insert([
    { id: LOOKUP_IDS.roles.REPORTER, code: ROLES.REPORTER, name: 'Reporter', description: 'Can submit and manage own incidents.', created_at: now, updated_at: now },
    { id: LOOKUP_IDS.roles.ADMIN, code: ROLES.ADMIN, name: 'Administrator', description: 'Can administer incidents and users.', created_at: now, updated_at: now },
    { id: LOOKUP_IDS.roles.FIELD_PERSONNEL, code: ROLES.FIELD_PERSONNEL, name: 'Field Personnel', description: 'Can act on assigned incidents.', created_at: now, updated_at: now },
  ]);
  await database('categories').insert([
    { id: LOOKUP_IDS.categories.TREE_CUTTING, code: CATEGORIES.TREE_CUTTING, name: 'Tree Cutting', description: 'Unauthorized or unlawful tree cutting.', created_at: now, updated_at: now },
    { id: LOOKUP_IDS.categories.WASTE_DUMPING, code: CATEGORIES.WASTE_DUMPING, name: 'Waste Dumping', description: 'Improper disposal of waste.', created_at: now, updated_at: now },
    { id: LOOKUP_IDS.categories.FALLEN_TREE, code: CATEGORIES.FALLEN_TREE, name: 'Fallen Tree', description: 'A fallen tree obstructing access or creating a hazard.', created_at: now, updated_at: now },
    { id: LOOKUP_IDS.categories.FIRE_HAZARD, code: CATEGORIES.FIRE_HAZARD, name: 'Fire Hazard', description: 'Smoke, fire, or dangerous dry vegetation.', created_at: now, updated_at: now },
  ]);
  await database('severities').insert([
    { id: LOOKUP_IDS.severities.LOW, code: SEVERITIES.LOW, name: 'Low', priority_level: 1, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.severities.MEDIUM, code: SEVERITIES.MEDIUM, name: 'Medium', priority_level: 2, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.severities.HIGH, code: SEVERITIES.HIGH, name: 'High', priority_level: 3, created_at: now, updated_at: now },
  ]);
  await database('incident_statuses').insert([
    { id: LOOKUP_IDS.statuses.SUBMITTED, code: STATUSES.SUBMITTED, name: 'Submitted', is_terminal: false, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.UNDER_REVIEW, code: STATUSES.UNDER_REVIEW, name: 'Under Review', is_terminal: false, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.ASSIGNED, code: STATUSES.ASSIGNED, name: 'Assigned', is_terminal: false, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.IN_PROGRESS, code: STATUSES.IN_PROGRESS, name: 'In Progress', is_terminal: false, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.RESOLVED, code: STATUSES.RESOLVED, name: 'Resolved', is_terminal: true, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.REFERRED, code: STATUSES.REFERRED, name: 'Referred', is_terminal: true, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.REJECTED, code: STATUSES.REJECTED, name: 'Rejected', is_terminal: true, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.DUPLICATE, code: STATUSES.DUPLICATE, name: 'Duplicate', is_terminal: true, created_at: now, updated_at: now },
  ]);
  await database('users').insert(FIXTURE_USERS.map(({ key, role, ...user }) => ({
    ...user,
    password_hash: passwordHash,
    is_active: true,
    created_at: now,
    updated_at: now,
  })));
  global.testFixtures.tokens = Object.fromEntries(
    FIXTURE_USERS.map((user) => [user.key, signAccessToken(user)]),
  );
}, 30000);

afterAll(async () => {
  await database.destroy();
  await fs.rm(testUploadDir, { recursive: true, force: true });
});
