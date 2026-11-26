'use strict';

const { ROLES } = require('../config/constants');
const AppError = require('../utils/AppError');
const dashboardRepository = require('../repositories/dashboard.repository');

async function getSummary(user) {
  if (user.role !== ROLES.ADMIN) {
    throw new AppError(403, 'FORBIDDEN', 'Administrator access is required.');
  }
  return dashboardRepository.getSummary();
}

module.exports = { getSummary };
