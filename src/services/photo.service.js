'use strict';
const { randomUUID } = require('node:crypto'); // Provides cryptographic and secure random-value utilities.
const path = require('node:path'); // Provides platform-aware filesystem path utilities.
const sharp = require('sharp'); // Processes and validates uploaded images.
const database = require('../config/database'); // Provides the shared knex database instance.
const { ROLES, STATUSES } = require('../config/constants'); // Provides shared domain constants and enumerations.
const AppError = require('../utils/AppError'); // Provides the shared http-aware application error type.
const incidentRepository = require('../repositories/incident.repository'); // Provides knex persistence operations for incident data.
const assignmentRepository = require('../repositories/assignment.repository'); // Provides knex persistence operations for assignment data.
const photoRepository = require('../repositories/photo.repository'); // Provides knex persistence operations for photo data.
const storageService = require('./storage.service'); // Provides business operations for storage workflows.

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_PHOTOS_PER_INCIDENT = 5;
const MEDIA_TYPES = {
  jpeg: { mime: 'image/jpeg', extensions: ['.jpg', '.jpeg'], extension: '.jpg' },
  png: { mime: 'image/png', extensions: ['.png'], extension: '.png' },
  webp: { mime: 'image/webp', extensions: ['.webp'], extension: '.webp' },
};

function detectImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }
  if (
    buffer.length >= 8
    && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'png';
  }
  if (
    buffer.length >= 12
    && buffer.toString('ascii', 0, 4) === 'RIFF'
    && buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function assertIncidentExists(incident) {
  if (!incident) {
    throw new AppError(404, 'NOT_FOUND', 'Incident not found.');
  }
}

function assertCanUpload(incident, user) {
  assertIncidentExists(incident);
  if (
    user.role !== ROLES.ADMIN
    && !(user.role === ROLES.REPORTER && incident.reporter_id === user.id)
  ) {
    throw new AppError(403, 'FORBIDDEN', 'You are not allowed to upload photos for this incident.');
  }
}

async function assertCanRead(incident, user, executor = database) {
  assertIncidentExists(incident);
  if (user.role === ROLES.ADMIN) {
    return;
  }
  if (user.role === ROLES.REPORTER && incident.reporter_id === user.id) {
    return;
  }
  if (
    user.role === ROLES.FIELD_PERSONNEL
    && await assignmentRepository.findActiveByIncidentPersonnel(incident.id, user.id, executor)
  ) {
    return;
  }
  throw new AppError(403, 'FORBIDDEN', 'You are not allowed to access photos for this incident.');
}

async function authorizeUpload(incidentId, user) {
  const incident = await incidentRepository.findById(incidentId);
  assertCanUpload(incident, user);
}

async function normalizeImage(file) {
  const typeName = detectImageType(file.buffer);
  const type = typeName && MEDIA_TYPES[typeName];
  const extension = path.extname(file.originalname || '').toLowerCase();
  if (
    !type
    || file.mimetype !== type.mime
    || !type.extensions.includes(extension)
  ) {
    throw new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Only valid JPEG, PNG, and WebP image files are accepted.');
  }

  try {
    const metadata = await sharp(file.buffer, { limitInputPixels: 40000000, failOn: 'error' }).metadata();
    if (metadata.format !== typeName) {
      throw new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'The photo content does not match its declared image type.');
    }

    let image = sharp(file.buffer, { limitInputPixels: 40000000, failOn: 'error' }).rotate();
    if (typeName === 'jpeg') {
      image = image.jpeg({ quality: 90, mozjpeg: true });
    } else if (typeName === 'png') {
      image = image.png({ compressionLevel: 9 });
    } else {
      image = image.webp({ quality: 90 });
    }
    const normalized = await image.toBuffer();
    if (normalized.length > MAX_FILE_SIZE) {
      throw new AppError(413, 'FILE_TOO_LARGE', 'The processed photo must be 5 MB or smaller.');
    }
    return { buffer: normalized, mimeType: type.mime, extension: type.extension };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'The uploaded file is not a valid supported image.');
  }
}

function publicPhoto(photo) {
  return {
    id: photo.id,
    file_url: photo.file_url,
    mime_type: photo.mime_type,
    file_size_bytes: photo.file_size_bytes,
    created_at: photo.created_at,
  };
}

async function uploadPhotos(incidentId, files, user) {
  const initialIncident = await incidentRepository.findById(incidentId);
  assertCanUpload(initialIncident, user);
  if (!Array.isArray(files) || files.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'At least one photo is required.');
  }
  const existingCount = await photoRepository.countByIncidentId(incidentId);
  if (existingCount + files.length > MAX_PHOTOS_PER_INCIDENT) {
    throw new AppError(400, 'PHOTO_LIMIT_EXCEEDED', 'An incident may have at most 5 photos.');
  }
  const images = await Promise.all(files.map(normalizeImage));
  const storedKeys = [];

  try {
    const photos = await database.transaction(async (trx) => {
      const incident = await incidentRepository.findById(incidentId, trx, { forUpdate: true });
      assertCanUpload(incident, user);
      const currentCount = await photoRepository.countByIncidentId(incidentId, trx);
      if (currentCount + images.length > MAX_PHOTOS_PER_INCIDENT) {
        throw new AppError(400, 'PHOTO_LIMIT_EXCEEDED', 'An incident may have at most 5 photos.');
      }

      const result = [];
      for (const image of images) {
        const storageKey = `${randomUUID()}${image.extension}`;
        await storageService.store(storageKey, image.buffer);
        storedKeys.push(storageKey);
        const photo = await photoRepository.createPhoto({
          incident_id: incidentId,
          uploaded_by: user.id,
          file_url: `/uploads/${storageKey}`,
          storage_key: storageKey,
          mime_type: image.mimeType,
          file_size_bytes: image.buffer.length,
        }, trx);
        result.push(publicPhoto(photo));
      }
      return result;
    });
    return photos;
  } catch (error) {
    for (const storageKey of storedKeys) {
      try {
        await storageService.remove(storageKey);
      } catch (cleanupError) {
        console.error('Failed to remove photo after upload rollback:', cleanupError);
      }
    }
    throw error;
  }
}

async function listPhotos(incidentId, user) {
  const incident = await incidentRepository.findById(incidentId);
  await assertCanRead(incident, user);
  return (await photoRepository.listByIncidentId(incidentId)).map(publicPhoto);
}

async function deletePhoto(incidentId, photoId, user) {
  const storageKey = await database.transaction(async (trx) => {
    const incident = await incidentRepository.findById(incidentId, trx, { forUpdate: true });
    assertIncidentExists(incident);
    if (user.role !== ROLES.ADMIN) {
      if (user.role !== ROLES.REPORTER || incident.reporter_id !== user.id) {
        throw new AppError(403, 'FORBIDDEN', 'You are not allowed to delete this photo.');
      }
      if (incident.status !== STATUSES.SUBMITTED) {
        throw new AppError(409, 'INCIDENT_NOT_EDITABLE', 'Photos can only be deleted while the incident is submitted.');
      }
    }

    const photo = await photoRepository.findById(incidentId, photoId, trx, { forUpdate: true });
    if (!photo) {
      throw new AppError(404, 'NOT_FOUND', 'Photo not found.');
    }
    await photoRepository.deleteById(photo.id, trx);
    return photo.storage_key;
  });
  await storageService.remove(storageKey);
  return { deleted: true };
}

module.exports = {
  authorizeUpload,
  uploadPhotos,
  listPhotos,
  deletePhoto,
};
