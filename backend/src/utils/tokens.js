const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const signAccessToken = (user) =>
  jwt.sign(
    { sub: String(user.id), role: user.role, email: user.email, name: user.name },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn, issuer: 'physioai-api' }
  );

const verifyAccessToken = (token) =>
  jwt.verify(token, env.jwt.secret, { issuer: 'physioai-api' });

const generateOneTimeToken = () => {
  const raw = crypto.randomBytes(32).toString('hex');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hash };
};

const hashToken = (raw) => crypto.createHash('sha256').update(String(raw)).digest('hex');

module.exports = { signAccessToken, verifyAccessToken, generateOneTimeToken, hashToken };
