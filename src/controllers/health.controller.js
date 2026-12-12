'use strict';
const database = require('../config/database'); // Provides the shared knex database instance.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.

async function health(req, res, next) {
  try {
    await database.raw('SELECT 1 AS ok');
    return res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        database: 'connected',
      },
    });
  } catch (error) {
    console.error('Health check database query failed.', error);
    return next(new AppError(503, 'DATABASE_UNAVAILABLE', 'The database is unavailable.'));
  }
}

module.exports = { health };
