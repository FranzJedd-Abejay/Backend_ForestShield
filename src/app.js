'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('node:path');
const env = require('./config/env');
const { apiRateLimiter } = require('./middlewares/rateLimiter');
const errorHandler = require('./middlewares/errorHandler');
const apiRoutes = require('./routes');
const AppError = require('./utils/AppError');

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.CORS_ORIGINS.includes(origin)) {
      return callback(null, true);
    }
    return callback(new AppError(403, 'CORS_NOT_ALLOWED', 'This origin is not allowed.'));
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Authorization', 'Content-Type'],
  optionsSuccessStatus: 204,
}));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR), {
  dotfiles: 'deny',
  fallthrough: true,
  index: false,
  setHeaders(response) {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  },
}));
app.use('/api', apiRateLimiter, apiRoutes);
app.use((req, res, next) => {
  next(new AppError(404, 'NOT_FOUND', 'The requested resource was not found.'));
});
app.use(errorHandler);

module.exports = app;
