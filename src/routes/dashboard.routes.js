'use strict';

const express = require('express');
const authenticateJWT = require('../middlewares/authenticateJWT');
const authorizeRoles = require('../middlewares/authorizeRoles');
const { ROLES } = require('../config/constants');
const dashboardController = require('../controllers/dashboard.controller');

const router = express.Router();
router.get('/summary', authenticateJWT, authorizeRoles(ROLES.ADMIN), dashboardController.summary);

module.exports = router;
