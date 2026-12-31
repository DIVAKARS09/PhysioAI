const express = require('express');
const bcrypt = require('bcryptjs');
const env = require('../../config/env');
const { getPool } = require('../../config/db');
const { sendSuccess, AppError } = require('../../utils/response');
const { signAccessToken, generateOneTimeToken, hashToken } = require('../../utils/tokens');
const { isValidEmail, validatePasswordStrength, sanitizeString } = require('../../utils/validation');
const { authenticate } = require('../../middleware/auth');
const { authLimiter } = require('../../middleware/rateLimit');
const { recordAudit } = require('../../services/auditService');
const logger = require('../../config/logger');

const router = express.Router();

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const name = sanitizeString(req.body.name, 120);
    const email = sanitizeString(req.body.email, 190).toLowerCase();
    const phone = sanitizeString(req.body.phone, 30);
    const password = String(req.body.password || '');
    const requestedRole = req.body.role === 'doctor' ? 'doctor' : 'patient';
    const preferredLanguage = req.body.preferred_language === 'ta' ? 'ta' : 'en';
    const acceptedConsent = Boolean(req.body.accepted_consent);

    if (!name) throw new AppError('Full name is required.', 400);
    if (!isValidEmail(email)) throw new AppError('A valid email address is required.', 400);
    const pwError = validatePasswordStrength(password);
    if (pwError) throw new AppError(pwError, 400);
    if (!acceptedConsent) throw new AppError('Consent for data processing is required to register.', 400);

    const pool = getPool();
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) throw new AppError('This email is already registered.', 409);

    const hashed = await bcrypt.hash(password, env.bcryptRounds);
    const [result] = await pool.query(
      `INSERT INTO users (name, email, phone, password, role, preferred_language, email_verified, status)
       VALUES (?, ?, ?, ?, ?, ?, 0, 'active')`,
      [name, email, phone || null, hashed, requestedRole, preferredLanguage]
    );
    const userId = result.insertId;

    if (requestedRole === 'doctor') {
      await pool.query('INSERT INTO doctors (user_id) VALUES (?)', [userId]);
    } else {
      await pool.query('INSERT INTO patients (user_id) VALUES (?)', [userId]);
      await pool.query('INSERT INTO patient_medical_profiles (patient_id) VALUES (?)', [userId]);
    }

    await pool.query(
      `INSERT INTO consent_records (user_id, consent_type, version, accepted, ip_address)
       VALUES (?, 'data_processing', '1.0', 1, ?)`,
      [userId, req.ip]
    );

    const { raw: verifyToken, hash: verifyHash } = generateOneTimeToken();
    await pool.query(
      `INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR))`,
      [userId, verifyHash]
    );

    if (!env.isProduction) {
      logger.info('Development email verification token generated', { userId, tokenPreview: `${verifyToken.slice(0, 8)}...` });
    }

    const user = { id: userId, name, email, role: requestedRole, preferred_language: preferredLanguage, email_verified: false };
    const token = signAccessToken(user);

    await recordAudit({ actorUserId: userId, action: 'user.registered', resourceType: 'user', resourceId: userId, ipAddress: req.ip });
    return sendSuccess(res, { token, user, verificationRequired: true }, 201);
  } catch (err) {
    return next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const email = sanitizeString(req.body.email, 190).toLowerCase();
    const password = String(req.body.password || '');
    if (!isValidEmail(email) || !password) throw new AppError('Valid email and password are required.', 400);

    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT id, name, email, password, role, status, email_verified, preferred_language
       FROM users WHERE email = ? LIMIT 1`,
      [email]
    );
    if (rows.length === 0) throw new AppError('Invalid email or password.', 401);

    const userRow = rows[0];
    if (userRow.status !== 'active') throw new AppError('This account is inactive. Contact an administrator.', 403);

    const match = await bcrypt.compare(password, userRow.password);
    if (!match) {
      await recordAudit({ actorUserId: userRow.id, action: 'auth.login_failed', resourceType: 'user', resourceId: userRow.id, ipAddress: req.ip });
      throw new AppError('Invalid email or password.', 401);
    }

    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [userRow.id]);

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role: userRow.role,
      email_verified: Boolean(userRow.email_verified),
      preferred_language: userRow.preferred_language || 'en',
    };
    const token = signAccessToken(user);

    await recordAudit({ actorUserId: user.id, action: 'auth.login', resourceType: 'user', resourceId: user.id, ipAddress: req.ip });
    return sendSuccess(res, { token, user });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT id, name, email, phone, role, status, email_verified, preferred_language, last_login_at, created_at
       FROM users WHERE id = ? LIMIT 1`,
      [req.user.id]
    );
    if (rows.length === 0) throw new AppError('User not found.', 404);
    return sendSuccess(res, { user: { ...rows[0], email_verified: Boolean(rows[0].email_verified) } });
  } catch (err) {
    return next(err);
  }
});

