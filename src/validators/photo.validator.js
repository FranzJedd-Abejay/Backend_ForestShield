'use strict';
const { param } = require('express-validator'); // Provides declarative request validation chains.

const incidentId = param('id').isUUID('4').withMessage('Incident id must be a UUID.');
const photoId = param('photoId').isUUID('4').withMessage('Photo id must be a UUID.');

module.exports = {
  id: [incidentId],
  photoId: [incidentId, photoId],
};
