'use strict';

/**
 * @file migrations/202612120002_normalize_users_incidents_and_history.js
 * @framework Knex.js
 * @layer Migration
 * @description Replaces denormalized code and location columns with foreign-key references.
 * @signature exports.up(knex) / exports.down(knex)
 * @relationships
 *   - `users -> roles`
 *   - `incidents -> categories / severities / incident_statuses / locations`
 *   - `status_history -> incident_statuses`
 */

const { randomUUID } = require('node:crypto'); // Provides UUID generation for migrated location rows.

const LOOKUP_IDS = Object.freeze({
  roles: {
    REPORTER: '50000000-0000-4000-8000-000000000001',
    ADMIN: '50000000-0000-4000-8000-000000000002',
    FIELD_PERSONNEL: '50000000-0000-4000-8000-000000000003',
  },
  categories: {
    TREE_CUTTING: '51000000-0000-4000-8000-000000000001',
    WASTE_DUMPING: '51000000-0000-4000-8000-000000000002',
    FALLEN_TREE: '51000000-0000-4000-8000-000000000003',
    FIRE_HAZARD: '51000000-0000-4000-8000-000000000004',
  },
  severities: {
    LOW: '52000000-0000-4000-8000-000000000001',
    MEDIUM: '52000000-0000-4000-8000-000000000002',
    HIGH: '52000000-0000-4000-8000-000000000003',
  },
  statuses: {
    SUBMITTED: '53000000-0000-4000-8000-000000000001',
    UNDER_REVIEW: '53000000-0000-4000-8000-000000000002',
    ASSIGNED: '53000000-0000-4000-8000-000000000003',
    IN_PROGRESS: '53000000-0000-4000-8000-000000000004',
    RESOLVED: '53000000-0000-4000-8000-000000000005',
    REFERRED: '53000000-0000-4000-8000-000000000006',
    REJECTED: '53000000-0000-4000-8000-000000000007',
    DUPLICATE: '53000000-0000-4000-8000-000000000008',
  },
});

async function seedLookups(knex) {
  const now = new Date();
  await knex('roles').insert([
    { id: LOOKUP_IDS.roles.REPORTER, code: 'REPORTER', name: 'Reporter', description: 'Can submit and manage own incidents.', created_at: now, updated_at: now },
    { id: LOOKUP_IDS.roles.ADMIN, code: 'ADMIN', name: 'Administrator', description: 'Can administer incidents and users.', created_at: now, updated_at: now },
    { id: LOOKUP_IDS.roles.FIELD_PERSONNEL, code: 'FIELD_PERSONNEL', name: 'Field Personnel', description: 'Can act on assigned incidents.', created_at: now, updated_at: now },
  ]);
  await knex('categories').insert([
    { id: LOOKUP_IDS.categories.TREE_CUTTING, code: 'TREE_CUTTING', name: 'Tree Cutting', description: 'Unauthorized or unlawful tree cutting.', created_at: now, updated_at: now },
    { id: LOOKUP_IDS.categories.WASTE_DUMPING, code: 'WASTE_DUMPING', name: 'Waste Dumping', description: 'Improper disposal of waste.', created_at: now, updated_at: now },
    { id: LOOKUP_IDS.categories.FALLEN_TREE, code: 'FALLEN_TREE', name: 'Fallen Tree', description: 'A fallen tree obstructing access or creating a hazard.', created_at: now, updated_at: now },
    { id: LOOKUP_IDS.categories.FIRE_HAZARD, code: 'FIRE_HAZARD', name: 'Fire Hazard', description: 'Smoke, fire, or dangerous dry vegetation.', created_at: now, updated_at: now },
  ]);
  await knex('severities').insert([
    { id: LOOKUP_IDS.severities.LOW, code: 'LOW', name: 'Low', priority_level: 1, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.severities.MEDIUM, code: 'MEDIUM', name: 'Medium', priority_level: 2, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.severities.HIGH, code: 'HIGH', name: 'High', priority_level: 3, created_at: now, updated_at: now },
  ]);
  await knex('incident_statuses').insert([
    { id: LOOKUP_IDS.statuses.SUBMITTED, code: 'SUBMITTED', name: 'Submitted', is_terminal: false, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.UNDER_REVIEW, code: 'UNDER_REVIEW', name: 'Under Review', is_terminal: false, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.ASSIGNED, code: 'ASSIGNED', name: 'Assigned', is_terminal: false, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.IN_PROGRESS, code: 'IN_PROGRESS', name: 'In Progress', is_terminal: false, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.RESOLVED, code: 'RESOLVED', name: 'Resolved', is_terminal: true, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.REFERRED, code: 'REFERRED', name: 'Referred', is_terminal: true, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.REJECTED, code: 'REJECTED', name: 'Rejected', is_terminal: true, created_at: now, updated_at: now },
    { id: LOOKUP_IDS.statuses.DUPLICATE, code: 'DUPLICATE', name: 'Duplicate', is_terminal: true, created_at: now, updated_at: now },
  ]);
}

