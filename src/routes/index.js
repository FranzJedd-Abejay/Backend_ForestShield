'use strict';

const express = require('express');
const authRoutes = require('./auth.routes');
const assignmentRoutes = require('./assignment.routes');
const dashboardRoutes = require('./dashboard.routes');
const fieldUpdateRoutes = require('./fieldUpdate.routes');
const healthRoutes = require('./health.routes');
const incidentRoutes = require('./incident.routes');
const photoRoutes = require('./photo.routes');
const userRoutes = require('./user.routes');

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
