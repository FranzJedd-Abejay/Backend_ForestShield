'use strict';
const express = require('express'); // Provides the http application and router framework.
const authRoutes = require('./auth.routes'); // Provides the express routes for this api area.
const assignmentRoutes = require('./assignment.routes'); // Provides the express routes for this api area.
const dashboardRoutes = require('./dashboard.routes'); // Provides the express routes for this api area.
const fieldUpdateRoutes = require('./fieldUpdate.routes'); // Provides the express routes for this api area.
const healthRoutes = require('./health.routes'); // Provides the express routes for this api area.
const incidentRoutes = require('./incident.routes'); // Provides the express routes for this api area.
const photoRoutes = require('./photo.routes'); // Provides the express routes for this api area.
const userRoutes = require('./user.routes'); // Provides the express routes for this api area.

const router = express.Router();

router.use(healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/incidents', incidentRoutes);
router.use('/incidents', assignmentRoutes);
router.use('/incidents', fieldUpdateRoutes);
router.use('/incidents', photoRoutes);
router.use('/dashboard', dashboardRoutes);

module.exports = router;
