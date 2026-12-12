'use strict';
const express = require('express'); // Provides the http application and router framework.
const authenticateJWT = require('../middlewares/authenticateJWT'); // Authenticates requests using jwt bearer tokens.
const authorizeRoles = require('../middlewares/authorizeRoles'); // Enforces role-based authorization.
const validateRequest = require('../middlewares/validateRequest'); // Handles request validation results.
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const assignmentController = require('../controllers/assignment.controller'); // Provides http handlers for assignment requests.
const assignmentValidator = require('../validators/assignment.validator'); // Provides request validation rules for assignment endpoints.

const router = express.Router();

router.post(
  '/:id/assignments',
  authenticateJWT,
  authorizeRoles(ROLES.ADMIN),
  assignmentValidator.create,
  validateRequest,
  assignmentController.create,
);
router.get(
  '/:id/assignments',
  authenticateJWT,
  assignmentValidator.id,
  validateRequest,
  assignmentController.list,
);
router.patch(
  '/:id/assignments/:assignmentId',
  authenticateJWT,
  authorizeRoles(ROLES.ADMIN),
  assignmentValidator.update,
  validateRequest,
  assignmentController.update,
);

module.exports = router;
