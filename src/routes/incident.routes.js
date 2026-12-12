'use strict';
const express = require('express'); // Provides the http application and router framework.
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const authenticateJWT = require('../middlewares/authenticateJWT'); // Authenticates requests using jwt bearer tokens.
const authorizeRoles = require('../middlewares/authorizeRoles'); // Enforces role-based authorization.
const validateRequest = require('../middlewares/validateRequest'); // Handles request validation results.
const incidentController = require('../controllers/incident.controller'); // Provides http handlers for incident requests.
const incidentValidator = require('../validators/incident.validator'); // Provides request validation rules for incident endpoints.

const router = express.Router();

router.use(authenticateJWT);
router.get('/', incidentValidator.list, validateRequest, incidentController.list);
router.post(
  '/',
  authorizeRoles(ROLES.REPORTER),
  incidentValidator.create,
  validateRequest,
  incidentController.create
);
router.get('/:id/history', incidentValidator.id, validateRequest, incidentController.history);
router.patch('/:id/status', incidentValidator.changeStatus, validateRequest, incidentController.changeStatus);
router.get('/:id', incidentValidator.id, validateRequest, incidentController.getById);
router.patch('/:id', incidentValidator.update, validateRequest, incidentController.update);
router.delete('/:id', incidentValidator.id, validateRequest, incidentController.remove);

module.exports = router;
