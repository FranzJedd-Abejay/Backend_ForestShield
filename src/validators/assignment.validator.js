'use strict';
const { body, param } = require('express-validator'); // Provides declarative request validation chains.

const incidentId = param('id').isUUID('4').withMessage('Incident id must be a UUID.');
const assignmentId = param('assignmentId').isUUID('4').withMessage('Assignment id must be a UUID.');

const create = [
  incidentId,
  body('field_personnel_id').isUUID('4').withMessage('field_personnel_id must be a UUID.'),
  body('instructions')
    .optional({ values: 'null' })
    .isString().withMessage('Instructions must be a string.')
    .bail()
    .trim()
    .isLength({ max: 10000 }).withMessage('Instructions must be at most 10000 characters.'),
  body('due_date')
    .optional({ values: 'null' })
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('due_date must use YYYY-MM-DD format.')
    .bail()
    .isISO8601({ strict: true, strictSeparator: true }).withMessage('due_date must be a valid date.'),
  body('reason')
    .optional({ values: 'null' })
    .isString().withMessage('Reason must be a string.')
    .bail()
    .trim()
    .isLength({ max: 500 }).withMessage('Reason must be at most 500 characters.'),
];

const update = [
  incidentId,
  assignmentId,
  body('instructions')
    .optional({ values: 'null' })
    .isString().withMessage('Instructions must be a string.')
    .bail()
    .trim()
    .isLength({ max: 10000 }).withMessage('Instructions must be at most 10000 characters.'),
  body('due_date')
    .optional({ values: 'null' })
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('due_date must use YYYY-MM-DD format.')
    .bail()
    .isISO8601({ strict: true, strictSeparator: true }).withMessage('due_date must be a valid date.'),
  body('is_active')
    .optional()
    .isBoolean({ strict: true }).withMessage('is_active must be a boolean.')
    .toBoolean({ strictMode: true }),
  body().custom((value) => Object.keys(value || {}).length > 0)
    .withMessage('At least one assignment field is required.'),
];

module.exports = { create, update, id: [incidentId] };
