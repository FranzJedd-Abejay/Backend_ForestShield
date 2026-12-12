'use strict';
const { randomUUID } = require('node:crypto'); // Provides cryptographic and secure random-value utilities.
const database = require('../config/database'); // Provides the shared knex database instance.

async function countByIncidentId(incidentId, executor = database) {
  const row = await executor('incident_photos')
    .where({ incident_id: incidentId })
    .count({ total: '*' })
    .first();
  return Number(row.total);
}

async function createPhoto(fields, executor = database) {
  const id = randomUUID();
  await executor('incident_photos').insert({ ...fields, id });
  const photo = await executor('incident_photos')
    .select('id', 'incident_id', 'uploaded_by', 'file_url', 'storage_key', 'mime_type', 'file_size_bytes', 'created_at')
    .where({ id })
    .first();
  if (!photo) {
    throw new Error('Inserted photo could not be reloaded.');
  }
  return photo;
}

async function listByIncidentId(incidentId, executor = database) {
  return executor('incident_photos')
    .select('id', 'file_url', 'mime_type', 'file_size_bytes', 'created_at')
    .where({ incident_id: incidentId })
    .orderBy('created_at', 'asc')
    .orderBy('id', 'asc');
}

async function findById(incidentId, photoId, executor = database, { forUpdate = false } = {}) {
  let query = executor('incident_photos')
    .select('id', 'incident_id', 'uploaded_by', 'file_url', 'storage_key', 'mime_type', 'file_size_bytes', 'created_at')
    .where({ incident_id: incidentId, id: photoId });
  if (forUpdate) {
    query = query.forUpdate();
  }
  return query.first();
}

async function deleteById(photoId, executor = database) {
  return executor('incident_photos').where({ id: photoId }).delete();
}

module.exports = {
  countByIncidentId,
  createPhoto,
  listByIncidentId,
  findById,
  deleteById,
};
