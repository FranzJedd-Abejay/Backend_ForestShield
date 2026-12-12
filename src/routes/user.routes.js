'use strict';
const express = require('express'); // Provides the http application and router framework.
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const authenticateJWT = require('../middlewares/authenticateJWT'); // Authenticates requests using jwt bearer tokens.
const authorizeRoles = require('../middlewares/authorizeRoles'); // Enforces role-based authorization.
const validateRequest = require('../middlewares/validateRequest'); // Handles request validation results.
const userController = require('../controllers/user.controller'); // Provides http handlers for user requests.
const userValidator = require('../validators/user.validator'); // Provides request validation rules for user endpoints.

const router = express.Router();

router.use(authenticateJWT, authorizeRoles(ROLES.ADMIN));
router.get('/', userValidator.list, validateRequest, userController.list);
router.post('/', userValidator.create, validateRequest, userController.create);
router.get('/:id', userValidator.id, validateRequest, userController.getById);
router.patch('/:id', userValidator.update, validateRequest, userController.update);
router.delete('/:id', userValidator.id, validateRequest, userController.deactivate);

module.exports = router;
