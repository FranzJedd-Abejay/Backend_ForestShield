'use strict';

const express = require('express');
const authenticateJWT = require('../middlewares/authenticateJWT');
const authorizeRoles = require('../middlewares/authorizeRoles');
const validateRequest = require('../middlewares/validateRequest');
const { ROLES } = require('../config/constants');
const assignmentController = require('../controllers/assignment.controller');
const assignmentValidator = require('../validators/assignment.validator');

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
