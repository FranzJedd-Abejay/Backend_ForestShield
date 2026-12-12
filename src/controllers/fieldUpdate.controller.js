'use strict';
const fieldUpdateService = require('../services/fieldUpdate.service'); // Provides business operations for fieldupdate workflows.

async function create(req, res) {
  const update = await fieldUpdateService.createUpdate(req.params.id, req.body, req.user);
  return res.status(201).json({
    success: true,
    message: 'Field update created.',
    data: { update },
  });
}

async function list(req, res) {
  const updates = await fieldUpdateService.listUpdates(req.params.id, req.user);
  return res.status(200).json({ success: true, data: updates });
}

async function update(req, res) {
  const fieldUpdate = await fieldUpdateService.editUpdate(
    req.params.id,
    req.params.updateId,
    req.body,
    req.user,
  );
  return res.status(200).json({
    success: true,
    message: 'Field update edited.',
    data: { update: fieldUpdate },
  });
}

async function remove(req, res) {
  const result = await fieldUpdateService.deleteUpdate(req.params.id, req.params.updateId, req.user);
  return res.status(200).json({
    success: true,
    message: 'Field update deleted.',
    data: result,
  });
}

module.exports = { create, list, update, remove };
