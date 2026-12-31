const express = require('express');
const { getPool } = require('../../config/db');
const { sendSuccess, AppError } = require('../../utils/response');
const { authenticate } = require('../../middleware/auth');
const { requireRoles, authorizePatientAccess } = require('../../middleware/rbac');
const { sanitizeString } = require('../../utils/validation');
const { recordAudit } = require('../../services/auditService');

const router = express.Router();
router.use(authenticate);

// --- Clinical Assessments ---
router.get('/patients/:patientId/assessments', authorizePatientAccess, async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT ca.*, u.name AS doctor_name
       FROM clinical_assessments ca
       JOIN users u ON u.id = ca.doctor_id
       WHERE ca.patient_id = ?
       ORDER BY ca.assessed_at DESC`,
      [Number(req.params.patientId)]
    );
    return sendSuccess(res, { assessments: rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/patients/:patientId/assessments', requireRoles('doctor', 'admin'), authorizePatientAccess, async (req, res, next) => {
  try {
    const patientId = Number(req.params.patientId);
    const complaints = sanitizeString(req.body.presenting_complaints, 2000);
    if (!complaints) throw new AppError('Presenting complaints are required.', 400);

    const pool = getPool();
    const pain = req.body.pain_score !== undefined && req.body.pain_score !== '' ? Math.min(10, Math.max(0, Number(req.body.pain_score))) : null;
    const [result] = await pool.query(
      `INSERT INTO clinical_assessments
        (patient_id, doctor_id, assessment_type, presenting_complaints, medical_history, pain_score,
         affected_regions_json, rom_measurements_json, muscle_strength_json, functional_limitations,
         rehab_goals, precautions, observations, assessed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        patientId,
        req.user.id,
        ['initial', 'follow_up', 'discharge'].includes(req.body.assessment_type) ? req.body.assessment_type : 'initial',
        complaints,
        sanitizeString(req.body.medical_history, 2000) || null,
        Number.isFinite(pain) ? pain : null,
        JSON.stringify(Array.isArray(req.body.affected_regions) ? req.body.affected_regions : []),
        JSON.stringify(req.body.rom_measurements || {}),
        JSON.stringify(req.body.muscle_strength || {}),
        sanitizeString(req.body.functional_limitations, 1500) || null,
        sanitizeString(req.body.rehab_goals, 1500) || null,
        sanitizeString(req.body.precautions, 1500) || null,
        sanitizeString(req.body.observations, 2000) || null,
        req.body.assessed_at || new Date(),
      ]
    );
    await recordAudit({ actorUserId: req.user.id, action: 'clinical_assessment.created', resourceType: 'assessment', resourceId: result.insertId, ipAddress: req.ip });
    return sendSuccess(res, { id: result.insertId }, 201);
  } catch (err) {
    return next(err);
  }
});

