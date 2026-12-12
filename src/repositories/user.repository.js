'use strict';
const { randomUUID } = require('node:crypto'); // Provides cryptographic and secure random-value utilities.
const database = require('../config/database'); // Provides the shared knex database instance.

const AUTH_COLUMNS = [
  'id',
  'full_name',
  'email',
  'password_hash',
  'phone',
  'role',
  'is_active',
  'last_login_at',
  'created_at',
  'updated_at',
];

const PUBLIC_COLUMNS = [
  'id',
  'full_name',
  'email',
  'phone',
  'role',
  'is_active',
  'last_login_at',
  'created_at',
  'updated_at',
];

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
  const row = await executor('users').select(AUTH_COLUMNS).where({ id }).first();
  return mapUser(row);
}

async function findByIdForUpdate(id, executor = database) {
  const row = await executor('users').select(AUTH_COLUMNS).where({ id }).forUpdate().first();
  return mapUser(row);
}

async function findByEmailForAuth(email, executor = database) {
  const row = await executor('users').select(AUTH_COLUMNS).where({ email }).first();
  if (!row) {
    return null;
  }
  return {
    ...mapUser(row),
    password_hash: row.password_hash,
  };
}

async function listUsers(filters, page, limit, executor = database) {
  const query = executor('users');
  if (filters.role) {
    query.where('role', filters.role);
  }
  if (typeof filters.is_active === 'boolean') {
    query.where('is_active', filters.is_active);
  }
  if (filters.q) {
    const term = `%${filters.q.toLowerCase()}%`;
    query.where((builder) => {
      builder.whereRaw('LOWER(full_name) LIKE ?', [term])
        .orWhereRaw('LOWER(email) LIKE ?', [term]);
    });
  }

  const totalRow = await query.clone().count({ total: '*' }).first();
  const rows = await query.clone()
    .select(PUBLIC_COLUMNS)
    .orderBy('created_at', 'desc')
    .orderBy('id', 'asc')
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
    role: user.role,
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
