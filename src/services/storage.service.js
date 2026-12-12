'use strict';
const fs = require('node:fs/promises'); // Provides promise-based filesystem operations.
const path = require('node:path'); // Provides platform-aware filesystem path utilities.
const env = require('../config/env'); // Provides validated runtime environment configuration.

const STORAGE_KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:jpg|jpeg|png|webp)$/i;

function resolveStoragePath(storageKey) {
  if (typeof storageKey !== 'string' || !STORAGE_KEY_PATTERN.test(storageKey)) {
    throw new Error('Invalid storage key.');
  }
  const directory = path.resolve(env.UPLOAD_DIR);
  const filePath = path.resolve(directory, storageKey);
  if (path.dirname(filePath) !== directory) {
    throw new Error('Storage key resolves outside the upload directory.');
  }
  return filePath;
}

async function store(storageKey, buffer) {
  const filePath = resolveStoragePath(storageKey);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  let handle;
  try {
    handle = await fs.open(filePath, 'wx', 0o600);
    await handle.writeFile(buffer);
    await handle.close();
    handle = null;
  } catch (error) {
    if (handle) {
      try {
        await handle.close();
      } catch (closeError) {
        console.error('Failed to close incomplete upload:', closeError);
      }
      try {
        await fs.unlink(filePath);
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') {
          console.error('Failed to clean up incomplete upload:', cleanupError);
        }
      }
    }
    throw error;
  }
}

async function remove(storageKey) {
  await fs.unlink(resolveStoragePath(storageKey));
}

module.exports = { store, remove };
