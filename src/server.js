'use strict';

const app = require('./app');
const env = require('./config/env');
const database = require('./config/database');

const server = app.listen(env.PORT, () => {
  console.log(`ForestShield API listening on port ${env.PORT}.`);
});

server.on('error', (error) => {
  console.error('Unable to start the HTTP server.', error);
  process.exitCode = 1;
});

async function shutdown(signal) {
  console.log(`Received ${signal}; shutting down.`);
  server.close(async (error) => {
    if (error) {
      console.error('HTTP server shutdown failed.', error);
      process.exitCode = 1;
    }
    try {
      await database.destroy();
    } catch (databaseError) {
      console.error('Database pool shutdown failed.', databaseError);
      process.exitCode = 1;
    }
  });
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
