'use strict';

const database = require('../config/database');
const AppError = require('../utils/AppError');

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
