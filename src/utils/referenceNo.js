'use strict';
const { randomInt } = require('node:crypto'); // Provides cryptographic and secure random-value utilities.

function generateReferenceNo(date = new Date()) {
  const year = date.getUTCFullYear();
  const suffix = randomInt(0, 1_000_000).toString().padStart(6, '0');
  return `FS-${year}-${suffix}`;
}

module.exports = generateReferenceNo;
