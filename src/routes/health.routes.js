'use strict';
const express = require('express'); // Provides the http application and router framework.
const healthController = require('../controllers/health.controller'); // Provides http handlers for health requests.

const router = express.Router();

router.get('/health', healthController.health);

module.exports = router;
