'use strict';
const authService = require('../services/auth.service'); // Provides business operations for auth workflows.

async function register(req, res) {
  const data = await authService.register(req.body);
  return res.status(201).json({
    success: true,
    message: 'Account created.',
    data,
  });
}

async function login(req, res) {
  const data = await authService.login(req.body);
  return res.status(200).json({
    success: true,
    message: 'Login successful.',
    data,
  });
}

async function refresh(req, res) {
  const data = await authService.refresh(req.body.refreshToken);
  return res.status(200).json({
    success: true,
    message: 'Tokens refreshed.',
    data,
  });
}

async function logout(req, res) {
  const data = await authService.logout(req.body.refreshToken);
  return res.status(200).json({
    success: true,
    message: 'Logged out.',
    data,
  });
}

async function me(req, res) {
  const user = await authService.getCurrentUser(req.user.id);
  return res.status(200).json({
    success: true,
    data: { user },
  });
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
};
