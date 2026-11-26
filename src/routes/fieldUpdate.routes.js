'use strict';

const express = require('express');
const authenticateJWT = require('../middlewares/authenticateJWT');
const authorizeRoles = require('../middlewares/authorizeRoles');
const validateRequest = require('../middlewares/validateRequest');
const { ROLES } = require('../config/constants');
const fieldUpdateController = require('../controllers/fieldUpdate.controller');
const fieldUpdateValidator = require('../validators/fieldUpdate.validator');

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
