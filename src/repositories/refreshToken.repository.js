'use strict';
const { randomUUID } = require('node:crypto'); // Provides cryptographic and secure random-value utilities.
const database = require('../config/database'); // Provides the shared knex database instance.

function mapRefreshToken(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    user_id: row.user_id,
    token_hash: row.token_hash,
    expires_at: row.expires_at,
    revoked_at: row.revoked_at,
    created_at: row.created_at,
  };
}

async function findByHash(tokenHash, executor = database, lock = false) {
  let query = executor('refresh_tokens').where({ token_hash: tokenHash });
  if (lock) {
    query = query.forUpdate();
  }
  return mapRefreshToken(await query.first());
}

async function createRefreshToken(token, executor = database) {
  const id = randomUUID();
  await executor('refresh_tokens').insert({
    id,
    user_id: token.user_id,
    token_hash: token.token_hash,
    expires_at: token.expires_at,
  });

  const created = await executor('refresh_tokens').where({ id }).first();
  if (!created) {
    throw new Error('Inserted refresh token could not be reloaded.');
  }
  return mapRefreshToken(created);
}

async function revokeById(id, revokedAt, executor = database) {
  await executor('refresh_tokens')
    .where({ id })
    .whereNull('revoked_at')
    .update({ revoked_at: revokedAt });

  const updated = await executor('refresh_tokens').where({ id }).first();
  return mapRefreshToken(updated);
}

async function revokeByHash(tokenHash, revokedAt, executor = database) {
  const token = await findByHash(tokenHash, executor);
  if (!token || token.revoked_at) {
    return token;
  }
  return revokeById(token.id, revokedAt, executor);
}

async function revokeActiveForUser(userId, revokedAt, executor = database) {
  const activeTokens = await executor('refresh_tokens')
    .select('id')
    .where({ user_id: userId })
    .whereNull('revoked_at')
    .where('expires_at', '>', revokedAt);

  if (activeTokens.length === 0) {
    return [];
  }

  const tokenIds = activeTokens.map((token) => token.id);
  await executor('refresh_tokens')
    .whereIn('id', tokenIds)
    .whereNull('revoked_at')
    .update({ revoked_at: revokedAt });

  return executor('refresh_tokens').whereIn('id', tokenIds).select('*');
}

module.exports = {
  findByHash,
  createRefreshToken,
  revokeById,
  revokeByHash,
  revokeActiveForUser,
};
