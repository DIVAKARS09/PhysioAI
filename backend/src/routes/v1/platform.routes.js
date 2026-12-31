const express = require('express');
const { getPool } = require('../../config/db');
const { sendSuccess, AppError } = require('../../utils/response');
const { authenticate } = require('../../middleware/auth');
const { requireRoles } = require('../../middleware/rbac');
const { sanitizeString } = require('../../utils/validation');
const { recordAudit } = require('../../services/auditService');

const router = express.Router();
router.use(authenticate);

// Appointments
router.get('/appointments', async (req, res, next) => {
  try {
    const pool = getPool();
    let sql = `SELECT a.*, d.name AS doctor_name, p.name AS patient_name
               FROM appointments a
               JOIN users d ON d.id = a.doctor_id
               JOIN users p ON p.id = a.patient_id`;
    const params = [];
    if (req.user.role === 'patient') {
      sql += ' WHERE a.patient_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'doctor') {
      sql += ' WHERE a.doctor_id = ?';
      params.push(req.user.id);
    }
    sql += ' ORDER BY a.scheduled_at DESC LIMIT 100';
    const [rows] = await pool.query(sql, params);
    return sendSuccess(res, { appointments: rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/appointments', requireRoles('doctor', 'admin'), async (req, res, next) => {
  try {
    const patientId = Number(req.body.patient_id);
    const doctorId = req.user.role === 'doctor' ? req.user.id : Number(req.body.doctor_id);
    const scheduledAt = req.body.scheduled_at;
    if (!Number.isInteger(patientId) || !Number.isInteger(doctorId) || !scheduledAt) {
      throw new AppError('doctor_id, patient_id, and scheduled_at are required.', 400);
    }
    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO appointments (doctor_id, patient_id, scheduled_at, duration_minutes, visit_type, meeting_url, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, 'scheduled', ?)`,
      [
        doctorId,
        patientId,
        scheduledAt,
        Math.max(15, Number(req.body.duration_minutes) || 30),
        ['in_clinic', 'teleconsultation', 'follow_up'].includes(req.body.visit_type) ? req.body.visit_type : 'in_clinic',
        sanitizeString(req.body.meeting_url, 500) || null,
        sanitizeString(req.body.notes, 1000) || null,
      ]
    );
    await recordAudit({ actorUserId: req.user.id, action: 'appointment.created', resourceType: 'appointment', resourceId: result.insertId, ipAddress: req.ip });
    return sendSuccess(res, { id: result.insertId }, 201);
  } catch (err) {
    return next(err);
  }
});

// Messages
router.get('/messages/:peerId', async (req, res, next) => {
  try {
    const peerId = Number(req.params.peerId);
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT m.*, s.name AS sender_name FROM messages m
       JOIN users s ON s.id = m.sender_id
       WHERE (m.sender_id = ? AND m.recipient_id = ?) OR (m.sender_id = ? AND m.recipient_id = ?)
       ORDER BY m.created_at ASC LIMIT 200`,
      [req.user.id, peerId, peerId, req.user.id]
    );
    return sendSuccess(res, { messages: rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/messages', async (req, res, next) => {
  try {
    const recipientId = Number(req.body.recipient_id);
    const body = sanitizeString(req.body.body, 2000);
    if (!Number.isInteger(recipientId) || !body) throw new AppError('Recipient and message body are required.', 400);

    const pool = getPool();
    const [result] = await pool.query('INSERT INTO messages (sender_id, recipient_id, body) VALUES (?, ?, ?)', [
      req.user.id,
      recipientId,
      body,
    ]);
    return sendSuccess(res, { id: result.insertId }, 201);
  } catch (err) {
    return next(err);
  }
});

// Notifications
router.get('/notifications', async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [req.user.id]
    );
    return sendSuccess(res, { notifications: rows });
  } catch (err) {
    return next(err);
  }
});

router.put('/notifications/:id/read', async (req, res, next) => {
  try {
    const pool = getPool();
    await pool.query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [Number(req.params.id), req.user.id]);
    return sendSuccess(res, { updated: true });
  } catch (err) {
    return next(err);
  }
});

// Admin endpoints
router.get('/admin/users', requireRoles('admin'), async (_req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT id, name, email, phone, role, status, email_verified, preferred_language, last_login_at, created_at FROM users ORDER BY created_at DESC'
    );
    return sendSuccess(res, { users: rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/admin/assignments', requireRoles('admin'), async (req, res, next) => {
  try {
    const doctorId = Number(req.body.doctor_id);
    const patientId = Number(req.body.patient_id);
    if (!Number.isInteger(doctorId) || !Number.isInteger(patientId)) {
      throw new AppError('Valid doctor_id and patient_id are required.', 400);
    }
    const pool = getPool();
    await pool.query(
      `INSERT INTO doctor_patient_assignments (doctor_id, patient_id, status, assigned_by)
       VALUES (?, ?, 'active', ?)
       ON DUPLICATE KEY UPDATE status = 'active', assigned_by = VALUES(assigned_by)`,
      [doctorId, patientId, req.user.id]
    );
    await recordAudit({ actorUserId: req.user.id, action: 'assignment.created', resourceType: 'assignment', resourceId: `${doctorId}:${patientId}`, ipAddress: req.ip });
    return sendSuccess(res, { assigned: true }, 201);
  } catch (err) {
    return next(err);
  }
});

router.get('/admin/audit-logs', requireRoles('admin'), async (_req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT al.*, u.email AS actor_email FROM audit_logs al
       LEFT JOIN users u ON u.id = al.actor_user_id
       ORDER BY al.created_at DESC LIMIT 200`
    );
    return sendSuccess(res, { logs: rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/admin/settings', requireRoles('admin'), async (_req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM application_settings ORDER BY setting_key ASC');
    return sendSuccess(res, { settings: rows });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
