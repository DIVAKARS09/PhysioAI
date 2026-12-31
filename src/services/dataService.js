import { DEFAULT_EXERCISE_LIBRARY, EXERCISE_CATEGORIES } from '../shared/exerciseCatalog';

const DEMO_STORE_KEY = 'physioai_platform_demo_v2';
const SESSION_KEY = 'physioai_auth_session';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');
export const IS_DEMO_MODE = String(import.meta.env.VITE_DEMO_MODE ?? 'true').toLowerCase() !== 'false';

export const DEMO_ACCOUNTS = {
  patient: { email: 'patient@physio.ai', password: 'Password123', label: 'Alex Rivera (Demo Patient)' },
  doctor: { email: 'doctor@physio.ai', password: 'Password123', label: 'Dr. Sam Chen (Demo Doctor)' },
  admin: { email: 'admin@physio.ai', password: 'Password123', label: 'Priya Nair (Demo Admin)' },
};

function createDemoSeed() {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  return {
    seq: { user: 5, exercise: 100, plan: 10, session: 10, log: 20, appt: 10, msg: 10, notif: 10, audit: 10 },
    users: [
      { id: 1, name: 'Alex Rivera', email: 'patient@physio.ai', phone: '+91 98400 11111', password: 'Password123', role: 'patient', status: 'active', email_verified: true, preferred_language: 'en', primary_condition: 'ACL Post-Op Recovery (Demo)', rehab_stage: 'subacute', created_at: new Date(now - 10 * day).toISOString() },
      { id: 2, name: 'Dr. Sam Chen', email: 'doctor@physio.ai', phone: '+91 98400 22222', password: 'Password123', role: 'doctor', status: 'active', email_verified: true, preferred_language: 'en', specialty: 'Orthopaedic Physiotherapy', created_at: new Date(now - 30 * day).toISOString() },
      { id: 3, name: 'Maya Patel', email: 'maya@physio.ai', phone: '+91 98400 33333', password: 'Password123', role: 'patient', status: 'active', email_verified: true, preferred_language: 'ta', primary_condition: 'Rotator Cuff Rehab (Demo)', rehab_stage: 'acute', created_at: new Date(now - 8 * day).toISOString() },
      { id: 4, name: 'Priya Nair', email: 'admin@physio.ai', phone: '+91 98400 44444', password: 'Password123', role: 'admin', status: 'active', email_verified: true, preferred_language: 'en', created_at: new Date(now - 45 * day).toISOString() },
    ],
    assignments: [
      { id: 1, doctor_id: 2, patient_id: 1, status: 'active', assigned_at: new Date(now - 9 * day).toISOString() },
      { id: 2, doctor_id: 2, patient_id: 3, status: 'active', assigned_at: new Date(now - 7 * day).toISOString() },
    ],
    medical_profiles: {
      1: {
        medical_history: 'Demo record: Right knee ACL reconstruction 6 weeks prior.',
        surgical_history: 'Right ACL autograft (demo).',
        current_medications: 'None reported.',
        allergies: 'No known drug allergies.',
        contraindications: 'Avoid deep pivoting under load.',
        baseline_assessment: 'Mild quadriceps inhibition; working toward full pain-free flexion.',
        baseline_pain_score: 5,
        baseline_mobility_notes: 'Knee ROM ~0–110° at intake (demo baseline).',
      },
      3: {
        medical_history: 'Demo record: Right supraspinatus tendinopathy.',
        surgical_history: 'None.',
        current_medications: 'NSAID PRN per physician.',
        allergies: 'None.',
        contraindications: 'Avoid overhead impingement angles.',
        baseline_assessment: 'Pain-limited shoulder flexion above 100°.',
        baseline_pain_score: 6,
        baseline_mobility_notes: 'Focus on pain-free active-assisted elevation.',
      },
    },
    exercises: DEFAULT_EXERCISE_LIBRARY.map((e) => ({ ...e })),
    treatment_plans: [
      {
        id: 1,
        patient_id: 1,
        doctor_id: 2,
        doctor_name: 'Dr. Sam Chen',
        title: 'Knee Stability & Mobility — Phase 2 (Demo)',
        goals: 'Improve controlled squat depth and symmetrical knee tracking with low pain (<=3/10).',
        clinician_notes: 'Stop immediately if swelling increases or sharp pain occurs.',
        start_date: new Date(now - 7 * day).toISOString().slice(0, 10),
        end_date: new Date(now + 21 * day).toISOString().slice(0, 10),
        version: 1,
        status: 'active',
        created_at: new Date(now - 7 * day).toISOString(),
        exercises: [
          { id: 101, exercise_id: 1, sets: 2, reps: 8, rest_seconds: 45, target_duration_minutes: 6, weekly_schedule: ['Mon', 'Wed', 'Fri'], clinician_instructions: 'Keep heels down and knees tracking over toes.', status: 'active' },
          { id: 102, exercise_id: 3, sets: 2, reps: 10, rest_seconds: 40, target_duration_minutes: 5, weekly_schedule: ['Mon', 'Wed', 'Fri'], clinician_instructions: 'Hold top position for 2 seconds without arching back.', status: 'active' },
          { id: 103, exercise_id: 4, sets: 2, reps: 10, rest_seconds: 30, target_duration_minutes: 4, weekly_schedule: ['Tue', 'Thu', 'Sat'], clinician_instructions: 'Use chair support lightly for balance.', status: 'active' },
        ],
      },
      {
        id: 2,
        patient_id: 3,
        doctor_id: 2,
        doctor_name: 'Dr. Sam Chen',
        title: 'Gentle Shoulder Elevation Protocol (Demo)',
        goals: 'Restore pain-free active shoulder flexion.',
        clinician_notes: 'Stop before pinching sensation.',
        start_date: new Date(now - 5 * day).toISOString().slice(0, 10),
        end_date: new Date(now + 25 * day).toISOString().slice(0, 10),
        version: 1,
        status: 'active',
        created_at: new Date(now - 5 * day).toISOString(),
        exercises: [
          { id: 201, exercise_id: 5, sets: 2, reps: 8, rest_seconds: 45, target_duration_minutes: 5, weekly_schedule: ['Mon', 'Wed', 'Fri'], clinician_instructions: 'Lift slowly within comfortable range only.', status: 'active' },
          { id: 202, exercise_id: 6, sets: 2, reps: 10, rest_seconds: 35, target_duration_minutes: 4, weekly_schedule: ['Tue', 'Thu'], clinician_instructions: 'Keep elbows tucked to sides.', status: 'active' },
        ],
      },
    ],
    exercise_sessions: [
      {
        id: 1,
        patient_id: 1,
        plan_id: 1,
        started_at: new Date(now - 2 * day).toISOString(),
        ended_at: new Date(now - 2 * day + 14 * 60000).toISOString(),
        duration_seconds: 840,
        status: 'completed',
        average_confidence: 88,
        total_reps_completed: 26,
        total_sets_completed: 4,
        data_source: 'demo_seed',
        assessments: [
          { exercise_id: 1, exercise_name: 'Bodyweight Squats', data_source: 'measured_ai', reps_completed: 16, sets_completed: 2, rom_min_deg: 92, rom_max_deg: 171, rom_avg_deg: 132, left_right_symmetry_pct: 91, avg_rep_duration_sec: 3.4, tracking_confidence_pct: 88, posture_warnings: [] },
        ],
      },
    ],
    health_logs: [
      { id: 1, patient_id: 1, pain_score: 5, fatigue_score: 4, swelling: 'mild', notes: 'Demo log: slight morning stiffness.', logged_at: new Date(now - 3 * day).toISOString(), data_source: 'patient_reported' },
      { id: 2, patient_id: 1, pain_score: 4, fatigue_score: 3, swelling: 'mild', notes: 'Demo log: comfortable after exercises.', logged_at: new Date(now - 2 * day).toISOString(), data_source: 'patient_reported' },
      { id: 3, patient_id: 1, pain_score: 3, fatigue_score: 2, swelling: 'none', notes: 'Demo log: improved confidence on stairs.', logged_at: new Date(now - 1 * day).toISOString(), data_source: 'patient_reported' },
      { id: 4, patient_id: 3, pain_score: 6, fatigue_score: 5, swelling: 'mild', notes: 'Demo log: mild discomfort lifting arm.', logged_at: new Date(now - 1 * day).toISOString(), data_source: 'patient_reported' },
    ],
    appointments: [
      { id: 1, doctor_id: 2, doctor_name: 'Dr. Sam Chen', patient_id: 1, patient_name: 'Alex Rivera', scheduled_at: new Date(now + 2 * day).toISOString(), duration_minutes: 30, visit_type: 'teleconsultation', meeting_url: '', status: 'scheduled', notes: 'Review squat ROM and progression.' },
      { id: 2, doctor_id: 2, doctor_name: 'Dr. Sam Chen', patient_id: 3, patient_name: 'Maya Patel', scheduled_at: new Date(now + 3 * day).toISOString(), duration_minutes: 30, visit_type: 'in_clinic', meeting_url: '', status: 'scheduled', notes: 'Shoulder reassessment.' },
    ],
    messages: [
      { id: 1, sender_id: 2, sender_name: 'Dr. Sam Chen', recipient_id: 1, body: 'Hi Alex, keep your tempo slow and pause if knee pain exceeds 4/10.', created_at: new Date(now - 1 * day).toISOString() },
      { id: 2, sender_id: 1, sender_name: 'Alex Rivera', recipient_id: 2, body: 'Thanks doctor, felt much steadier during today’s squats.', created_at: new Date(now - 18 * 3600000).toISOString() },
    ],
    notifications: [
      { id: 1, user_id: 1, type: 'plan_updated', title: 'Rehabilitation Plan Active', body: 'Your physiotherapist assigned Knee Stability & Mobility — Phase 2 (Demo).', is_read: 0, created_at: new Date(now - 2 * day).toISOString() },
      { id: 2, user_id: 1, type: 'reminder', title: 'Upcoming Teleconsultation', body: 'Follow-up video review with Dr. Sam Chen in 2 days.', is_read: 0, created_at: new Date(now - 5 * 3600000).toISOString() },
      { id: 3, user_id: 2, type: 'alert', title: 'Patient Pain Report', body: 'Maya Patel reported pain score 6/10 in latest check-in (demo).', is_read: 0, created_at: new Date(now - 6 * 3600000).toISOString() },
    ],
    consents: [
      { id: 1, user_id: 1, consent_type: 'data_processing', version: '1.0', accepted: true, accepted_at: new Date(now - 10 * day).toISOString() },
      { id: 2, user_id: 1, consent_type: 'camera_ai_analysis', version: '1.0', accepted: true, accepted_at: new Date(now - 10 * day).toISOString() },
    ],
    audit_logs: [
      { id: 1, actor_email: 'admin@physio.ai', action: 'demo.environment_initialized', resource_type: 'system', resource_id: 'physioai', created_at: new Date(now - 10 * day).toISOString() },
    ],
    clinical_assessments: [
      {
        id: 1,
        patient_id: 1,
        doctor_id: 2,
        doctor_name: 'Dr. Sam Chen',
        assessment_type: 'initial',
        presenting_complaints: 'Demo intake: Post-ACL stiffness and mild swelling on stair descent.',
        medical_history: 'Right knee ACL reconstruction 6 weeks prior.',
        pain_score: 5,
        affected_regions: ['right_knee', 'right_hip'],
        rom_measurements: { knee_flexion_deg: 110, knee_extension_deg: -5 },
        muscle_strength: { quadriceps: '4/5', hamstrings: '4/5' },
        functional_limitations: 'Difficulty descending stairs without rail support.',
        rehab_goals: 'Restore 0–130° pain-free flexion and symmetrical squat mechanics.',
        precautions: 'Avoid pivoting and high-impact plyometrics.',
        observations: 'Mild quad inhibition noted at terminal extension (demo).',
        assessed_at: new Date(now - 9 * day).toISOString(),
      },
    ],
    clinical_notes: [
      {
        id: 1,
        patient_id: 1,
        patient_name: 'Alex Rivera',
        doctor_id: 2,
        doctor_name: 'Dr. Sam Chen',
        note_type: 'progress',
        title: 'Week 2 Rehabilitation Review (Demo)',
        subjective: 'Patient reports reduced morning stiffness and pain improved to 3/10.',
        objective: 'Completed 2x8 squats with 91% symmetry measured in demo session.',
        assessment: 'Progressing safely within Phase 2 guidelines.',
        plan: 'Continue current protocol; reassess ROM at upcoming teleconsultation.',
        follow_up_instructions: 'Pause if swelling increases overnight.',
        created_at: new Date(now - 2 * day).toISOString(),
      },
    ],
    settings: {
      clinic_name: 'PhysioAI Rehabilitation Platform (Demo)',
      min_visibility: 0.55,
      supported_languages: ['en', 'ta'],
    },
  };
}