router.post('/verify-email', authLimiter, async (req, res, next) => {
  try {
    const rawToken = sanitizeString(req.body.token, 128);
    if (!rawToken) throw new AppError('Verification token is required.', 400);

    const pool = getPool();
    const tokenHash = hashToken(rawToken);
    const [rows] = await pool.query(
      `SELECT id, user_id FROM email_verification_tokens
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW() LIMIT 1`,
      [tokenHash]
    );
    if (rows.length === 0) throw new AppError('Verification token is invalid or expired.', 400);

    await pool.query('UPDATE email_verification_tokens SET used_at = NOW() WHERE id = ?', [rows[0].id]);
    await pool.query('UPDATE users SET email_verified = 1 WHERE id = ?', [rows[0].user_id]);
    await recordAudit({ actorUserId: rows[0].user_id, action: 'auth.email_verified', resourceType: 'user', resourceId: rows[0].user_id, ipAddress: req.ip });

    return sendSuccess(res, { verified: true });
  } catch (err) {
    return next(err);
  }
});

router.post('/forgot-password', authLimiter, async (req, res, next) => {
  try {
    const email = sanitizeString(req.body.email, 190).toLowerCase();
    if (!isValidEmail(email)) throw new AppError('A valid email address is required.', 400);

    const pool = getPool();
    const [rows] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (rows.length > 0) {
      const { raw, hash } = generateOneTimeToken();
      await pool.query(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))`,
        [rows[0].id, hash]
      );
      if (!env.isProduction) {
        logger.info('Development password reset token generated', { userId: rows[0].id, tokenPreview: `${raw.slice(0, 8)}...` });
      }
      await recordAudit({ actorUserId: rows[0].id, action: 'auth.password_reset_requested', resourceType: 'user', resourceId: rows[0].id, ipAddress: req.ip });
    }

    // Always return identical message to prevent account enumeration
    return sendSuccess(res, { message: 'If an account matches that email, a password reset link has been queued.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/reset-password', authLimiter, async (req, res, next) => {
  try {
    const rawToken = sanitizeString(req.body.token, 128);
    const password = String(req.body.password || '');
    if (!rawToken) throw new AppError('Reset token is required.', 400);
    const pwError = validatePasswordStrength(password);
    if (pwError) throw new AppError(pwError, 400);

    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT id, user_id FROM password_reset_tokens
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW() LIMIT 1`,
      [hashToken(rawToken)]
    );
    if (rows.length === 0) throw new AppError('Reset token is invalid or expired.', 400);

    const hashed = await bcrypt.hash(password, env.bcryptRounds);
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, rows[0].user_id]);
    await pool.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?', [rows[0].id]);
    await recordAudit({ actorUserId: rows[0].user_id, action: 'auth.password_reset', resourceType: 'user', resourceId: rows[0].user_id, ipAddress: req.ip });

    return sendSuccess(res, { reset: true });
  } catch (err) {
    return next(err);
  }
});

router.post('/consents', authenticate, async (req, res, next) => {
  try {
    const allowed = ['data_processing', 'camera_ai_analysis', 'teleconsultation', 'clinical_sharing'];
    const consentType = req.body.consent_type;
    if (!allowed.includes(consentType)) throw new AppError('Invalid consent type.', 400);

    const pool = getPool();
    await pool.query(
      `INSERT INTO consent_records (user_id, consent_type, version, accepted, ip_address)
       VALUES (?, ?, ?, ?, ?)`,
      [req.user.id, consentType, sanitizeString(req.body.version || '1.0', 30), req.body.accepted ? 1 : 0, req.ip]
    );
    await recordAudit({ actorUserId: req.user.id, action: 'consent.recorded', resourceType: 'consent', resourceId: consentType, ipAddress: req.ip });
    return sendSuccess(res, { recorded: true }, 201);
  } catch (err) {
    return next(err);
  }
});

router.get('/consents', authenticate, async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT id, consent_type, version, accepted, accepted_at
       FROM consent_records WHERE user_id = ? ORDER BY accepted_at DESC`,
      [req.user.id]
    );
    return sendSuccess(res, { consents: rows });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
