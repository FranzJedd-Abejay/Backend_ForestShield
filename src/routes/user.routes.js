'use strict';

const express = require('express');
const { ROLES } = require('../config/constants');
const authenticateJWT = require('../middlewares/authenticateJWT');
const authorizeRoles = require('../middlewares/authorizeRoles');
const validateRequest = require('../middlewares/validateRequest');
const userController = require('../controllers/user.controller');
const userValidator = require('../validators/user.validator');

const router = express.Router();

router.use(authenticateJWT, authorizeRoles(ROLES.ADMIN));
router.get('/', userValidator.list, validateRequest, userController.list);
router.post('/', userValidator.create, validateRequest, userController.create);
router.get('/:id', userValidator.id, validateRequest, userController.getById);
router.patch('/:id', userValidator.update, validateRequest, userController.update);
router.delete('/:id', userValidator.id, validateRequest, userController.deactivate);

module.exports = router;
