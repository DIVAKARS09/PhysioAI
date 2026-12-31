const express = require('express');
const { getPool } = require('../../config/db');
const { sendSuccess, AppError } = require('../../utils/response');
const { authenticate } = require('../../middleware/auth');
const { requireRoles, authorizePatientAccess } = require('../../middleware/rbac');
const { sanitizeString } = require('../../utils/validation');
const { recordAudit } = require('../../services/auditService');

const router = express.Router();
router.use(authenticate);

router.get('/categories', async (_req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM exercise_categories ORDER BY sort_order ASC');
    return sendSuccess(res, { categories: rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/exercises', async (req, res, next) => {
  try {
    const pool = getPool();
    const params = [];
    const where = ['e.is_active = 1'];
    if (req.query.category) {
      where.push('c.slug = ?');
      params.push(String(req.query.category));
    }
    if (req.query.search) {
      where.push('(e.name LIKE ? OR e.description LIKE ?)');
      params.push(`%${req.query.search}%`, `%${req.query.search}%`);
    }
    const [rows] = await pool.query(
      `SELECT e.*, c.slug AS category_slug, c.name AS category_name, c.name_ta AS category_name_ta
       FROM exercise_library e
       JOIN exercise_categories c ON c.id = e.category_id
       WHERE ${where.join(' AND ')}
       ORDER BY c.sort_order ASC, e.name ASC`,
      params
    );
    return sendSuccess(res, { exercises: rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/exercises', requireRoles('doctor', 'admin'), async (req, res, next) => {
  try {
    const name = sanitizeString(req.body.name, 150);
    const description = sanitizeString(req.body.description, 2000);
    const categoryId = Number(req.body.category_id);
    if (!name || !description || !Number.isInteger(categoryId)) {
      throw new AppError('Name, description, and category_id are required.', 400);
    }

    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString(36)}`;
    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO exercise_library
        (category_id, slug, name, name_ta, description, difficulty, media_url,
         instructions_json, instructions_ta_json, default_sets, default_reps, default_rest_seconds,
         camera_position, relevant_landmarks_json, movement_phases_json, angle_rules_json,
         precautions, ai_tracking_compatible, clinician_validated, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        categoryId,
        slug,
        name,
        sanitizeString(req.body.name_ta, 200) || null,
        description,
        ['beginner', 'intermediate', 'advanced'].includes(req.body.difficulty) ? req.body.difficulty : 'beginner',
        sanitizeString(req.body.media_url, 500) || null,
        JSON.stringify(Array.isArray(req.body.instructions) ? req.body.instructions : []),
        req.body.instructions_ta ? JSON.stringify(req.body.instructions_ta) : null,
        Math.max(1, Number(req.body.default_sets) || 2),
        Math.max(1, Number(req.body.default_reps) || 10),
        Math.max(10, Number(req.body.default_rest_seconds) || 45),
        sanitizeString(req.body.camera_position, 255) || 'Full body visible facing camera',
        req.body.relevant_landmarks ? JSON.stringify(req.body.relevant_landmarks) : null,
        req.body.movement_phases ? JSON.stringify(req.body.movement_phases) : null,
        req.body.angle_rules ? JSON.stringify(req.body.angle_rules) : null,
        sanitizeString(req.body.precautions, 1000) || null,
        req.body.ai_tracking_compatible ? 1 : 0,
        req.body.clinician_validated ? 1 : 0,
        req.user.id,
      ]
    );

    await recordAudit({ actorUserId: req.user.id, action: 'exercise.created', resourceType: 'exercise', resourceId: result.insertId, ipAddress: req.ip });
    return sendSuccess(res, { id: result.insertId }, 201);
  } catch (err) {
    return next(err);
  }
});

// Treatment plans (create new versioned plan for assigned patient)
router.post('/treatment-plans', requireRoles('doctor', 'admin'), authorizePatientAccess, async (req, res, next) => {
  try {
    const patientId = Number(req.body.patient_id);
    const title = sanitizeString(req.body.title, 180);
    const items = Array.isArray(req.body.exercises) ? req.body.exercises : [];
    if (!title || items.length === 0) {
      throw new AppError('Plan title and at least one prescribed exercise are required.', 400);
    }

    const pool = getPool();
    let version = 1;
    let parentPlanId = null;
    if (req.body.parent_plan_id) {
      const [[prev]] = await pool.query('SELECT id, version FROM treatment_plans WHERE id = ? AND patient_id = ?', [
        Number(req.body.parent_plan_id),
        patientId,
      ]);
      if (prev) {
        parentPlanId = prev.id;
        version = prev.version + 1;
        await pool.query("UPDATE treatment_plans SET status = 'archived' WHERE id = ?", [prev.id]);
      }
    }

    const [planResult] = await pool.query(
      `INSERT INTO treatment_plans
        (patient_id, doctor_id, title, goals, clinician_notes, milestones_json, start_date, end_date, version, parent_plan_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
      [
        patientId,
        req.user.id,
        title,
        sanitizeString(req.body.goals, 2000) || null,
        sanitizeString(req.body.clinician_notes, 2000) || null,
        req.body.milestones ? JSON.stringify(req.body.milestones) : null,
        req.body.start_date || new Date().toISOString().slice(0, 10),
        req.body.end_date || null,
        version,
        parentPlanId,
      ]
    );
    const planId = planResult.insertId;

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      await pool.query(
        `INSERT INTO treatment_plan_exercises
          (plan_id, exercise_id, sets, reps, rest_seconds, target_duration_minutes, weekly_schedule_json, custom_angle_target_json, clinician_instructions, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          planId,
          Number(item.exercise_id),
          Math.max(1, Number(item.sets) || 2),
          Math.max(1, Number(item.reps) || 10),
          Math.max(10, Number(item.rest_seconds) || 45),
          Math.max(1, Number(item.target_duration_minutes) || 5),
          JSON.stringify(Array.isArray(item.weekly_schedule) ? item.weekly_schedule : ['Mon', 'Wed', 'Fri']),
          item.custom_angle_target ? JSON.stringify(item.custom_angle_target) : null,
          sanitizeString(item.clinician_instructions, 1000) || null,
          i,
        ]
      );
    }

    await pool.query(
      `INSERT INTO notifications (user_id, type, title, body)
       VALUES (?, 'plan_updated', 'New Rehabilitation Plan Assigned', ?)`,
      [patientId, `Your physiotherapist assigned "${title}" (v${version}).`]
    );
    await recordAudit({ actorUserId: req.user.id, action: 'treatment_plan.created', resourceType: 'treatment_plan', resourceId: planId, metadata: { patientId, version }, ipAddress: req.ip });
    return sendSuccess(res, { id: planId, version }, 201);
  } catch (err) {
    return next(err);
  }
});

// Get patient's active & historical treatment plans
router.get('/patients/:patientId/treatment-plans', authorizePatientAccess, async (req, res, next) => {
  try {
    const patientId = Number(req.params.patientId);
    const pool = getPool();
    const [plans] = await pool.query(
      `SELECT tp.*, u.name AS doctor_name FROM treatment_plans tp
       JOIN users u ON u.id = tp.doctor_id
       WHERE tp.patient_id = ? ORDER BY tp.created_at DESC`,
      [patientId]
    );
    for (const plan of plans) {
      const [exercises] = await pool.query(
        `SELECT tpe.*, el.name, el.name_ta, el.slug, el.description, el.media_url,
                el.instructions_json, el.instructions_ta_json, el.camera_position,
                el.angle_rules_json, el.ai_tracking_compatible, el.clinician_validated, el.precautions
         FROM treatment_plan_exercises tpe
         JOIN exercise_library el ON el.id = tpe.exercise_id
         WHERE tpe.plan_id = ? ORDER BY tpe.sort_order ASC`,
        [plan.id]
      );
      plan.exercises = exercises;
    }
    return sendSuccess(res, { plans });
  } catch (err) {
    return next(err);
  }
});

// Record completed AI exercise session + assessments
router.post('/sessions', requireRoles('patient', 'doctor', 'admin'), async (req, res, next) => {
  try {
    const patientId = req.user.role === 'patient' ? req.user.id : Number(req.body.patient_id);
    if (!Number.isInteger(patientId) || patientId <= 0) throw new AppError('Valid patient_id required.', 400);

    const assessments = Array.isArray(req.body.assessments) ? req.body.assessments : [];
    const totalReps = assessments.reduce((sum, a) => sum + (Number(a.reps_completed) || 0), 0);
    const totalSets = assessments.reduce((sum, a) => sum + (Number(a.sets_completed) || 0), 0);

    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO exercise_sessions
        (patient_id, plan_id, started_at, ended_at, duration_seconds, status,
         average_confidence, total_reps_completed, total_sets_completed, summary_json)
       VALUES (?, ?, ?, NOW(), ?, ?, ?, ?, ?, ?)`,
      [
        patientId,
        req.body.plan_id ? Number(req.body.plan_id) : null,
        req.body.started_at || new Date(),
        Math.max(0, Number(req.body.duration_seconds) || 0),
        ['completed', 'aborted'].includes(req.body.status) ? req.body.status : 'completed',
        req.body.average_confidence !== undefined ? Number(req.body.average_confidence) : null,
        totalReps,
        totalSets,
        req.body.summary ? JSON.stringify(req.body.summary) : null,
      ]
    );
    const sessionId = result.insertId;

    for (const a of assessments) {
      await pool.query(
        `INSERT INTO ai_movement_assessments
          (session_id, exercise_id, exercise_name, data_source, reps_completed, sets_completed,
           rom_min_deg, rom_max_deg, rom_avg_deg, left_right_symmetry_pct, avg_rep_duration_sec,
           tracking_confidence_pct, posture_warnings_json, clinician_validated)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          sessionId,
          a.exercise_id ? Number(a.exercise_id) : null,
          sanitizeString(a.exercise_name || 'Exercise', 150),
          a.data_source === 'manual_fallback' ? 'manual_fallback' : 'measured_ai',
          Math.max(0, Number(a.reps_completed) || 0),
          Math.max(0, Number(a.sets_completed) || 0),
          a.rom_min_deg ?? null,
          a.rom_max_deg ?? null,
          a.rom_avg_deg ?? null,
          a.left_right_symmetry_pct ?? null,
          a.avg_rep_duration_sec ?? null,
          a.tracking_confidence_pct ?? null,
          JSON.stringify(Array.isArray(a.posture_warnings) ? a.posture_warnings : []),
        ]
      );
    }

    await recordAudit({ actorUserId: req.user.id, action: 'session.recorded', resourceType: 'exercise_session', resourceId: sessionId, ipAddress: req.ip });
    return sendSuccess(res, { id: sessionId, total_reps_completed: totalReps, total_sets_completed: totalSets }, 201);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
