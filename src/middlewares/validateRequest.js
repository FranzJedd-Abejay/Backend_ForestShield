'use strict';

const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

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
