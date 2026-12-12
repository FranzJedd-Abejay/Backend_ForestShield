'use strict';
const { body } = require('express-validator'); // Provides declarative request validation chains.

const register = [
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
  body('phone')
    .optional({ values: 'falsy' })
    .isString().withMessage('Phone must be a string.')
    .bail()
    .trim()
    .isLength({ min: 5, max: 20 }).withMessage('Phone must be between 5 and 20 characters.'),
];

const login = [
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
    .notEmpty().withMessage('Password is required.')
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 UTF-8 bytes.'),
];

const refresh = [
  body('refreshToken')
    .isString().withMessage('Refresh token must be a string.')
    .bail()
    .notEmpty().withMessage('Refresh token is required.'),
];

const logout = [...refresh];

module.exports = {
  register,
  login,
  refresh,
  logout,
};