exports.up = async function up(knex) {
  await seedLookups(knex);

  await knex.schema.alterTable('users', (table) => {
    table.specificType('role_id', 'CHAR(36)').nullable()
      .references('id').inTable('roles').onDelete('RESTRICT').withKeyName('users_role_id_foreign');
  });
  await knex.raw(`
    UPDATE users
    INNER JOIN roles ON roles.code = users.role
    SET users.role_id = roles.id
  `);
  await knex.raw('ALTER TABLE users DROP CHECK users_role_check');
  await knex.schema.alterTable('users', (table) => {
    table.dropColumn('role');
    table.specificType('role_id', 'CHAR(36)').notNullable().alter();
  });

  await knex.schema.alterTable('incidents', (table) => {
    table.specificType('category_id', 'CHAR(36)').nullable()
      .references('id').inTable('categories').onDelete('RESTRICT').withKeyName('incidents_category_id_foreign');
    table.specificType('severity_id', 'CHAR(36)').nullable()
      .references('id').inTable('severities').onDelete('RESTRICT').withKeyName('incidents_severity_id_foreign');
    table.specificType('status_id', 'CHAR(36)').nullable()
      .references('id').inTable('incident_statuses').onDelete('RESTRICT').withKeyName('incidents_status_id_foreign');
    table.specificType('location_id', 'CHAR(36)').nullable()
      .references('id').inTable('locations').onDelete('RESTRICT').withKeyName('incidents_location_id_foreign');
  });

  const locations = await knex('incidents')
    .select('location_description', 'barangay', 'municipality')
    .groupBy('location_description', 'barangay', 'municipality');
  if (locations.length > 0) {
    await knex('locations').insert(locations.map((location) => ({
      id: randomUUID(),
      ...location,
    })));
  }
  await knex.raw(`
    UPDATE incidents
    INNER JOIN categories ON categories.code = incidents.category
    INNER JOIN incident_statuses ON incident_statuses.code = incidents.status
    LEFT JOIN severities ON severities.code = incidents.severity
    INNER JOIN locations
      ON locations.location_description <=> incidents.location_description
     AND locations.barangay <=> incidents.barangay
     AND locations.municipality <=> incidents.municipality
    SET incidents.category_id = categories.id,
        incidents.severity_id = severities.id,
        incidents.status_id = incident_statuses.id,
        incidents.location_id = locations.id
  `);

  await knex.raw(`
    ALTER TABLE incidents
      DROP CHECK incidents_category_check,
      DROP CHECK incidents_severity_check,
      DROP CHECK incidents_status_check
  `);
  await knex.schema.alterTable('incidents', (table) => {
    table.dropIndex('status', 'idx_incidents_status');
    table.dropIndex('category', 'idx_incidents_category');
    table.dropColumn('category');
    table.dropColumn('severity');
    table.dropColumn('status');
    table.dropColumn('location_description');
    table.dropColumn('barangay');
    table.dropColumn('municipality');
    table.specificType('category_id', 'CHAR(36)').notNullable().alter();
    table.specificType('status_id', 'CHAR(36)').notNullable().alter();
    table.specificType('location_id', 'CHAR(36)').notNullable().alter();
    table.index('status_id', 'idx_incidents_status');
    table.index('category_id', 'idx_incidents_category');
  });

  await knex.schema.alterTable('status_history', (table) => {
    table.specificType('from_status_id', 'CHAR(36)').nullable()
      .references('id').inTable('incident_statuses').onDelete('RESTRICT').withKeyName('status_history_from_status_id_foreign');
    table.specificType('to_status_id', 'CHAR(36)').nullable()
      .references('id').inTable('incident_statuses').onDelete('RESTRICT').withKeyName('status_history_to_status_id_foreign');
  });
  await knex.raw(`
    UPDATE status_history
    LEFT JOIN incident_statuses AS from_status ON from_status.code = status_history.from_status
    INNER JOIN incident_statuses AS to_status ON to_status.code = status_history.to_status
    SET status_history.from_status_id = from_status.id,
        status_history.to_status_id = to_status.id
  `);
  await knex.raw(`
    ALTER TABLE status_history
      DROP CHECK status_history_from_status_check,
      DROP CHECK status_history_to_status_check
  `);
  await knex.schema.alterTable('status_history', (table) => {
    table.dropColumn('from_status');
    table.dropColumn('to_status');
    table.specificType('to_status_id', 'CHAR(36)').notNullable().alter();
  });
};

