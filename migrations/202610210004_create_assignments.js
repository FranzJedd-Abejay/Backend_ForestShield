'use strict';

exports.up = async function up(knex) {
  const assignmentsExists = await knex.schema.hasTable('assignments');
  if (assignmentsExists) {
    const markerExists = await knex.schema.hasColumn('assignments', 'active_assignment_marker');
    if (!markerExists) {
      await knex.raw(`
        ALTER TABLE assignments
          ADD COLUMN active_assignment_marker
            TINYINT GENERATED ALWAYS AS (IF(is_active = 1, 1, NULL)) STORED
      `);
    }

    const [indexes] = await knex.raw(`
      SELECT 1
      FROM information_schema.statistics
      WHERE table_schema = DATABASE()
        AND table_name = 'assignments'
        AND index_name = 'idx_assignments_one_active_per_incident'
      LIMIT 1
    `);
    if (indexes.length === 0) {
      await knex.raw(`
        CREATE UNIQUE INDEX idx_assignments_one_active_per_incident
          ON assignments (incident_id, active_assignment_marker)
      `);
    }
    return;
  }

  await knex.schema.createTable('assignments', (table) => {
    table.charset('utf8mb4');
    table.specificType('id', 'CHAR(36)').primary();
    table.specificType('incident_id', 'CHAR(36)').notNullable()
      .references('id').inTable('incidents').onDelete('CASCADE');
    table.specificType('field_personnel_id', 'CHAR(36)').notNullable()
      .references('id').inTable('users').onDelete('RESTRICT');
    table.specificType('assigned_by', 'CHAR(36)').notNullable()
      .references('id').inTable('users').onDelete('RESTRICT');
    table.text('instructions').nullable();
    table.date('due_date').nullable();
    table.boolean('is_active').notNullable().defaultTo(true);
    table.specificType(
      'active_assignment_marker',
      'TINYINT GENERATED ALWAYS AS (IF(is_active = 1, 1, NULL)) STORED'
    );
    table.timestamp('assigned_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('completed_at').nullable();
    table.unique(
      ['incident_id', 'active_assignment_marker'],
      'idx_assignments_one_active_per_incident'
    );
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('assignments');
};
