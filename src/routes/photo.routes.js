'use strict';

const express = require('express');
const authenticateJWT = require('../middlewares/authenticateJWT');
const authorizeRoles = require('../middlewares/authorizeRoles');
const validateRequest = require('../middlewares/validateRequest');
const uploadPhotos = require('../middlewares/uploadPhotos');
const { ROLES } = require('../config/constants');
const photoController = require('../controllers/photo.controller');
const photoValidator = require('../validators/photo.validator');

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
