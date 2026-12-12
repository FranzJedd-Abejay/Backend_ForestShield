'use strict';
const incidentService = require('../services/incident.service'); // Provides business operations for incident workflows.
const { ROLES } = require('../config/constants'); // Provides shared domain constants and enumerations.

async function list(req, res) {
  const result = await incidentService.list(req.query, req.user);
  return res.status(200).json({
    success: true,
    data: result.incidents,
    meta: result.meta,
  });
}

async function getById(req, res) {
  const incident = await incidentService.getById(req.params.id, req.user);
  return res.status(200).json({
    success: true,
    data: { incident },
  });
}

async function create(req, res) {
  const incident = await incidentService.create(req.body, req.user);
  return res.status(201).json({
    success: true,
    message: 'Incident submitted.',
    data: { incident },
  });
}

async function update(req, res) {
  const incident = await incidentService.update(req.params.id, req.body, req.user);
  return res.status(200).json({
    success: true,
    message: 'Incident updated.',
    data: { incident },
  });
}

async function remove(req, res) {
  const incident = await incidentService.remove(req.params.id, req.user);
  return res.status(200).json({
    success: true,
    message: req.user.role === ROLES.REPORTER ? 'Incident withdrawn.' : 'Incident removed.',
    data: { incident },
  });
}

async function changeStatus(req, res) {
  const incident = await incidentService.changeStatus(req.params.id, req.body, req.user);
  return res.status(200).json({
    success: true,
    message: 'Incident status updated.',
    data: { incident },
  });
}

async function history(req, res) {
  const entries = await incidentService.history(req.params.id, req.user);
  return res.status(200).json({
    success: true,
    data: entries,
  });
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
  changeStatus,
  history,
};
