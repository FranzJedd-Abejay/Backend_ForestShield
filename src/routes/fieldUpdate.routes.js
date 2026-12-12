'use strict';
const express = require('express'); // Provides the http application and router framework.
const authenticateJWT = require('../middlewares/authenticateJWT'); // Authenticates requests using jwt bearer tokens.
const authorizeRoles = require('../middlewares/authorizeRoles'); // Enforces role-based authorization.
const validateRequest = require('../middlewares/validateRequest'); // Handles request validation results.
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const fieldUpdateController = require('../controllers/fieldUpdate.controller'); // Provides http handlers for fieldupdate requests.
const fieldUpdateValidator = require('../validators/fieldUpdate.validator'); // Provides request validation rules for fieldupdate endpoints.

const router = express.Router();

router.post(
  '/:id/updates',
  authenticateJWT,
  fieldUpdateValidator.create,
  validateRequest,
  fieldUpdateController.create,
);
router.get(
  '/:id/updates',
  authenticateJWT,
  fieldUpdateValidator.id,
  validateRequest,
  fieldUpdateController.list,
);
router.patch(
  '/:id/updates/:updateId',
  authenticateJWT,
  fieldUpdateValidator.update,
  validateRequest,
  fieldUpdateController.update,
);
router.delete(
  '/:id/updates/:updateId',
  authenticateJWT,
  authorizeRoles(ROLES.ADMIN),
  fieldUpdateValidator.updateId,
  validateRequest,
  fieldUpdateController.remove,
);

module.exports = router;
