const express = require('express');
const { getPool } = require('../../config/db');
const { sendSuccess, AppError } = require('../../utils/response');
const { authenticate } = require('../../middleware/auth');
const { requireRoles, authorizePatientAccess } = require('../../middleware/rbac');
const { parsePagination, sanitizeString } = require('../../utils/validation');
const { recordAudit } = require('../../services/auditService');

const router = express.Router();
router.use(authenticate);

// Doctor: only assigned patients (Admin can see all)
router.get('/doctor/patients', requireRoles('doctor', 'admin'), async (req, res, next) => {
  try {
    const pool = getPool();
    const { page, limit, offset, search } = parsePagination(req.query);
    const params = [];
    const conditions = ["u.role = 'patient'"];

    if (req.user.role === 'doctor') {
      conditions.push("dpa.doctor_id = ? AND dpa.status = 'active'");
      params.push(req.user.id);
    }
    if (search) {
      conditions.push('(u.name LIKE ? OR u.email LIKE ? OR COALESCE(p.primary_condition, "") LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const joinClause =
      req.user.role === 'doctor'
        ? 'JOIN doctor_patient_assignments dpa ON dpa.patient_id = u.id'
        : 'LEFT JOIN doctor_patient_assignments dpa ON dpa.patient_id = u.id AND dpa.status = "active"';

    const whereClause = conditions.join(' AND ');
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.preferred_language,
              p.primary_condition, p.rehab_stage,
              (SELECT pain_score FROM health_logs h WHERE h.patient_id = u.id ORDER BY h.logged_at DESC LIMIT 1) AS latest_pain_score,
              (SELECT fatigue_score FROM health_logs h WHERE h.patient_id = u.id ORDER BY h.logged_at DESC LIMIT 1) AS latest_fatigue_score,
              (SELECT logged_at FROM health_logs h WHERE h.patient_id = u.id ORDER BY h.logged_at DESC LIMIT 1) AS last_log_at,
              (SELECT COUNT(*) FROM exercise_sessions es WHERE es.patient_id = u.id AND es.status = 'completed') AS completed_sessions,
              (SELECT MAX(es.started_at) FROM exercise_sessions es WHERE es.patient_id = u.id) AS last_session_at
       FROM users u
       LEFT JOIN patients p ON p.user_id = u.id
       ${joinClause}
       WHERE ${whereClause}
       GROUP BY u.id
       ORDER BY u.name ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return sendSuccess(res, { patients: rows }, 200, { page, limit });
  } catch (err) {
    return next(err);
  }
});

// Patient full clinical summary (RBAC enforced)
router.get('/patients/:patientId/summary', authorizePatientAccess, async (req, res, next) => {
  try {
    const patientId = Number(req.params.patientId);
    const pool = getPool();

    const [[profile]] = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.preferred_language,
              p.date_of_birth, p.sex, p.primary_condition, p.rehab_stage,
              pm.medical_history, pm.surgical_history, pm.current_medications,
              pm.allergies, pm.contraindications, pm.baseline_assessment,
              pm.baseline_pain_score, pm.baseline_mobility_notes
       FROM users u
       LEFT JOIN patients p ON p.user_id = u.id
       LEFT JOIN patient_medical_profiles pm ON pm.patient_id = u.id
       WHERE u.id = ? AND u.role = 'patient' LIMIT 1`,
      [patientId]
    );
    if (!profile) throw new AppError('Patient not found.', 404);

    const [plans] = await pool.query(
      `SELECT * FROM treatment_plans WHERE patient_id = ? ORDER BY created_at DESC`,
      [patientId]
    );
    const [logs] = await pool.query(
      `SELECT id, pain_score, fatigue_score, swelling, notes, logged_at
       FROM health_logs WHERE patient_id = ? ORDER BY logged_at DESC LIMIT 30`,
      [patientId]
    );
    const [sessions] = await pool.query(
      `SELECT id, plan_id, started_at, ended_at, duration_seconds, status,
              average_confidence, total_reps_completed, total_sets_completed, summary_json
       FROM exercise_sessions WHERE patient_id = ? ORDER BY started_at DESC LIMIT 30`,
      [patientId]
    );
    const [assessments] = await pool.query(
      `SELECT ama.* FROM ai_movement_assessments ama
       JOIN exercise_sessions es ON es.id = ama.session_id
       WHERE es.patient_id = ? ORDER BY ama.recorded_at DESC LIMIT 50`,
      [patientId]
    );

    return sendSuccess(res, {
      profile,
      plans,
      healthLogs: logs,
      sessions,
      assessments,
      dataLabels: {
        sessions: 'measured_ai_or_manual',
        healthLogs: 'patient_reported',
        medicalProfile: 'clinician_assessed',
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Update medical profile / initial rehab assessment (doctor or admin)
router.put('/patients/:patientId/medical-profile', requireRoles('doctor', 'admin'), authorizePatientAccess, async (req, res, next) => {
  try {
    const patientId = Number(req.params.patientId);
    const pool = getPool();
    const baselinePain = req.body.baseline_pain_score !== undefined ? Math.min(10, Math.max(0, Number(req.body.baseline_pain_score))) : null;

    await pool.query(
      `INSERT INTO patient_medical_profiles
        (patient_id, medical_history, surgical_history, current_medications, allergies,
         contraindications, baseline_assessment, baseline_pain_score, baseline_mobility_notes, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         medical_history = VALUES(medical_history),
         surgical_history = VALUES(surgical_history),
         current_medications = VALUES(current_medications),
         allergies = VALUES(allergies),
         contraindications = VALUES(contraindications),
         baseline_assessment = VALUES(baseline_assessment),
         baseline_pain_score = VALUES(baseline_pain_score),
         baseline_mobility_notes = VALUES(baseline_mobility_notes),
         updated_by = VALUES(updated_by)`,
      [
        patientId,
        sanitizeString(req.body.medical_history, 2000),
        sanitizeString(req.body.surgical_history, 2000),
        sanitizeString(req.body.current_medications, 1000),
        sanitizeString(req.body.allergies, 1000),
        sanitizeString(req.body.contraindications, 1000),
        sanitizeString(req.body.baseline_assessment, 2000),
        Number.isFinite(baselinePain) ? baselinePain : null,
        sanitizeString(req.body.baseline_mobility_notes, 1000),
        req.user.id,
      ]
    );

    if (req.body.primary_condition) {
      await pool.query('UPDATE patients SET primary_condition = ? WHERE user_id = ?', [
        sanitizeString(req.body.primary_condition, 200),
        patientId,
      ]);
    }

    await recordAudit({ actorUserId: req.user.id, action: 'medical_profile.updated', resourceType: 'patient', resourceId: patientId, ipAddress: req.ip });
    return sendSuccess(res, { updated: true });
  } catch (err) {
    return next(err);
  }
});

// Patient daily health check-in (no fabricated compliance score)
router.post('/health-logs', authorizePatientAccess, async (req, res, next) => {
  try {
    const patientId = Number(req.body.patient_id || req.user.id);
    const pain = Number(req.body.pain_score);
    const fatigue = Number(req.body.fatigue_score);
    const swelling = ['none', 'mild', 'moderate', 'severe'].includes(req.body.swelling) ? req.body.swelling : 'none';
    const notes = sanitizeString(req.body.notes, 1500);

    if (!Number.isFinite(pain) || pain < 0 || pain > 10) throw new AppError('Pain score must be between 0 and 10.', 400);
    if (!Number.isFinite(fatigue) || fatigue < 0 || fatigue > 10) throw new AppError('Fatigue score must be between 0 and 10.', 400);

    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO health_logs (patient_id, pain_score, fatigue_score, swelling, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [patientId, Math.round(pain), Math.round(fatigue), swelling, notes || null]
    );

    await recordAudit({ actorUserId: req.user.id, action: 'health_log.created', resourceType: 'health_log', resourceId: result.insertId, ipAddress: req.ip });
    return sendSuccess(res, { id: result.insertId, data_source: 'patient_reported' }, 201);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
