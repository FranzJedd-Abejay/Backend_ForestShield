'use strict';
const jwt = require('jsonwebtoken'); // Signs and verifies jwt access tokens.
const env = require('../config/env'); // Provides validated runtime environment configuration.
const userRepository = require('../repositories/user.repository'); // Provides knex persistence operations for user data.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.

function unauthorized() {
  return new AppError(401, 'UNAUTHORIZED', 'A valid access token is required.');
}

async function authenticateJWT(req, res, next) {
  const authorization = req.get('authorization');
  const match = typeof authorization === 'string'
    ? authorization.match(/^Bearer\s+([^\s]+)$/i)
    : null;
  if (!match) {
    return next(unauthorized());
  }

  let claims;
  try {
    claims = jwt.verify(match[1], env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
  } catch {
    return next(unauthorized());
  }
  if (!claims || typeof claims !== 'object' || typeof claims.sub !== 'string') {
    return next(unauthorized());
  }

  const user = await userRepository.findById(claims.sub);
  if (!user || !user.is_active) {
    return next(unauthorized());
  }

  req.user = { id: user.id, role: user.role };
  return next();
}

module.exports = authenticateJWT;
