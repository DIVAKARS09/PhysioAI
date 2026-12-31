const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const { createBootstrapConnection, getPool } = require('../config/db');
const logger = require('../config/logger');

async function safeAlter(pool, sql) {
  try {
    await pool.query(sql);
  } catch {
    // Column/index already exists
  }
}

async function runMigrations() {
  const conn = await createBootstrapConnection();
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${env.db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    await conn.query(`USE \`${env.db.database}\`;`);

    const migrationsDir = path.resolve(__dirname, '../../migrations');
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await conn.query(sql);
      logger.info('Applied migration', { file });
    }
  } finally {
    await conn.end();
  }

  const pool = getPool();

  // Preserve legacy installations by safely upgrading older columns if needed
  await safeAlter(pool, "ALTER TABLE users MODIFY COLUMN role ENUM('patient','doctor','admin') NOT NULL DEFAULT 'patient'");
  await safeAlter(pool, "ALTER TABLE users ADD COLUMN status ENUM('active','inactive','suspended') NOT NULL DEFAULT 'active'");
  await safeAlter(pool, 'ALTER TABLE users ADD COLUMN email_verified TINYINT(1) NOT NULL DEFAULT 0');
  await safeAlter(pool, "ALTER TABLE users ADD COLUMN preferred_language ENUM('en','ta') NOT NULL DEFAULT 'en'");
  await safeAlter(pool, 'ALTER TABLE users ADD COLUMN last_login_at TIMESTAMP NULL DEFAULT NULL');
  await safeAlter(pool, 'ALTER TABLE health_logs ADD COLUMN fatigue_score TINYINT DEFAULT 0');
  await safeAlter(pool, "ALTER TABLE health_logs ADD COLUMN swelling ENUM('none','mild','moderate','severe') DEFAULT 'none'");
  await safeAlter(pool, 'ALTER TABLE health_logs ADD COLUMN notes TEXT DEFAULT NULL');

  // Optional env-driven initial administrator seed
  if (env.seedAdmin.email && env.seedAdmin.password) {
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [env.seedAdmin.email.toLowerCase()]);
    if (existing.length === 0) {
      const hash = await bcrypt.hash(env.seedAdmin.password, env.bcryptRounds);
      await pool.query(
        `INSERT INTO users (name, email, password, role, email_verified, status)
         VALUES (?, ?, ?, 'admin', 1, 'active')`,
        [env.seedAdmin.name, env.seedAdmin.email.toLowerCase(), hash]
      );
      logger.info('Seeded initial admin user from environment variables.');
    }
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => {
      logger.info('Database migrations completed.');
      process.exit(0);
    })
    .catch((err) => {
      logger.error('Migration failed', { message: err.message });
      process.exit(1);
    });
}

module.exports = { runMigrations };
