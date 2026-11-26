'use strict';

exports.up = async function up(knex) {
  await knex.schema.createTable('status_history', (table) => {
    table.charset('utf8mb4');
    table.bigIncrements('id').primary();
    table.specificType('incident_id', 'CHAR(36)').notNullable()
      .references('id').inTable('incidents').onDelete('CASCADE');
    table.string('from_status', 20).nullable();
    table.string('to_status', 20).notNullable();
    table.specificType('changed_by', 'CHAR(36)').notNullable()
      .references('id').inTable('users').onDelete('RESTRICT');
    table.string('reason', 500).nullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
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
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('status_history');
};