// --- Structured SOAP Clinical Notes ---
router.get('/clinical-notes', requireRoles('doctor', 'admin'), async (req, res, next) => {
  try {
    const pool = getPool();
    const params = [];
    const where = [];
    if (req.user.role === 'doctor') {
      where.push('cn.doctor_id = ?');
      params.push(req.user.id);
    }
    if (req.query.patient_id) {
      where.push('cn.patient_id = ?');
      params.push(Number(req.query.patient_id));
    }
    if (req.query.search) {
      where.push('(cn.title LIKE ? OR cn.subjective LIKE ? OR cn.assessment LIKE ? OR p.name LIKE ?)');
      const like = `%${req.query.search}%`;
      params.push(like, like, like, like);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT cn.*, p.name AS patient_name, d.name AS doctor_name
       FROM clinical_notes cn
       JOIN users p ON p.id = cn.patient_id
       JOIN users d ON d.id = cn.doctor_id
       ${whereSql}
       ORDER BY cn.created_at DESC LIMIT 200`,
      params
    );
    return sendSuccess(res, { notes: rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/clinical-notes', requireRoles('doctor', 'admin'), authorizePatientAccess, async (req, res, next) => {
  try {
    const patientId = Number(req.body.patient_id);
    const title = sanitizeString(req.body.title, 180);
    if (!title) throw new AppError('Note title is required.', 400);

    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO clinical_notes
        (patient_id, doctor_id, note_type, title, subjective, objective, assessment, plan, follow_up_instructions)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        patientId,
        req.user.id,
        ['consultation', 'assessment', 'treatment', 'progress', 'follow_up'].includes(req.body.note_type) ? req.body.note_type : 'consultation',
        title,
        sanitizeString(req.body.subjective, 3000) || null,
        sanitizeString(req.body.objective, 3000) || null,
        sanitizeString(req.body.assessment, 3000) || null,
        sanitizeString(req.body.plan, 3000) || null,
        sanitizeString(req.body.follow_up_instructions, 2000) || null,
      ]
    );
    await recordAudit({ actorUserId: req.user.id, action: 'clinical_note.created', resourceType: 'clinical_note', resourceId: result.insertId, ipAddress: req.ip });
    return sendSuccess(res, { id: result.insertId }, 201);
  } catch (err) {
    return next(err);
  }
});

// --- Update / Archive Exercises ---
router.put('/exercises/:id', requireRoles('doctor', 'admin'), async (req, res, next) => {
  try {
    const exerciseId = Number(req.params.id);
    const pool = getPool();
    const [result] = await pool.query(
      `UPDATE exercise_library
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           difficulty = COALESCE(?, difficulty),
           default_sets = COALESCE(?, default_sets),
           default_reps = COALESCE(?, default_reps),
           default_rest_seconds = COALESCE(?, default_rest_seconds),
           camera_position = COALESCE(?, camera_position),
           precautions = COALESCE(?, precautions),
           clinician_validated = COALESCE(?, clinician_validated),
           is_active = COALESCE(?, is_active)
       WHERE id = ?`,
      [
        req.body.name ? sanitizeString(req.body.name, 150) : null,
        req.body.description ? sanitizeString(req.body.description, 2000) : null,
        ['beginner', 'intermediate', 'advanced'].includes(req.body.difficulty) ? req.body.difficulty : null,
        req.body.default_sets ? Number(req.body.default_sets) : null,
        req.body.default_reps ? Number(req.body.default_reps) : null,
        req.body.default_rest_seconds ? Number(req.body.default_rest_seconds) : null,
        req.body.camera_position ? sanitizeString(req.body.camera_position, 255) : null,
        req.body.precautions !== undefined ? sanitizeString(req.body.precautions, 1000) : null,
        req.body.clinician_validated !== undefined ? (req.body.clinician_validated ? 1 : 0) : null,
        req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : null,
        exerciseId,
      ]
    );
    if (result.affectedRows === 0) throw new AppError('Exercise not found.', 404);
    await recordAudit({ actorUserId: req.user.id, action: 'exercise.updated', resourceType: 'exercise', resourceId: exerciseId, ipAddress: req.ip });
    return sendSuccess(res, { updated: true });
  } catch (err) {
    return next(err);
  }
});

// --- Update / Reschedule / Cancel Appointment with overlap check ---
router.put('/appointments/:id', requireRoles('doctor', 'admin'), async (req, res, next) => {
  try {
    const apptId = Number(req.params.id);
    const pool = getPool();
    const [[existing]] = await pool.query('SELECT * FROM appointments WHERE id = ?', [apptId]);
    if (!existing) throw new AppError('Appointment not found.', 404);
    if (req.user.role === 'doctor' && existing.doctor_id !== req.user.id) {
      throw new AppError('Not authorized to modify this appointment.', 403);
    }

    const nextScheduled = req.body.scheduled_at || existing.scheduled_at;
    const nextDuration = Math.max(15, Number(req.body.duration_minutes) || existing.duration_minutes);
    const nextStatus = ['scheduled', 'completed', 'cancelled', 'no_show'].includes(req.body.status) ? req.body.status : existing.status;

    if (nextStatus === 'scheduled' && req.body.scheduled_at) {
      const [conflicts] = await pool.query(
        `SELECT id FROM appointments
         WHERE doctor_id = ? AND id != ? AND status = 'scheduled'
           AND scheduled_at < DATE_ADD(?, INTERVAL ? MINUTE)
           AND DATE_ADD(scheduled_at, INTERVAL duration_minutes MINUTE) > ?
         LIMIT 1`,
        [existing.doctor_id, apptId, nextScheduled, nextDuration, nextScheduled]
      );
      if (conflicts.length > 0) throw new AppError('Time slot conflicts with an existing scheduled appointment.', 409);
    }

    await pool.query(
      `UPDATE appointments SET scheduled_at = ?, duration_minutes = ?, status = ?, meeting_url = ?, notes = ? WHERE id = ?`,
      [
        nextScheduled,
        nextDuration,
        nextStatus,
        req.body.meeting_url !== undefined ? sanitizeString(req.body.meeting_url, 500) : existing.meeting_url,
        req.body.notes !== undefined ? sanitizeString(req.body.notes, 1000) : existing.notes,
        apptId,
      ]
    );
    await recordAudit({ actorUserId: req.user.id, action: 'appointment.updated', resourceType: 'appointment', resourceId: apptId, metadata: { status: nextStatus }, ipAddress: req.ip });
    return sendSuccess(res, { updated: true });
  } catch (err) {
    return next(err);
  }
});

// --- All AI sessions across authorized patients ---
router.get('/doctor/sessions', requireRoles('doctor', 'admin'), async (req, res, next) => {
  try {
    const pool = getPool();
    const params = [];
    let joinSql = '';
    if (req.user.role === 'doctor') {
      joinSql = "JOIN doctor_patient_assignments dpa ON dpa.patient_id = es.patient_id AND dpa.doctor_id = ? AND dpa.status = 'active'";
      params.push(req.user.id);
    }
    const [sessions] = await pool.query(
      `SELECT es.*, u.name AS patient_name
       FROM exercise_sessions es
       JOIN users u ON u.id = es.patient_id
       ${joinSql}
       ORDER BY es.started_at DESC LIMIT 100`,
      params
    );
    for (const s of sessions) {
      const [assessments] = await pool.query('SELECT * FROM ai_movement_assessments WHERE session_id = ?', [s.id]);
      s.assessments = assessments;
    }
    return sendSuccess(res, { sessions });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
