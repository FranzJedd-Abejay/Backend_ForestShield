'use strict';

exports.up = async function up(knex) {
  await knex.schema.createTable('users', (table) => {
    table.charset('utf8mb4');
    table.specificType('id', 'CHAR(36)').primary();
    table.string('full_name', 120).notNullable();
    table.string('email', 255).notNullable().unique();
    table.string('password_hash', 255).notNullable();
    table.string('phone', 20).nullable();
    table.string('role', 20).notNullable().defaultTo('REPORTER');
    table.boolean('is_active').notNullable().defaultTo(true);
    table.timestamp('last_login_at').nullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.raw(`
    ALTER TABLE users
      ADD CONSTRAINT users_email_lowercase_check
        CHECK (BINARY email = BINARY LOWER(email)),
      ADD CONSTRAINT users_role_check
        CHECK (BINARY role IN (BINARY 'REPORTER', BINARY 'ADMIN', BINARY 'FIELD_PERSONNEL'))
  `);
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('users');
};