exports.down = async function down(knex) {
  await knex.schema.alterTable('status_history', (table) => {
    table.dropForeign('from_status_id', 'status_history_from_status_id_foreign');
    table.dropForeign('to_status_id', 'status_history_to_status_id_foreign');
    table.string('from_status', 20).nullable();
    table.string('to_status', 20).nullable();
  });
  await knex.raw(`
    UPDATE status_history
    LEFT JOIN incident_statuses AS from_status ON from_status.id = status_history.from_status_id
    INNER JOIN incident_statuses AS to_status ON to_status.id = status_history.to_status_id
    SET status_history.from_status = from_status.code,
        status_history.to_status = to_status.code
  `);
  await knex.schema.alterTable('status_history', (table) => {
    table.dropColumn('from_status_id');
    table.dropColumn('to_status_id');
    table.string('to_status', 20).notNullable().alter();
  });
  await knex.raw(`
    ALTER TABLE status_history
      ADD CONSTRAINT status_history_from_status_check
        CHECK (from_status IS NULL OR BINARY from_status IN
          (BINARY 'SUBMITTED', BINARY 'UNDER_REVIEW', BINARY 'ASSIGNED', BINARY 'IN_PROGRESS',
           BINARY 'RESOLVED', BINARY 'REFERRED', BINARY 'REJECTED', BINARY 'DUPLICATE')),
      ADD CONSTRAINT status_history_to_status_check
        CHECK (BINARY to_status IN
          (BINARY 'SUBMITTED', BINARY 'UNDER_REVIEW', BINARY 'ASSIGNED', BINARY 'IN_PROGRESS',
           BINARY 'RESOLVED', BINARY 'REFERRED', BINARY 'REJECTED', BINARY 'DUPLICATE'))
  `);

  await knex.schema.alterTable('incidents', (table) => {
    table.dropForeign('category_id', 'incidents_category_id_foreign');
    table.dropForeign('severity_id', 'incidents_severity_id_foreign');
    table.dropForeign('status_id', 'incidents_status_id_foreign');
    table.dropForeign('location_id', 'incidents_location_id_foreign');
    table.dropIndex('status_id', 'idx_incidents_status');
    table.dropIndex('category_id', 'idx_incidents_category');
    table.string('category', 20).nullable();
    table.string('severity', 10).nullable();
    table.string('status', 20).nullable();
    table.string('location_description', 255).nullable();
    table.string('barangay', 100).nullable();
    table.string('municipality', 100).nullable();
  });
  await knex.raw(`
    UPDATE incidents
    INNER JOIN categories ON categories.id = incidents.category_id
    LEFT JOIN severities ON severities.id = incidents.severity_id
    INNER JOIN incident_statuses ON incident_statuses.id = incidents.status_id
    INNER JOIN locations ON locations.id = incidents.location_id
    SET incidents.category = categories.code,
        incidents.severity = severities.code,
        incidents.status = incident_statuses.code,
        incidents.location_description = locations.location_description,
        incidents.barangay = locations.barangay,
        incidents.municipality = locations.municipality
  `);
  await knex.schema.alterTable('incidents', (table) => {
    table.dropColumn('category_id');
    table.dropColumn('severity_id');
    table.dropColumn('status_id');
    table.dropColumn('location_id');
    table.string('category', 20).notNullable().alter();
    table.string('status', 20).notNullable().alter();
    table.index('status', 'idx_incidents_status');
    table.index('category', 'idx_incidents_category');
  });
  await knex.raw(`
    ALTER TABLE incidents
      ADD CONSTRAINT incidents_category_check
        CHECK (BINARY category IN
          (BINARY 'TREE_CUTTING', BINARY 'WASTE_DUMPING', BINARY 'FALLEN_TREE', BINARY 'FIRE_HAZARD')),
      ADD CONSTRAINT incidents_severity_check
        CHECK (severity IS NULL OR BINARY severity IN (BINARY 'LOW', BINARY 'MEDIUM', BINARY 'HIGH')),
      ADD CONSTRAINT incidents_status_check
        CHECK (BINARY status IN
          (BINARY 'SUBMITTED', BINARY 'UNDER_REVIEW', BINARY 'ASSIGNED', BINARY 'IN_PROGRESS',
           BINARY 'RESOLVED', BINARY 'REFERRED', BINARY 'REJECTED', BINARY 'DUPLICATE'))
  `);

  await knex.schema.alterTable('users', (table) => {
    table.dropForeign('role_id', 'users_role_id_foreign');
    table.string('role', 20).nullable();
  });
  await knex.raw(`
    UPDATE users
    INNER JOIN roles ON roles.id = users.role_id
    SET users.role = roles.code
  `);
  await knex.schema.alterTable('users', (table) => {
    table.dropColumn('role_id');
    table.string('role', 20).notNullable().defaultTo('REPORTER').alter();
  });
  await knex.raw(`
    ALTER TABLE users
      ADD CONSTRAINT users_role_check
        CHECK (BINARY role IN (BINARY 'REPORTER', BINARY 'ADMIN', BINARY 'FIELD_PERSONNEL'))
  `);

  await knex.schema.dropTableIfExists('locations');
  await knex.schema.dropTableIfExists('incident_statuses');
  await knex.schema.dropTableIfExists('severities');
  await knex.schema.dropTableIfExists('categories');
  await knex.schema.dropTableIfExists('roles');
};
