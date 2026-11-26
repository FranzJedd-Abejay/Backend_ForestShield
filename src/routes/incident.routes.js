'use strict';

const express = require('express');
const { ROLES } = require('../config/constants');
const authenticateJWT = require('../middlewares/authenticateJWT');
const authorizeRoles = require('../middlewares/authorizeRoles');
const validateRequest = require('../middlewares/validateRequest');
const incidentController = require('../controllers/incident.controller');
const incidentValidator = require('../validators/incident.validator');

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
