'use strict';
const rateLimit = require('express-rate-limit'); // Limits repeated http requests.

function createRateLimiter(limit) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler(req, res) {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please try again later.',
        },
      });
    },
  });
}

module.exports = {
  apiRateLimiter: createRateLimiter(100),
  authRateLimiter: createRateLimiter(10),
};
