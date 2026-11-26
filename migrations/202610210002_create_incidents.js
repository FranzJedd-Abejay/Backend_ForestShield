'use strict';

exports.up = async function up(knex) {
  await knex.schema.createTable('incidents', (table) => {
    table.charset('utf8mb4');
    table.specificType('id', 'CHAR(36)').primary();
    table.string('reference_no', 20).notNullable().unique();
    table.specificType('reporter_id', 'CHAR(36)').notNullable()
      .references('id').inTable('users').onDelete('RESTRICT');
    table.specificType('duplicate_of_id', 'CHAR(36)').nullable()
      .references('id').inTable('incidents').onDelete('SET NULL');
    table.string('title', 150).notNullable();
    table.text('description').notNullable();
    table.string('category', 20).notNullable();
    table.string('severity', 10).nullable();
    table.string('status', 20).notNullable().defaultTo('SUBMITTED');
    table.decimal('latitude', 9, 6).nullable();
    table.decimal('longitude', 9, 6).nullable();
    table.string('location_description', 255).nullable();
    table.string('barangay', 100).nullable();
    table.string('municipality', 100).nullable();
    table.boolean('is_anonymous').notNullable().defaultTo(false);
    table.string('referred_to', 150).nullable();
    table.string('rejection_reason', 255).nullable();
    table.text('resolution_summary').nullable();
    table.timestamp('occurred_at').nullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('resolved_at').nullable();
    table.timestamp('deleted_at').nullable();
    table.index(['latitude', 'longitude'], 'idx_incidents_coordinates');
    table.index('status', 'idx_incidents_status');
    table.index('category', 'idx_incidents_category');
    table.index('reporter_id', 'idx_incidents_reporter_id');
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
           BINARY 'RESOLVED', BINARY 'REFERRED', BINARY 'REJECTED', BINARY 'DUPLICATE')),
      ADD CONSTRAINT incidents_latitude_range_check
        CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
      ADD CONSTRAINT incidents_longitude_range_check
        CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
  `);
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('incidents');
};
