'use strict';
const photoService = require('../services/photo.service'); // Provides business operations for photo workflows.

function authorizeUpload(req, res, next) {
  photoService.authorizeUpload(req.params.id, req.user).then(
    () => next(),
    (error) => next(error),
  );
}

async function upload(req, res) {
  const photos = await photoService.uploadPhotos(req.params.id, req.files, req.user);
  return res.status(201).json({
    success: true,
    message: 'Photos uploaded.',
    data: { photos },
  });
}

async function list(req, res) {
  const photos = await photoService.listPhotos(req.params.id, req.user);
  return res.status(200).json({ success: true, data: photos });
}

async function remove(req, res) {
  const result = await photoService.deletePhoto(req.params.id, req.params.photoId, req.user);
  return res.status(200).json({
    success: true,
    message: 'Photo deleted.',
    data: result,
  });
}

module.exports = { authorizeUpload, upload, list, remove };
