'use strict';

const express = require('express');
const authController = require('../controllers/auth.controller');
const authenticateJWT = require('../middlewares/authenticateJWT');
const { authRateLimiter } = require('../middlewares/rateLimiter');
const validateRequest = require('../middlewares/validateRequest');
const authValidator = require('../validators/auth.validator');

const router = express.Router();

router.post('/register', authRateLimiter, authValidator.register, validateRequest, authController.register);
router.post('/login', authRateLimiter, authValidator.login, validateRequest, authController.login);
router.post('/refresh', authValidator.refresh, validateRequest, authController.refresh);
router.post('/logout', authValidator.logout, validateRequest, authController.logout);
router.get('/me', authenticateJWT, authController.me);

module.exports = router;
