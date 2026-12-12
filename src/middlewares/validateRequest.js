'use strict';
const { validationResult } = require('express-validator'); // Provides declarative request validation chains.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.

function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const details = result.array({ onlyFirstError: true }).map((error) => ({
    field: error.path || error.param,
    message: error.msg,
  }));
  return next(new AppError(
    400,
    'VALIDATION_ERROR',
    'Request validation failed.',
    details
  ));
}

module.exports = validateRequest;
