'use strict';
const userService = require('../services/user.service'); // Provides business operations for user workflows.

async function list(req, res) {
  const result = await userService.list(req.query);
  return res.status(200).json({
    success: true,
    data: result.data,
    meta: result.meta,
  });
}

async function getById(req, res) {
  const user = await userService.getById(req.params.id);
  return res.status(200).json({
    success: true,
    data: { user },
  });
}

async function create(req, res) {
  const user = await userService.create(req.body);
  return res.status(201).json({
    success: true,
    message: 'User created.',
    data: { user },
  });
}

async function update(req, res) {
  const user = await userService.update(req.params.id, req.body);
  return res.status(200).json({
    success: true,
    message: 'User updated.',
    data: { user },
  });
}

async function deactivate(req, res) {
  const user = await userService.deactivate(req.params.id);
  return res.status(200).json({
    success: true,
    message: 'User deactivated.',
    data: { user },
  });
}

module.exports = {
  list,
  getById,
  create,
  update,
  deactivate,
};
