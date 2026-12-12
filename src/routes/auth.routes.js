'use strict';
const express = require('express'); // Provides the http application and router framework.
const authController = require('../controllers/auth.controller'); // Provides http handlers for auth requests.
const authenticateJWT = require('../middlewares/authenticateJWT'); // Authenticates requests using jwt bearer tokens.
const { authRateLimiter } = require('../middlewares/rateLimiter'); // Provides configured request rate limiters.
const validateRequest = require('../middlewares/validateRequest'); // Handles request validation results.
const authValidator = require('../validators/auth.validator'); // Provides request validation rules for auth endpoints.

const router = express.Router();

router.post('/register', authRateLimiter, authValidator.register, validateRequest, authController.register);
router.post('/login', authRateLimiter, authValidator.login, validateRequest, authController.login);
router.post('/refresh', authValidator.refresh, validateRequest, authController.refresh);
router.post('/logout', authValidator.logout, validateRequest, authController.logout);
router.get('/me', authenticateJWT, authController.me);

module.exports = router;
