'use strict';
const dashboardService = require('../services/dashboard.service'); // Provides business operations for dashboard workflows.

async function summary(req, res) {
  const data = await dashboardService.getSummary(req.user);
  return res.status(200).json({ success: true, data });
}

module.exports = { summary };
