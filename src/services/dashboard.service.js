'use strict';
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.
const dashboardRepository = require('../repositories/dashboard.repository'); // Provides knex persistence operations for dashboard data.

async function getSummary(user) {
  if (user.role !== ROLES.ADMIN) {
    throw new AppError(403, 'FORBIDDEN', 'Administrator access is required.');
  }
  return dashboardRepository.getSummary();
}

module.exports = { getSummary };
