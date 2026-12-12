'use strict';

/**
 * @file src/services/user.service.js
 * @framework Express.js + Knex.js
 * @layer Service
 * @description Applies user-management rules and resolves role codes to normalized IDs.
 * @signature async user operations / database.transaction(...)
 * @relationships
 *   - `bcrypt`: Provides password hashing.
 *   - `../repositories/lookup.repository`: Resolves normalized role IDs.
 *   - `../repositories/user.repository`: Persists normalized user records.
 *   - `../repositories/refreshToken.repository`: Revokes refresh tokens.
 */

const bcrypt = require('bcrypt'); // Hashes and verifies user passwords.
const database = require('../config/database'); // Provides the shared knex database instance.
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const lookupRepository = require('../repositories/lookup.repository'); // Resolves normalized role IDs.
const refreshTokenRepository = require('../repositories/refreshToken.repository'); // Provides knex persistence operations for refreshtoken data.
const userRepository = require('../repositories/user.repository'); // Provides knex persistence operations for user data.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.

const PASSWORD_HASH_COST = 12;
const PAGE_DEFAULT = 1;
const LIMIT_DEFAULT = 20;
const LIMIT_MAX = 100;

function isPresent(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function validatePassword(password) {
  if (
    typeof password !== 'string'
    || password.length < 8
    || Buffer.byteLength(password, 'utf8') > 72
    || !/[A-Za-z]/.test(password)
    || !/\d/.test(password)
  ) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Password must be at least 8 characters and contain a letter and a digit.'
    );
  }
}

function normalizePage(value, fallback, maximum) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return fallback;
  }
  return maximum ? Math.min(parsed, maximum) : parsed;
}

function isDuplicateEmailError(error) {
  return error.code === 'ER_DUP_ENTRY';
}

function emailConflict() {
  return new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
}

async function resolveRoleId(code, executor) {
  const role = await lookupRepository.findRoleByCode(code, executor);
  if (!role) {
    throw new AppError(500, 'LOOKUP_NOT_FOUND', `The ${code} role is unavailable.`);
  }
  return role.id;
}

async function list(filters = {}) {
  const page = normalizePage(filters.page, PAGE_DEFAULT);
  const limit = normalizePage(filters.limit, LIMIT_DEFAULT, LIMIT_MAX);
  const result = await userRepository.listUsers({
    role: filters.role,
    is_active: filters.is_active,
    q: filters.q,
  }, page, limit);
  return {
    data: result.users,
    meta: { page, limit, total: result.total },
  };
}

async function getById(id) {
  const user = await userRepository.findById(id);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User was not found.');
  }
  return user;
}

async function create(input) {
  validatePassword(input.password);
  const email = input.email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(input.password, PASSWORD_HASH_COST);

  try {
    return await database.transaction(async (trx) => {
      if (await userRepository.findByEmailForAuth(email, trx)) {
        throw emailConflict();
      }

      const roleId = await resolveRoleId(input.role, trx);
      return userRepository.createUser({
        full_name: input.full_name.trim(),
        email,
        password_hash: passwordHash,
        phone: input.phone ? input.phone.trim() : null,
        role_id: roleId,
      }, trx);
    });
  } catch (error) {
    if (isDuplicateEmailError(error)) {
      throw emailConflict();
    }
    throw error;
  }
}

async function update(id, input) {
  const allowedFields = new Set([
    'full_name',
    'email',
    'phone',
    'role',
    'is_active',
    'password',
  ]);
  const providedFields = Object.keys(input);
  if (providedFields.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'At least one update field is required.');
  }
  if (providedFields.some((field) => !allowedFields.has(field))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Request contains unsupported user fields.');
  }

  return database.transaction(async (trx) => {
    const currentUser = await userRepository.findByIdForUpdate(id, trx);
    if (!currentUser) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User was not found.');
    }

    const fields = {};
    if (isPresent(input, 'full_name')) fields.full_name = input.full_name.trim();
    if (isPresent(input, 'email')) {
      fields.email = input.email.trim().toLowerCase();
      const existing = await userRepository.findByEmailForAuth(fields.email, trx);
      if (existing && existing.id !== id) {
        throw emailConflict();
      }
    }
    if (isPresent(input, 'phone')) fields.phone = input.phone ? input.phone.trim() : null;
    if (isPresent(input, 'role')) fields.role_id = await resolveRoleId(input.role, trx);
    if (isPresent(input, 'is_active')) fields.is_active = input.is_active;
    if (isPresent(input, 'password')) {
      validatePassword(input.password);
      fields.password_hash = await bcrypt.hash(input.password, PASSWORD_HASH_COST);
    }

    try {
      const updatedUser = await userRepository.updateUser(id, fields, trx);
      if (fields.is_active === false) {
        await refreshTokenRepository.revokeActiveForUser(id, new Date(), trx);
      }
      return updatedUser;
    } catch (error) {
      if (isDuplicateEmailError(error)) {
        throw emailConflict();
      }
      throw error;
    }
  });
}

async function deactivate(id) {
  return database.transaction(async (trx) => {
    const currentUser = await userRepository.findByIdForUpdate(id, trx);
    if (!currentUser) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User was not found.');
    }

    const deactivatedAt = new Date();
    const user = await userRepository.updateUser(id, { is_active: false }, trx);
    await refreshTokenRepository.revokeActiveForUser(id, deactivatedAt, trx);
    return user;
  });
}

module.exports = {
  list,
  getById,
  create,
  update,
  deactivate,
};
