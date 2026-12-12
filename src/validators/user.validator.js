'use strict';
const { body, param, query } = require('express-validator'); // Provides declarative request validation chains.
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.

const userId = param('id').isUUID('4').withMessage('User id must be a UUID.');

const list = [
  query('role').optional().isIn(Object.values(ROLES)).withMessage('Role is invalid.'),
  query('is_active')
    .optional()
    .isIn(['true', 'false', '1', '0']).withMessage('is_active must be true or false.')
    .bail()
    .customSanitizer((value) => value === 'true' || value === '1'),
  query('q').optional().trim().isLength({ max: 100 }).withMessage('Search query is too long.'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer.').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100.').toInt(),
];

const create = [
  body('full_name')
    .isString().withMessage('Full name must be a string.')
    .bail()
    .trim()
    .notEmpty().withMessage('Full name is required.')
    .isLength({ max: 120 }).withMessage('Full name must be at most 120 characters.'),
  body('email')
    .isString().withMessage('Email must be a string.')
    .bail()
    .trim()
    .toLowerCase()
    .isEmail().withMessage('A valid email address is required.')
    .isLength({ max: 255 }).withMessage('Email must be at most 255 characters.'),
  body('password')
    .isString().withMessage('Password must be a string.')
    .bail()
    .isLength({ min: 8, max: 72 }).withMessage('Password must be between 8 and 72 characters.')
    .matches(/[A-Za-z]/).withMessage('Password must contain at least one letter.')
    .matches(/\d/).withMessage('Password must contain at least one digit.')
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 UTF-8 bytes.'),
  body('role')
    .isIn([ROLES.ADMIN, ROLES.FIELD_PERSONNEL])
    .withMessage('New users must be ADMIN or FIELD_PERSONNEL.'),
  body('phone')
    .optional({ values: 'falsy' })
    .isString().withMessage('Phone must be a string.')
    .bail()
    .trim()
    .isLength({ min: 5, max: 20 }).withMessage('Phone must be between 5 and 20 characters.'),
];

const update = [
  userId,
  body('full_name')
    .optional()
    .isString().withMessage('Full name must be a string.')
    .bail()
    .trim()
    .notEmpty().withMessage('Full name cannot be empty.')
    .isLength({ max: 120 }).withMessage('Full name must be at most 120 characters.'),
  body('email')
    .optional()
    .isString().withMessage('Email must be a string.')
    .bail()
    .trim()
    .toLowerCase()
    .isEmail().withMessage('A valid email address is required.')
    .isLength({ max: 255 }).withMessage('Email must be at most 255 characters.'),
  body('phone')
    .optional({ values: 'null' })
    .isString().withMessage('Phone must be a string.')
    .bail()
    .trim()
    .isLength({ min: 5, max: 20 }).withMessage('Phone must be between 5 and 20 characters.'),
  body('role').optional().isIn(Object.values(ROLES)).withMessage('Role is invalid.'),
  body('is_active').optional().isBoolean({ strict: true }).withMessage('is_active must be a boolean.')
    .toBoolean({ strictMode: true }),
  body('password')
    .optional()
    .isString().withMessage('Password must be a string.')
    .bail()
    .isLength({ min: 8, max: 72 }).withMessage('Password must be between 8 and 72 characters.')
    .matches(/[A-Za-z]/).withMessage('Password must contain at least one letter.')
    .matches(/\d/).withMessage('Password must contain at least one digit.')
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 UTF-8 bytes.'),
];

const id = [userId];

module.exports = {
  list,
  create,
  update,
  id,
};
