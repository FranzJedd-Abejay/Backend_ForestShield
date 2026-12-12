'use strict';
const assignmentService = require('../services/assignment.service'); // Provides business operations for assignment workflows.

async function create(req, res) {
  const result = await assignmentService.createAssignment(req.params.id, req.body, req.user);
  return res.status(201).json({
    success: true,
    message: 'Personnel assigned.',
    data: result,
  });
}

async function list(req, res) {
  const assignments = await assignmentService.listAssignments(req.params.id, req.user);
  return res.status(200).json({ success: true, data: assignments });
}

async function update(req, res) {
  const assignment = await assignmentService.updateAssignment(
    req.params.id,
    req.params.assignmentId,
    req.body,
    req.user,
  );
  return res.status(200).json({
    success: true,
    message: 'Assignment updated.',
    data: { assignment },
  });
}

module.exports = { create, list, update };
