'use strict';

exports.up = async function up(knex) {
  await knex.schema.createTable('incident_photos', (table) => {
    table.charset('utf8mb4');
    table.specificType('id', 'CHAR(36)').primary();
    table.specificType('incident_id', 'CHAR(36)').notNullable()
      .references('id').inTable('incidents').onDelete('CASCADE');
    table.specificType('uploaded_by', 'CHAR(36)').notNullable()
      .references('id').inTable('users').onDelete('RESTRICT');
    table.string('file_url', 500).notNullable();
    table.string('storage_key', 255).notNullable().unique();
    table.string('mime_type', 50).notNullable();
    table.integer('file_size_bytes').notNullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });

  await knex.raw(`
    ALTER TABLE incident_photos
      ADD CONSTRAINT incident_photos_mime_type_check
        CHECK (BINARY mime_type IN (BINARY 'image/jpeg', BINARY 'image/png', BINARY 'image/webp')),
      ADD CONSTRAINT incident_photos_file_size_check
        CHECK (file_size_bytes BETWEEN 1 AND 5242880)
  `);
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('incident_photos');
};
