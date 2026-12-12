'use strict';

/**
 * @file src/repositories/location.repository.js
 * @framework Knex.js
 * @layer Repository
 * @description Creates and resolves normalized location records.
 * @signature locationRepository.findOrCreate(location, executor)
 * @relationships
 *   - `node:crypto`: Provides cryptographic UUID generation.
 *   - `../config/database`: Provides the shared knex database instance.
 *   - `locations`: Stores normalized incident location attributes.
 */

const { randomUUID } = require('node:crypto'); // Provides cryptographic UUID generation.
const database = require('../config/database'); // Provides the shared knex database instance.

function locationValues(location) {
  return {
    location_description: location.location_description ?? null,
    barangay: location.barangay ?? null,
    municipality: location.municipality ?? null,
  };
}

async function findOrCreate(location, executor = database) {
  const values = locationValues(location);
  let row = await executor('locations')
    .where((builder) => {
      builder.whereNull('location_description');
      if (values.location_description !== null) {
        builder.orWhere('location_description', values.location_description);
      }
    })
    .where((builder) => {
      builder.whereNull('barangay');
      if (values.barangay !== null) {
        builder.orWhere('barangay', values.barangay);
      }
    })
    .where((builder) => {
      builder.whereNull('municipality');
      if (values.municipality !== null) {
        builder.orWhere('municipality', values.municipality);
      }
    })
    .first();

  if (!row) {
    const id = randomUUID();
    await executor('locations').insert({ id, ...values });
    row = await executor('locations').where({ id }).first();
  }
  if (!row) {
    throw new Error('Location could not be reloaded.');
  }
  return row;
}

module.exports = {
  findOrCreate,
};
