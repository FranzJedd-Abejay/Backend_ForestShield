'use strict';
const express = require('express'); // Provides the http application and router framework.
const authenticateJWT = require('../middlewares/authenticateJWT'); // Authenticates requests using jwt bearer tokens.
const authorizeRoles = require('../middlewares/authorizeRoles'); // Enforces role-based authorization.
const validateRequest = require('../middlewares/validateRequest'); // Handles request validation results.
const uploadPhotos = require('../middlewares/uploadPhotos'); // Configures multipart photo upload handling.
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const photoController = require('../controllers/photo.controller'); // Provides http handlers for photo requests.
const photoValidator = require('../validators/photo.validator'); // Provides request validation rules for photo endpoints.

const router = express.Router();

router.post(
  '/:id/photos',
  authenticateJWT,
  photoValidator.id,
  validateRequest,
  authorizeRoles(ROLES.REPORTER, ROLES.ADMIN),
  photoController.authorizeUpload,
  uploadPhotos,
  photoController.upload,
);
router.get(
  '/:id/photos',
  authenticateJWT,
  photoValidator.id,
  validateRequest,
  photoController.list,
);
router.delete(
  '/:id/photos/:photoId',
  authenticateJWT,
  photoValidator.photoId,
  validateRequest,
  authorizeRoles(ROLES.REPORTER, ROLES.ADMIN),
  photoController.remove,
);

module.exports = router;