function readDemoDb() {
  try {
    const raw = localStorage.getItem(DEMO_STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Re-seed below
  }
  const seed = createDemoSeed();
  localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(seed));
  return seed;
}

function writeDemoDb(db) {
  localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(db));
}

function pushAudit(db, actorEmail, action, resourceType, resourceId) {
  db.audit_logs.unshift({
    id: db.seq.audit++,
    actor_email: actorEmail || 'system',
    action,
    resource_type: resourceType,
    resource_id: String(resourceId || ''),
    created_at: new Date().toISOString(),
  });
}

export function getSavedSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  if (!session) localStorage.removeItem(SESSION_KEY);
  else localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

async function apiFetch(path, options = {}) {
  const session = getSavedSession();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.ok === false) throw new Error(body.error || `Request failed (${res.status})`);
  return body.data;
}

export function enrichPlanExercises(plan, exerciseLibrary) {
  if (!plan) return null;
  return {
    ...plan,
    exercises: (plan.exercises || []).map((item) => {
      const lib = exerciseLibrary.find((e) => Number(e.id) === Number(item.exercise_id)) || {};
      return {
        ...lib,
        ...item,
        name: item.name || lib.name,
        name_ta: item.name_ta || lib.name_ta,
        category_slug: item.category_slug || lib.category_slug,
        instructions: item.instructions || lib.instructions || [],
        instructions_ta: item.instructions_ta || lib.instructions_ta || [],
        camera_position: item.camera_position || lib.camera_position,
        angle_rules: item.angle_rules || lib.angle_rules || null,
        precautions: item.precautions || lib.precautions || '',
        media_url: item.media_url || lib.media_url || '',
        ai_tracking_compatible: Boolean(lib.ai_tracking_compatible ?? item.ai_tracking_compatible),
      };
    }),
  };
}

