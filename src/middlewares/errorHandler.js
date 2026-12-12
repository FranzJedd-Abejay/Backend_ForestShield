'use strict';
const env = require('../config/env'); // Provides validated runtime environment configuration.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = Number.isInteger(error.statusCode) ? error.statusCode : error.status;
  let code = error instanceof AppError ? error.code : undefined;
  let message = error.message;
  let details = error.details;

  if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Request body contains invalid JSON.';
  } else if (error.type === 'entity.too.large') {
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request body exceeds the allowed size.';
  }

  if (!Number.isInteger(statusCode) || statusCode < 400 || statusCode > 599) {
    statusCode = 500;
  }
  if (statusCode >= 500) {
    console.error(error);
  }

  const isKnownError = error instanceof AppError;
  const response = {
    success: false,
    error: {
      code: typeof code === 'string' && code ? code : 'INTERNAL_SERVER_ERROR',
      message: env.NODE_ENV === 'production' && statusCode >= 500
        ? 'An unexpected error occurred.'
        : (message || 'An unexpected error occurred.'),
    },
  };

  if (Array.isArray(details) && details.length > 0 && (isKnownError || statusCode < 500)) {
    response.error.details = details;
  }

  return res.status(statusCode).json(response);
}

module.exports = errorHandler;
