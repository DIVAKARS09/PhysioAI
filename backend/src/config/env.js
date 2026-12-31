const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const toInt = (val, fallback) => {
  const parsed = parseInt(val, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: toInt(process.env.PORT, 5000),
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: toInt(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'physioai',
  },
  jwt: {
    secret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-insecure-secret-change-in-env'),
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
  bcryptRounds: Math.max(10, toInt(process.env.BCRYPT_ROUNDS, 12)),
  rateLimit: {
    windowMs: toInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    max: toInt(process.env.RATE_LIMIT_MAX_REQUESTS, 300),
    authMax: toInt(process.env.AUTH_RATE_LIMIT_MAX, 20),
  },
  appUrl: process.env.APP_URL || 'http://localhost:5173',
  seedAdmin: {
    email: process.env.SEED_ADMIN_EMAIL || '',
    password: process.env.SEED_ADMIN_PASSWORD || '',
    name: process.env.SEED_ADMIN_NAME || 'System Administrator',
  },
};

if (env.isProduction && (!env.jwt.secret || env.jwt.secret.length < 32)) {
  throw new Error('FATAL: JWT_SECRET must be set to a strong random string (>=32 chars) in production.');
}

module.exports = env;
