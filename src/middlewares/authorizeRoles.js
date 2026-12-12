'use strict';
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.

function authorizeRoles(...roles) {
  const validRoles = new Set(Object.values(ROLES));
  if (roles.length === 0 || roles.some((role) => !validRoles.has(role))) {
    throw new TypeError('authorizeRoles requires one or more valid role constants.');
  }

  return function roleAuthorization(req, res, next) {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to access this resource.'));
    }
    return next();
  };
}

module.exports = authorizeRoles;
