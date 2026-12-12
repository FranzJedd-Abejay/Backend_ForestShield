'use strict';

/**
 * @file migrations/202612120001_create_lookup_tables_and_locations.js
 * @framework Knex.js
 * @layer Migration
 * @description Creates normalized lookup tables and the reusable locations table.
 * @signature exports.up(knex) / exports.down(knex)
 * @relationships
 *   - `roles`: Provides normalized user role definitions.
 *   - `categories`: Provides normalized incident category definitions.
 *   - `severities`: Provides normalized incident severity definitions.
 *   - `incident_statuses`: Provides normalized incident status definitions.
 *   - `locations`: Stores normalized incident location attributes.
 */

function createLookupTable(knex, tableName, columns) {
  return knex.schema.createTable(tableName, (table) => {
    table.charset('utf8mb4');
    table.specificType('id', 'CHAR(36)').primary();
    table.string('code', 30).notNullable().unique();
    table.string('name', 100).notNullable();
    columns(table);
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
  });
}

exports.up = async function up(knex) {
  await createLookupTable(knex, 'roles', (table) => {
    table.string('description', 255).nullable();
  });

  await createLookupTable(knex, 'categories', (table) => {
    table.string('description', 255).nullable();
  });

  await createLookupTable(knex, 'severities', (table) => {
    table.integer('priority_level').notNullable();
  });

  await createLookupTable(knex, 'incident_statuses', (table) => {
    table.boolean('is_terminal').notNullable().defaultTo(false);
  });

  await knex.schema.createTable('locations', (table) => {
    table.charset('utf8mb4');
    table.specificType('id', 'CHAR(36)').primary();
    table.string('location_description', 255).nullable();
    table.string('barangay', 100).nullable();
    table.string('municipality', 100).nullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
    table.index(['municipality', 'barangay'], 'idx_locations_municipality_barangay');
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('locations');
  await knex.schema.dropTableIfExists('incident_statuses');
  await knex.schema.dropTableIfExists('severities');
  await knex.schema.dropTableIfExists('categories');
  await knex.schema.dropTableIfExists('roles');
};
