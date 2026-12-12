'use strict';
const multer = require('multer'); // Parses multipart file uploads.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 5,
    parts: 5,
  },
}).array('photos', 5);

function uploadPhotos(req, res, next) {
  upload(req, res, (error) => {
    if (!error) {
      return next();
    }
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError(413, 'FILE_TOO_LARGE', 'Each photo must be 5 MB or smaller.'));
    }
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_COUNT') {
      return next(new AppError(400, 'PHOTO_LIMIT_EXCEEDED', 'An upload may contain at most 5 photos.'));
    }
    if (error instanceof multer.MulterError) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'The multipart photo upload is invalid.'));
    }
    return next(error);
  });
}

module.exports = uploadPhotos;
