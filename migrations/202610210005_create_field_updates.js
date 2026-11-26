'use strict';

exports.up = async function up(knex) {
  await knex.schema.createTable('field_updates', (table) => {
    table.charset('utf8mb4');
    table.specificType('id', 'CHAR(36)').primary();
    table.specificType('assignment_id', 'CHAR(36)').notNullable()
      .references('id').inTable('assignments').onDelete('RESTRICT');
    table.specificType('author_id', 'CHAR(36)').notNullable()
      .references('id').inTable('users').onDelete('RESTRICT');
    table.string('update_type', 20).notNullable();
    table.text('notes').notNullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.raw(`
    ALTER TABLE field_updates
      ADD CONSTRAINT field_updates_update_type_check
        CHECK (BINARY update_type IN (BINARY 'OBSERVATION', BINARY 'ACTION_TAKEN'))
  `);
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('field_updates');
};
