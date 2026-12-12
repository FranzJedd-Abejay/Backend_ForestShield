'use strict';

/**
 * @file src/repositories/user.repository.js
 * @framework Knex.js
 * @layer Repository
 * @description Implements user persistence and joins normalized role definitions.
 * @signature db('users') / Knex query-builder methods
 * @relationships
 *   - `node:crypto`: Provides cryptographic UUID generation.
 *   - `../config/database`: Provides the shared knex database instance.
 *   - `roles`: Provides normalized user role codes.
 */

const { randomUUID } = require('node:crypto'); // Provides cryptographic UUID generation.
const database = require('../config/database'); // Provides the shared knex database instance.

const USER_COLUMNS = [
  'users.id',
  'users.full_name',
  'users.email',
  'users.password_hash',
  'users.phone',
  'roles.code as role',
  'users.is_active',
  'users.last_login_at',
  'users.created_at',
  'users.updated_at',
];

function baseQuery(executor) {
  return executor('users').innerJoin('roles', 'roles.id', 'users.role_id');
}

function toBoolean(value) {
  return value === true || value === 1 || value === '1';
}

function mapUser(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    is_active: toBoolean(row.is_active),
    last_login_at: row.last_login_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function findById(id, executor = database) {
  const row = await baseQuery(executor).select(USER_COLUMNS).where('users.id', id).first();
  return mapUser(row);
}

async function findByIdForUpdate(id, executor = database) {
  const row = await baseQuery(executor).select(USER_COLUMNS).where('users.id', id).forUpdate().first();
  return mapUser(row);
}

async function findByEmailForAuth(email, executor = database) {
  const row = await baseQuery(executor).select(USER_COLUMNS).where('users.email', email).first();
  if (!row) {
    return null;
  }
  return {
    ...mapUser(row),
    password_hash: row.password_hash,
  };
}

async function listUsers(filters, page, limit, executor = database) {
  const query = baseQuery(executor);
  if (filters.role) {
    query.where('roles.code', filters.role);
  }
  if (typeof filters.is_active === 'boolean') {
    query.where('users.is_active', filters.is_active);
  }
  if (filters.q) {
    const term = `%${filters.q.toLowerCase()}%`;
    query.where((builder) => {
      builder.whereRaw('LOWER(users.full_name) LIKE ?', [term])
        .orWhereRaw('LOWER(users.email) LIKE ?', [term]);
    });
  }

  const totalRow = await query.clone().count({ total: '*' }).first();
  const rows = await query.clone()
    .select(USER_COLUMNS.filter((column) => column !== 'users.password_hash'))
    .orderBy('users.created_at', 'desc')
    .orderBy('users.id', 'asc')
    .limit(limit)
    .offset((page - 1) * limit);

  return {
    users: rows.map(mapUser),
    total: Number(totalRow.total),
  };
}

async function createUser(user, executor = database) {
  const id = randomUUID();
  await executor('users').insert({
    id,
    full_name: user.full_name,
    email: user.email,
    password_hash: user.password_hash,
    phone: user.phone,
    role_id: user.role_id,
    is_active: true,
  });

  const created = await findById(id, executor);
  if (!created) {
    throw new Error('Inserted user could not be reloaded.');
  }
  return created;
}

async function updateUser(id, fields, executor = database) {
  await executor('users')
    .where({ id })
    .update({
      ...fields,
      updated_at: new Date(),
    });

  const updated = await findById(id, executor);
  if (!updated) {
    throw new Error('Updated user could not be reloaded.');
  }
  return updated;
}

async function updateLastLogin(id, lastLoginAt, executor = database) {
  await executor('users')
    .where({ id })
    .update({
      last_login_at: lastLoginAt,
      updated_at: lastLoginAt,
    });

  const updated = await findById(id, executor);
  if (!updated) {
    throw new Error('Updated user could not be reloaded.');
  }
  return updated;
}

module.exports = {
  findById,
  findByIdForUpdate,
  findByEmailForAuth,
  listUsers,
  createUser,
  updateUser,
  updateLastLogin,
};
