'use strict';
const express = require('express'); // Provides the http application and router framework.
const authenticateJWT = require('../middlewares/authenticateJWT'); // Authenticates requests using jwt bearer tokens.
const authorizeRoles = require('../middlewares/authorizeRoles'); // Enforces role-based authorization.
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const dashboardController = require('../controllers/dashboard.controller'); // Provides http handlers for dashboard requests.

const router = express.Router();
router.get('/summary', authenticateJWT, authorizeRoles(ROLES.ADMIN), dashboardController.summary);

module.exports = router;
