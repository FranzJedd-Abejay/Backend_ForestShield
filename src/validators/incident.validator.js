'use strict';
const { body, param, query } = require('express-validator'); // Provides declarative request validation chains.
const { CATEGORIES, ROLES, SEVERITIES, STATUSES } = require('../config/constants'); // Provides shared domain constants and enumerations.

const incidentId = param('id').isUUID('4').withMessage('Incident id must be a UUID.');

const list = [
  query('status').optional().isIn(Object.values(STATUSES)).withMessage('Status is invalid.'),
  query('category').optional().isIn(Object.values(CATEGORIES)).withMessage('Category is invalid.'),
  query('severity').optional().isIn(Object.values(SEVERITIES)).withMessage('Severity is invalid.'),
  query('from')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('from must use YYYY-MM-DD format.')
    .bail()
    .isISO8601({ strict: true, strictSeparator: true }).withMessage('from must be a valid date.'),
  query('to')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('to must use YYYY-MM-DD format.')
    .bail()
    .isISO8601({ strict: true, strictSeparator: true }).withMessage('to must be a valid date.')
    .bail()
    .custom((value, { req }) => !req.query.from || value >= req.query.from)
    .withMessage('to must be on or after from.'),
  query('q').optional().trim().isLength({ max: 100 }).withMessage('Search query is too long.'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer.').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100.').toInt(),
];

const title = body('title')
  .isString().withMessage('Title must be a string.')
  .bail()
  .trim()
  .notEmpty().withMessage('Title is required.')
  .isLength({ max: 150 }).withMessage('Title must be at most 150 characters.');
const description = body('description')
  .isString().withMessage('Description must be a string.')
  .bail()
  .trim()
  .notEmpty().withMessage('Description is required.');
const category = body('category')
  .isIn(Object.values(CATEGORIES))
  .withMessage('Category is invalid.');
const severity = body('severity')
  .optional({ values: 'null' })
  .isIn(Object.values(SEVERITIES))
  .withMessage('Severity is invalid.');
const latitude = body('latitude')
  .optional({ values: 'null' })
  .isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90.')
  .toFloat();
const longitude = body('longitude')
  .optional({ values: 'null' })
  .isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180.')
  .toFloat();
const optionalText = (field, maximum, label, role) => {
  let chain = body(field);
  if (role) {
    chain = chain.if((value, { req }) => req.user?.role === role);
  }
  return chain
    .optional({ values: 'null' })
    .isString().withMessage(`${label} must be a string.`)
    .bail()
    .trim()
    .isLength({ max: maximum }).withMessage(`${label} must be at most ${maximum} characters.`);
};

const create = [
  title,
  description,
  category,
  severity,
  latitude,
  longitude,
  optionalText('location_description', 255, 'Location description'),
  optionalText('barangay', 100, 'Barangay'),
  optionalText('municipality', 100, 'Municipality'),
  body('is_anonymous')
    .optional()
    .isBoolean({ strict: true }).withMessage('is_anonymous must be a boolean.')
    .toBoolean({ strictMode: true }),
  body('occurred_at')
    .optional({ values: 'null' })
    .isISO8601().withMessage('occurred_at must be a valid ISO-8601 timestamp.')
    .toDate(),
];

const update = [
  incidentId,
  body('title')
    .if((value, { req }) => req.user?.role === ROLES.REPORTER)
    .optional()
    .isString().withMessage('Title must be a string.')
    .bail()
    .trim()
    .notEmpty().withMessage('Title cannot be empty.')
    .isLength({ max: 150 }).withMessage('Title must be at most 150 characters.'),
  body('description')
    .if((value, { req }) => req.user?.role === ROLES.REPORTER)
    .optional()
    .isString().withMessage('Description must be a string.')
    .bail()
    .trim()
    .notEmpty().withMessage('Description cannot be empty.'),
  optionalText('location_description', 255, 'Location description', ROLES.REPORTER),
  optionalText('barangay', 100, 'Barangay', ROLES.REPORTER),
  optionalText('municipality', 100, 'Municipality', ROLES.REPORTER),
  body('latitude')
    .if((value, { req }) => req.user?.role === ROLES.REPORTER)
    .optional({ values: 'null' })
    .isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90.')
    .toFloat(),
  body('longitude')
    .if((value, { req }) => req.user?.role === ROLES.REPORTER)
    .optional({ values: 'null' })
    .isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180.')
    .toFloat(),
  body('category')
    .if((value, { req }) => req.user?.role === ROLES.ADMIN)
    .optional()
    .isIn(Object.values(CATEGORIES)).withMessage('Category is invalid.'),
  body('severity')
    .if((value, { req }) => req.user?.role === ROLES.ADMIN)
    .optional({ values: 'null' })
    .isIn(Object.values(SEVERITIES)).withMessage('Severity is invalid.'),
  body('duplicate_of_id')
    .if((value, { req }) => req.user?.role === ROLES.ADMIN)
    .optional({ values: 'null' })
    .isUUID('4').withMessage('duplicate_of_id must be a UUID.'),
  optionalText('referred_to', 150, 'Referred to', ROLES.ADMIN),
  optionalText('rejection_reason', 255, 'Rejection reason', ROLES.ADMIN),
  body('resolution_summary')
    .if((value, { req }) => req.user?.role === ROLES.ADMIN)
    .optional({ values: 'null' })
    .isString().withMessage('Resolution summary must be a string.')
    .bail()
    .trim(),
];

const changeStatus = [
  incidentId,
  body('status')
    .isIn(Object.values(STATUSES))
    .withMessage('Status is invalid.'),
  body('reason')
    .optional({ values: 'null' })
    .isString().withMessage('Reason must be a string.')
    .bail()
    .trim()
    .isLength({ max: 500 }).withMessage('Reason must be at most 500 characters.'),
  body('rejection_reason')
    .if((value, { req }) => req.user?.role === ROLES.ADMIN)
    .optional({ values: 'null' })
    .isString().withMessage('Rejection reason must be a string.')
    .bail()
    .trim()
    .isLength({ max: 255 }).withMessage('Rejection reason must be at most 255 characters.'),
  body('duplicate_of_id')
    .if((value, { req }) => req.user?.role === ROLES.ADMIN)
    .optional({ values: 'null' })
    .isUUID('4').withMessage('duplicate_of_id must be a UUID.'),
  optionalText('referred_to', 150, 'Referred to', ROLES.ADMIN),
  body('resolution_summary')
    .if((value, { req }) => [ROLES.ADMIN, ROLES.FIELD_PERSONNEL].includes(req.user?.role))
    .optional({ values: 'null' })
    .isString().withMessage('Resolution summary must be a string.')
    .bail()
    .trim(),
];

module.exports = {
  list,
  create,
  update,
  changeStatus,
  id: [incidentId],
};
