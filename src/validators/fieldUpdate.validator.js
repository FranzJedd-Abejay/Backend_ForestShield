'use strict';
const { body, param } = require('express-validator'); // Provides declarative request validation chains.
const { UPDATE_TYPES } = require('../config/constants'); // Provides shared domain constants and enumerations.

const incidentId = param('id').isUUID('4').withMessage('Incident id must be a UUID.');
const updateId = param('updateId').isUUID('4').withMessage('Update id must be a UUID.');

const create = [
  incidentId,
  body('update_type')
    .isIn(Object.values(UPDATE_TYPES))
    .withMessage('Update type is invalid.'),
  body('notes')
    .isString().withMessage('Notes must be a string.')
    .bail()
    .trim()
    .notEmpty().withMessage('Notes are required.')
    .isLength({ max: 20000 }).withMessage('Notes must be at most 20000 characters.'),
];

const update = [
  incidentId,
  updateId,
  body('update_type')
    .optional()
    .isIn(Object.values(UPDATE_TYPES))
    .withMessage('Update type is invalid.'),
  body('notes')
    .optional()
    .isString().withMessage('Notes must be a string.')
    .bail()
    .trim()
    .notEmpty().withMessage('Notes cannot be empty.')
    .isLength({ max: 20000 }).withMessage('Notes must be at most 20000 characters.'),
  body().custom((value) => Object.keys(value || {}).length > 0)
    .withMessage('Provide notes or update_type.'),
];

module.exports = { create, update, id: [incidentId], updateId: [incidentId, updateId] };