export const dataService = {
  isDemo: IS_DEMO_MODE,
  categories: EXERCISE_CATEGORIES,

  async login({ email, password }) {
    if (!IS_DEMO_MODE) return apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    const db = readDemoDb();
    const user = db.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
    if (!user || user.password !== password) throw new Error('Invalid email or password.');
    pushAudit(db, user.email, 'auth.login', 'user', user.id);
    writeDemoDb(db);
    const safeUser = { ...user };
    delete safeUser.password;
    return { token: `demo-token-${user.id}`, user: safeUser };
  },

  async register({ name, email, phone, password, role, preferred_language, accepted_consent }) {
    if (!IS_DEMO_MODE) {
      return apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, password, role, preferred_language, accepted_consent }),
      });
    }
    if (!accepted_consent) throw new Error('Please accept data processing consent to register.');
    if (String(password).length < 8) throw new Error('Password must be at least 8 characters.');
    const db = readDemoDb();
    const cleanEmail = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) throw new Error('Email is already registered.');

    const newId = db.seq.user++;
    const newUser = {
      id: newId,
      name: String(name).trim(),
      email: cleanEmail,
      phone: String(phone || '').trim(),
      password,
      role: role === 'doctor' ? 'doctor' : 'patient',
      status: 'active',
      email_verified: false,
      preferred_language: preferred_language === 'ta' ? 'ta' : 'en',
      primary_condition: 'Pending Initial Assessment',
      rehab_stage: 'intake',
      created_at: new Date().toISOString(),
    };
    db.users.push(newUser);
    db.consents.push({ id: Date.now(), user_id: newId, consent_type: 'data_processing', version: '1.0', accepted: true, accepted_at: new Date().toISOString() });
    if (newUser.role === 'patient') {
      db.medical_profiles[newId] = { medical_history: '', baseline_assessment: 'Pending clinician intake assessment.' };
      // In demo mode, link newly registered patient to Demo Doctor so doctor can view & prescribe immediately
      db.assignments.push({ id: Date.now(), doctor_id: 2, patient_id: newId, status: 'active', assigned_at: new Date().toISOString() });
    }
    pushAudit(db, cleanEmail, 'user.registered', 'user', newId);
    writeDemoDb(db);
    const safeUser = { ...newUser };
    delete safeUser.password;
    return { token: `demo-token-${newId}`, user: safeUser, verificationRequired: true };
  },

  async requestPasswordReset(email) {
    if (!IS_DEMO_MODE) return apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
    return { message: 'Demo mode: In production with SMTP configured, a password reset link would be emailed.' };
  },

  async recordConsent({ userId, consent_type, accepted }) {
    if (!IS_DEMO_MODE) return apiFetch('/auth/consents', { method: 'POST', body: JSON.stringify({ consent_type, accepted }) });
    const db = readDemoDb();
    db.consents.push({ id: Date.now(), user_id: userId, consent_type, version: '1.0', accepted: Boolean(accepted), accepted_at: new Date().toISOString() });
    writeDemoDb(db);
    return { recorded: true };
  },

  async getDoctorPatients(doctorUser, search = '') {
    if (!IS_DEMO_MODE) {
      const qs = search ? `?search=${encodeURIComponent(search)}` : '';
      return apiFetch(`/doctor/patients${qs}`);
    }
    const db = readDemoDb();
    const assignedIds =
      doctorUser.role === 'admin'
        ? db.users.filter((u) => u.role === 'patient').map((u) => u.id)
        : db.assignments.filter((a) => a.doctor_id === doctorUser.id && a.status === 'active').map((a) => a.patient_id);

    const q = search.trim().toLowerCase();
    const patients = db.users
      .filter((u) => u.role === 'patient' && assignedIds.includes(u.id))
      .filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.primary_condition || '').toLowerCase().includes(q))
      .map((u) => {
        const logs = db.health_logs.filter((l) => l.patient_id === u.id).sort((a, b) => new Date(b.logged_at) - new Date(a.logged_at));
        const sessions = db.exercise_sessions.filter((s) => s.patient_id === u.id).sort((a, b) => new Date(b.started_at) - new Date(a.started_at));
        return {
          ...u,
          password: undefined,
          latest_pain_score: logs[0]?.pain_score ?? null,
          latest_fatigue_score: logs[0]?.fatigue_score ?? null,
          last_log_at: logs[0]?.logged_at ?? null,
          completed_sessions: sessions.length,
          last_session_at: sessions[0]?.started_at ?? null,
        };
      });
    return { patients };
  },

  async getPatientSummary(patientId) {
    if (!IS_DEMO_MODE) return apiFetch(`/patients/${patientId}/summary`);
    const db = readDemoDb();
    const profile = db.users.find((u) => Number(u.id) === Number(patientId));
    if (!profile) throw new Error('Patient not found.');
    const plans = db.treatment_plans
      .filter((p) => Number(p.patient_id) === Number(patientId))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((p) => enrichPlanExercises(p, db.exercises));
    const healthLogs = db.health_logs
      .filter((l) => Number(l.patient_id) === Number(patientId))
      .sort((a, b) => new Date(b.logged_at) - new Date(a.logged_at));
    const sessions = db.exercise_sessions
      .filter((s) => Number(s.patient_id) === Number(patientId))
      .sort((a, b) => new Date(b.started_at) - new Date(a.started_at));
    const assessments = sessions.flatMap((s) => (s.assessments || []).map((a) => ({ ...a, session_id: s.id, recorded_at: s.started_at })));
    return {
      profile: { ...profile, password: undefined, ...(db.medical_profiles[patientId] || {}) },
      plans,
      healthLogs,
      sessions,
      assessments,
    };
  },

  async updateMedicalProfile(patientId, payload) {
    if (!IS_DEMO_MODE) return apiFetch(`/patients/${patientId}/medical-profile`, { method: 'PUT', body: JSON.stringify(payload) });
    const db = readDemoDb();
    db.medical_profiles[patientId] = { ...(db.medical_profiles[patientId] || {}), ...payload };
    const u = db.users.find((x) => Number(x.id) === Number(patientId));
    if (u && payload.primary_condition) u.primary_condition = payload.primary_condition;
    pushAudit(db, 'clinician', 'medical_profile.updated', 'patient', patientId);
    writeDemoDb(db);
    return { updated: true };
  },

  async submitHealthLog(payload) {
    if (!IS_DEMO_MODE) return apiFetch('/health-logs', { method: 'POST', body: JSON.stringify(payload) });
    const db = readDemoDb();
    const entry = {
      id: db.seq.log++,
      patient_id: Number(payload.patient_id),
      pain_score: Math.min(10, Math.max(0, Number(payload.pain_score))),
      fatigue_score: Math.min(10, Math.max(0, Number(payload.fatigue_score))),
      swelling: payload.swelling || 'none',
      notes: payload.notes || '',
      logged_at: new Date().toISOString(),
      data_source: 'patient_reported',
    };
    db.health_logs.unshift(entry);
    writeDemoDb(db);
    return entry;
  },

  async getExercises(category = '') {
    if (!IS_DEMO_MODE) {
      const qs = category ? `?category=${encodeURIComponent(category)}` : '';
      return apiFetch(`/exercises${qs}`);
    }
    const db = readDemoDb();
    const list = category ? db.exercises.filter((e) => e.category_slug === category) : db.exercises;
    return { exercises: list };
  },

  async createExercise(payload, actorEmail = 'clinician') {
    if (!IS_DEMO_MODE) return apiFetch('/exercises', { method: 'POST', body: JSON.stringify(payload) });
    const db = readDemoDb();
    const newEx = {
      id: db.seq.exercise++,
      slug: `${payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`,
      ...payload,
      clinician_validated: Boolean(payload.clinician_validated),
      ai_tracking_compatible: Boolean(payload.ai_tracking_compatible),
    };
    db.exercises.push(newEx);
    pushAudit(db, actorEmail, 'exercise.created', 'exercise', newEx.id);
    writeDemoDb(db);
    return newEx;
  },

  async createTreatmentPlan(payload, doctorUser) {
    if (!IS_DEMO_MODE) return apiFetch('/treatment-plans', { method: 'POST', body: JSON.stringify(payload) });
    const db = readDemoDb();
    const existingActive = db.treatment_plans.filter((p) => Number(p.patient_id) === Number(payload.patient_id) && p.status === 'active');
    const nextVersion = existingActive.length ? Math.max(...existingActive.map((p) => p.version || 1)) + 1 : 1;
    existingActive.forEach((p) => { p.status = 'archived'; });

    const newPlan = {
      id: db.seq.plan++,
      patient_id: Number(payload.patient_id),
      doctor_id: doctorUser.id,
      doctor_name: doctorUser.name,
      title: payload.title,
      goals: payload.goals || '',
      clinician_notes: payload.clinician_notes || '',
      start_date: payload.start_date || new Date().toISOString().slice(0, 10),
      end_date: payload.end_date || '',
      version: nextVersion,
      status: 'active',
      created_at: new Date().toISOString(),
      exercises: (payload.exercises || []).map((item, idx) => ({
        id: Date.now() + idx,
        exercise_id: Number(item.exercise_id),
        sets: Number(item.sets) || 2,
        reps: Number(item.reps) || 10,
        rest_seconds: Number(item.rest_seconds) || 45,
        target_duration_minutes: Number(item.target_duration_minutes) || 5,
        weekly_schedule: item.weekly_schedule || ['Mon', 'Wed', 'Fri'],
        clinician_instructions: item.clinician_instructions || '',
        status: 'active',
      })),
    };
    db.treatment_plans.unshift(newPlan);
    db.notifications.unshift({
      id: db.seq.notif++,
      user_id: Number(payload.patient_id),
      type: 'plan_updated',
      title: 'New Rehabilitation Plan Assigned',
      body: `${doctorUser.name} assigned "${newPlan.title}" (v${nextVersion}).`,
      is_read: 0,
      created_at: new Date().toISOString(),
    });
    pushAudit(db, doctorUser.email, 'treatment_plan.created', 'treatment_plan', newPlan.id);
    writeDemoDb(db);
    return enrichPlanExercises(newPlan, db.exercises);
  },

  async recordSession(payload) {
    if (!IS_DEMO_MODE) return apiFetch('/sessions', { method: 'POST', body: JSON.stringify(payload) });
    const db = readDemoDb();
    const assessments = payload.assessments || [];
    const session = {
      id: db.seq.session++,
      patient_id: Number(payload.patient_id),
      plan_id: payload.plan_id || null,
      started_at: payload.started_at || new Date().toISOString(),
      ended_at: new Date().toISOString(),
      duration_seconds: Number(payload.duration_seconds) || 0,
      status: payload.status || 'completed',
      average_confidence: payload.average_confidence ?? null,
      total_reps_completed: assessments.reduce((s, a) => s + (Number(a.reps_completed) || 0), 0),
      total_sets_completed: assessments.reduce((s, a) => s + (Number(a.sets_completed) || 0), 0),
      assessments,
    };
    db.exercise_sessions.unshift(session);
    pushAudit(db, 'patient', 'session.recorded', 'exercise_session', session.id);
    writeDemoDb(db);
    return session;
  },

  async getAppointments(user) {
    if (!IS_DEMO_MODE) return apiFetch('/appointments');
    const db = readDemoDb();
    const rows =
      user.role === 'admin'
        ? db.appointments
        : user.role === 'doctor'
        ? db.appointments.filter((a) => a.doctor_id === user.id)
        : db.appointments.filter((a) => a.patient_id === user.id);
    return { appointments: rows };
  },

  async createAppointment(payload, doctorUser) {
    if (!IS_DEMO_MODE) return apiFetch('/appointments', { method: 'POST', body: JSON.stringify(payload) });
    const db = readDemoDb();
    const newStart = new Date(payload.scheduled_at).getTime();
    const newEnd = newStart + (Number(payload.duration_minutes) || 30) * 60000;
    const conflict = db.appointments.find((other) => {
      if (other.doctor_id !== doctorUser.id || other.status !== 'scheduled') return false;
      const oStart = new Date(other.scheduled_at).getTime();
      const oEnd = oStart + (Number(other.duration_minutes) || 30) * 60000;
      return newStart < oEnd && newEnd > oStart;
    });
    if (conflict) {
      throw new Error(`Time slot conflicts with ${conflict.patient_name}'s scheduled visit.`);
    }
    const patient = db.users.find((u) => Number(u.id) === Number(payload.patient_id));
    const appt = {
      id: db.seq.appt++,
      doctor_id: doctorUser.id,
      doctor_name: doctorUser.name,
      patient_id: Number(payload.patient_id),
      patient_name: patient?.name || 'Patient',
      scheduled_at: payload.scheduled_at,
      duration_minutes: Number(payload.duration_minutes) || 30,
      visit_type: payload.visit_type || 'in_clinic',
      meeting_url: payload.meeting_url || '',
      status: 'scheduled',
      notes: payload.notes || '',
    };
    db.appointments.unshift(appt);
    db.notifications.unshift({
      id: db.seq.notif++,
      user_id: Number(payload.patient_id),
      type: 'appointment',
      title: 'Appointment Scheduled',
      body: `${appt.visit_type} with ${doctorUser.name} on ${new Date(appt.scheduled_at).toLocaleString()}.`,
      is_read: 0,
      created_at: new Date().toISOString(),
    });
    writeDemoDb(db);
    return appt;
  },

  async getMessages(userId, peerId) {
    if (!IS_DEMO_MODE) return apiFetch(`/messages/${peerId}`);
    const db = readDemoDb();
    const messages = db.messages.filter(
      (m) => (m.sender_id === userId && m.recipient_id === Number(peerId)) || (m.sender_id === Number(peerId) && m.recipient_id === userId)
    );
    return { messages };
  },

  async sendMessage(sender, recipientId, body) {
    if (!IS_DEMO_MODE) return apiFetch('/messages', { method: 'POST', body: JSON.stringify({ recipient_id: recipientId, body }) });
    const db = readDemoDb();
    const msg = { id: db.seq.msg++, sender_id: sender.id, sender_name: sender.name, recipient_id: Number(recipientId), body, created_at: new Date().toISOString() };
    db.messages.push(msg);
    writeDemoDb(db);
    return msg;
  },

  async getNotifications(userId) {
    if (!IS_DEMO_MODE) return apiFetch('/notifications');
    const db = readDemoDb();
    return { notifications: db.notifications.filter((n) => n.user_id === userId) };
  },

  async markNotificationRead(notifId, userId) {
    if (!IS_DEMO_MODE) return apiFetch(`/notifications/${notifId}/read`, { method: 'PUT' });
    const db = readDemoDb();
    const target = db.notifications.find((n) => n.id === notifId && n.user_id === userId);
    if (target) target.is_read = 1;
    writeDemoDb(db);
    return { updated: true };
  },

  async getAdminOverview() {
    if (!IS_DEMO_MODE) {
      const [users, logs, settings] = await Promise.all([
        apiFetch('/admin/users'),
        apiFetch('/admin/audit-logs'),
        apiFetch('/admin/settings'),
      ]);
      return { users: users.users, auditLogs: logs.logs, settings: settings.settings };
    }
    const db = readDemoDb();
    return {
      users: db.users.map((u) => {
        const copy = { ...u };
        delete copy.password;
        return copy;
      }),
      auditLogs: db.audit_logs,
      settings: Object.entries(db.settings).map(([setting_key, setting_value]) => ({ setting_key, setting_value })),
    };
  },

  async assignDoctorPatient(doctorId, patientId) {
    if (!IS_DEMO_MODE) return apiFetch('/admin/assignments', { method: 'POST', body: JSON.stringify({ doctor_id: doctorId, patient_id: patientId }) });
    const db = readDemoDb();
    if (!db.assignments.some((a) => a.doctor_id === Number(doctorId) && a.patient_id === Number(patientId))) {
      db.assignments.push({ id: Date.now(), doctor_id: Number(doctorId), patient_id: Number(patientId), status: 'active', assigned_at: new Date().toISOString() });
    }
    pushAudit(db, 'admin', 'assignment.created', 'assignment', `${doctorId}:${patientId}`);
    writeDemoDb(db);
    return { assigned: true };
  },

  async updateExercise(id, patch, actorEmail = 'clinician') {
    if (!IS_DEMO_MODE) return apiFetch(`/exercises/${id}`, { method: 'PUT', body: JSON.stringify(patch) });
    const db = readDemoDb();
    const target = db.exercises.find((e) => Number(e.id) === Number(id));
    if (!target) throw new Error('Exercise not found.');
    Object.assign(target, patch);
    pushAudit(db, actorEmail, 'exercise.updated', 'exercise', id);
    writeDemoDb(db);
    return target;
  },

  async getAllDoctorSessions(doctorUser) {
    if (!IS_DEMO_MODE) return apiFetch('/doctor/sessions');
    const db = readDemoDb();
    const allowedIds =
      doctorUser.role === 'admin'
        ? db.users.filter((u) => u.role === 'patient').map((u) => u.id)
        : db.assignments.filter((a) => a.doctor_id === doctorUser.id && a.status === 'active').map((a) => a.patient_id);
    const sessions = db.exercise_sessions
      .filter((s) => allowedIds.includes(Number(s.patient_id)))
      .map((s) => {
        const patient = db.users.find((u) => Number(u.id) === Number(s.patient_id));
        return { ...s, patient_name: patient?.name || 'Patient' };
      })
      .sort((a, b) => new Date(b.started_at) - new Date(a.started_at));
    return { sessions };
  },

  async getDoctorHealthLogs(doctorUser) {
    if (!IS_DEMO_MODE) {
      const pts = await apiFetch('/doctor/patients');
      const summaries = await Promise.all((pts.patients || []).map((p) => apiFetch(`/patients/${p.id}/summary`)));
      return {
        logs: summaries.flatMap((sum) => (sum.healthLogs || []).map((l) => ({ ...l, patient_name: sum.profile?.name || 'Patient' }))).sort((a, b) => new Date(b.logged_at) - new Date(a.logged_at)),
      };
    }
    const db = readDemoDb();
    const allowedIds =
      doctorUser.role === 'admin'
        ? db.users.filter((u) => u.role === 'patient').map((u) => u.id)
        : db.assignments.filter((a) => a.doctor_id === doctorUser.id && a.status === 'active').map((a) => a.patient_id);
    const logs = db.health_logs
      .filter((l) => allowedIds.includes(Number(l.patient_id)))
      .map((l) => {
        const patient = db.users.find((u) => Number(u.id) === Number(l.patient_id));
        return { ...l, patient_name: patient?.name || 'Patient' };
      })
      .sort((a, b) => new Date(b.logged_at) - new Date(a.logged_at));
    return { logs };
  },

  async getClinicalAssessments(patientId = null) {
    if (!IS_DEMO_MODE) {
      if (!patientId) return { assessments: [] };
      return apiFetch(`/patients/${patientId}/assessments`);
    }
    const db = readDemoDb();
    const list = db.clinical_assessments || [];
    const filtered = patientId ? list.filter((a) => Number(a.patient_id) === Number(patientId)) : list;
    return {
      assessments: filtered
        .map((a) => ({ ...a, patient_name: db.users.find((u) => Number(u.id) === Number(a.patient_id))?.name || 'Patient' }))
        .sort((a, b) => new Date(b.assessed_at) - new Date(a.assessed_at)),
    };
  },

  async createClinicalAssessment(patientId, payload, doctorUser) {
    if (!IS_DEMO_MODE) return apiFetch(`/patients/${patientId}/assessments`, { method: 'POST', body: JSON.stringify(payload) });
    const db = readDemoDb();
    if (!db.clinical_assessments) db.clinical_assessments = [];
    const record = {
      id: Date.now(),
      patient_id: Number(patientId),
      doctor_id: doctorUser.id,
      doctor_name: doctorUser.name,
      ...payload,
      assessed_at: payload.assessed_at || new Date().toISOString(),
    };
    db.clinical_assessments.unshift(record);
    pushAudit(db, doctorUser.email, 'clinical_assessment.created', 'assessment', record.id);
    writeDemoDb(db);
    return record;
  },

  async getClinicalNotes(patientId = null, search = '') {
    if (!IS_DEMO_MODE) {
      const params = new URLSearchParams();
      if (patientId) params.set('patient_id', patientId);
      if (search) params.set('search', search);
      const qs = params.toString();
      return apiFetch(`/clinical-notes${qs ? `?${qs}` : ''}`);
    }
    const db = readDemoDb();
    const q = search.trim().toLowerCase();
    const notes = (db.clinical_notes || [])
      .filter((n) => (!patientId || Number(n.patient_id) === Number(patientId)))
      .map((n) => ({
        ...n,
        patient_name: n.patient_name || db.users.find((u) => Number(u.id) === Number(n.patient_id))?.name || 'Patient',
      }))
      .filter((n) => !q || (n.title || '').toLowerCase().includes(q) || (n.patient_name || '').toLowerCase().includes(q) || (n.subjective || '').toLowerCase().includes(q) || (n.assessment || '').toLowerCase().includes(q))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return { notes };
  },

  async createClinicalNote(payload, doctorUser) {
    if (!IS_DEMO_MODE) return apiFetch('/clinical-notes', { method: 'POST', body: JSON.stringify(payload) });
    const db = readDemoDb();
    if (!db.clinical_notes) db.clinical_notes = [];
    const patient = db.users.find((u) => Number(u.id) === Number(payload.patient_id));
    const note = {
      id: Date.now(),
      patient_id: Number(payload.patient_id),
      patient_name: patient?.name || 'Patient',
      doctor_id: doctorUser.id,
      doctor_name: doctorUser.name,
      ...payload,
      created_at: new Date().toISOString(),
    };
    db.clinical_notes.unshift(note);
    pushAudit(db, doctorUser.email, 'clinical_note.created', 'clinical_note', note.id);
    writeDemoDb(db);
    return note;
  },

  async updateAppointment(id, patch, doctorUser) {
    if (!IS_DEMO_MODE) return apiFetch(`/appointments/${id}`, { method: 'PUT', body: JSON.stringify(patch) });
    const db = readDemoDb();
    const target = db.appointments.find((a) => Number(a.id) === Number(id));
    if (!target) throw new Error('Appointment not found.');
    const nextStart = new Date(patch.scheduled_at || target.scheduled_at).getTime();
    const nextDur = Number(patch.duration_minutes || target.duration_minutes || 30) * 60000;
    const nextEnd = nextStart + nextDur;
    if ((patch.status || target.status) === 'scheduled' && patch.scheduled_at) {
      const conflict = db.appointments.find((other) => {
        if (Number(other.id) === Number(id) || other.doctor_id !== target.doctor_id || other.status !== 'scheduled') return false;
        const oStart = new Date(other.scheduled_at).getTime();
        const oEnd = oStart + Number(other.duration_minutes || 30) * 60000;
        return nextStart < oEnd && nextEnd > oStart;
      });
      if (conflict) throw new Error(`Time slot conflicts with ${conflict.patient_name}'s appointment.`);
    }
    Object.assign(target, patch);
    pushAudit(db, doctorUser.email, 'appointment.updated', 'appointment', id);
    writeDemoDb(db);
    return target;
  },

  async getAllTreatmentPlans(doctorUser) {
    if (!IS_DEMO_MODE) {
      const pts = await apiFetch('/doctor/patients');
      const results = await Promise.all((pts.patients || []).map((p) => apiFetch(`/patients/${p.id}/treatment-plans`)));
      return { plans: results.flatMap((r) => r.plans || []) };
    }
    const db = readDemoDb();
    const allowedIds =
      doctorUser.role === 'admin'
        ? db.users.filter((u) => u.role === 'patient').map((u) => u.id)
        : db.assignments.filter((a) => a.doctor_id === doctorUser.id && a.status === 'active').map((a) => a.patient_id);
    const plans = db.treatment_plans
      .filter((p) => allowedIds.includes(Number(p.patient_id)))
      .map((p) => ({
        ...enrichPlanExercises(p, db.exercises),
        patient_name: db.users.find((u) => Number(u.id) === Number(p.patient_id))?.name || 'Patient',
      }))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return { plans };
  },

  async updateDoctorProfile(userId, patch) {
    if (!IS_DEMO_MODE) return { updated: true, ...patch };
    const db = readDemoDb();
    const user = db.users.find((u) => Number(u.id) === Number(userId));
    if (user) {
      if (patch.name) user.name = patch.name;
      if (patch.phone !== undefined) user.phone = patch.phone;
      if (patch.specialty !== undefined) user.specialty = patch.specialty;
      if (patch.clinic_name !== undefined) user.clinic_name = patch.clinic_name;
      if (patch.license_number !== undefined) user.license_number = patch.license_number;
      writeDemoDb(db);
    }
    return user;
  },
};
