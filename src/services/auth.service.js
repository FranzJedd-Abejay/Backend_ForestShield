'use strict';

/**
 * @file src/services/auth.service.js
 * @framework Express.js + Knex.js
 * @layer Service
 * @description Applies authentication workflows and coordinates transactional account/token persistence.
 * @signature async authentication operations / database.transaction(...)
 * @relationships
 *   - `node:crypto`: Provides hashing and UUID utilities.
 *   - `bcrypt / jsonwebtoken`: Provide password and token operations.
 *   - `../repositories/lookup.repository`: Resolves normalized role IDs.
 *   - `../repositories/user.repository`: Persists normalized user records.
 *   - `../repositories/refreshToken.repository`: Persists refresh tokens.
 */

const { createHash, randomUUID } = require('node:crypto'); // Provides cryptographic and secure random-value utilities.
const bcrypt = require('bcrypt'); // Hashes and verifies user passwords.
const jwt = require('jsonwebtoken'); // Signs and verifies jwt access tokens.
const database = require('../config/database'); // Provides the shared knex database instance.
const env = require('../config/env'); // Provides validated runtime environment configuration.
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const lookupRepository = require('../repositories/lookup.repository'); // Resolves normalized lookup records.
const refreshTokenRepository = require('../repositories/refreshToken.repository'); // Provides knex persistence operations for refreshtoken data.
const userRepository = require('../repositories/user.repository'); // Provides knex persistence operations for user data.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.

const PASSWORD_HASH_COST = 12;
const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

function hashRefreshToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function createTokenClaims(user, expiresIn, additionalClaims = {}) {
  const issuedAt = Math.floor(Date.now() / 1000);
  return {
    ...additionalClaims,
    sub: user.id,
    iat: issuedAt,
    exp: issuedAt + expiresIn,
  };
}

async function issueTokenPair(user, executor) {
  const accessToken = jwt.sign(
    createTokenClaims(user, ACCESS_TOKEN_TTL_SECONDS, { role: user.role }),
    env.JWT_ACCESS_SECRET,
    { algorithm: 'HS256' }
  );
  const refreshClaims = createTokenClaims(user, REFRESH_TOKEN_TTL_SECONDS, {
    jti: randomUUID(),
    token_use: 'refresh',
  });
  const refreshToken = jwt.sign(refreshClaims, env.JWT_REFRESH_SECRET, { algorithm: 'HS256' });

  await refreshTokenRepository.createRefreshToken({
    user_id: user.id,
    token_hash: hashRefreshToken(refreshToken),
    expires_at: new Date(refreshClaims.exp * 1000),
  }, executor);

  return {
    user,
    accessToken,
    refreshToken,
    tokenType: 'Bearer',
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
  };
}

function invalidCredentials() {
  return new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
}

function invalidRefreshToken() {
  return new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired.');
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

async function register(input) {
  validatePassword(input.password);
  const email = input.email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(input.password, PASSWORD_HASH_COST);

  try {
    return await database.transaction(async (trx) => {
      const existing = await userRepository.findByEmailForAuth(email, trx);
      if (existing) {
        throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
      }

      const role = await lookupRepository.findRoleByCode(ROLES.REPORTER, trx);
      if (!role) {
        throw new AppError(500, 'LOOKUP_NOT_FOUND', 'The reporter role is unavailable.');
      }
      const user = await userRepository.createUser({
        full_name: input.full_name.trim(),
        email,
        password_hash: passwordHash,
        phone: input.phone ? input.phone.trim() : null,
        role_id: role.id,
      }, trx);
      return issueTokenPair(user, trx);
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
    }
    throw error;
  }
}

async function login(input) {
  const email = input.email.trim().toLowerCase();
  const user = await userRepository.findByEmailForAuth(email);
  const passwordMatches = user
    ? await bcrypt.compare(input.password, user.password_hash)
    : false;

  if (!user || !user.is_active || !passwordMatches) {
    throw invalidCredentials();
  }

  return database.transaction(async (trx) => {
    const updatedUser = await userRepository.updateLastLogin(user.id, new Date(), trx);
    return issueTokenPair(updatedUser, trx);
  });
}

async function refresh(refreshToken) {
  let claims;
  try {
    claims = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw invalidRefreshToken();
  }
  if (
    !claims
    || typeof claims !== 'object'
    || claims.token_use !== 'refresh'
    || typeof claims.sub !== 'string'
    || typeof claims.jti !== 'string'
  ) {
    throw invalidRefreshToken();
  }

  const tokenHash = hashRefreshToken(refreshToken);
  return database.transaction(async (trx) => {
    const storedToken = await refreshTokenRepository.findByHash(tokenHash, trx, true);
    if (
      !storedToken
      || storedToken.user_id !== claims.sub
      || storedToken.revoked_at
      || new Date(storedToken.expires_at).getTime() <= Date.now()
    ) {
      throw invalidRefreshToken();
    }

    const user = await userRepository.findById(storedToken.user_id, trx);
    if (!user || !user.is_active) {
      throw invalidRefreshToken();
    }

    await refreshTokenRepository.revokeById(storedToken.id, new Date(), trx);
    return issueTokenPair(user, trx);
  });
}

async function logout(refreshToken) {
  await refreshTokenRepository.revokeByHash(hashRefreshToken(refreshToken), new Date());
  return { revoked: true };
}

async function getCurrentUser(id) {
  const user = await userRepository.findById(id);
  if (!user || !user.is_active) {
    throw new AppError(401, 'UNAUTHORIZED', 'A valid access token is required.');
  }
  return user;
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  getCurrentUser,
};
