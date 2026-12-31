const app = require('./src/app');
const env = require('./src/config/env');
const logger = require('./src/config/logger');
const { runMigrations } = require('./src/models/migrator');
const { closePool } = require('./src/config/db');

async function start() {
  try {
    await runMigrations();
    logger.info('MySQL database migrated and ready', { database: env.db.database });
  } catch (err) {
    logger.error('Database migration failed on startup. Check MySQL and .env settings.', { message: err.message });
  }

  const server = app.listen(env.port, () => {
    logger.info('PhysioAI API server listening', { port: env.port, env: env.nodeEnv });
  });

  const shutdown = async () => {
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
