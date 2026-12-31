-- PhysioAI Reference Seed Data (Migration 002)
-- Idempotent inserts for roles, permissions, 10 anatomical categories, and settings.

INSERT IGNORE INTO roles (name, description) VALUES
  ('patient', 'Patient receiving clinician-prescribed rehabilitation plans'),
  ('doctor', 'Licensed physiotherapist managing assigned patients and plans'),
  ('admin', 'System administrator managing clinics, users, settings, and audit logs');

INSERT IGNORE INTO permissions (code, description) VALUES
  ('self:read', 'Read own profile, plans, sessions, and logs'),
  ('self:write', 'Update own logs, sessions, consents, and messages'),
  ('patients:assigned:read', 'Read assigned patients and clinical history'),
  ('plans:manage', 'Create and version treatment plans for assigned patients'),
  ('exercises:manage', 'Create and update exercise library items and rules'),
  ('appointments:manage', 'Schedule and update clinic/teleconsultation appointments'),
  ('admin:manage', 'Manage users, assignments, audit logs, and global settings');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.name = 'patient' AND p.code IN ('self:read', 'self:write');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.name = 'doctor' AND p.code IN ('self:read', 'self:write', 'patients:assigned:read', 'plans:manage', 'exercises:manage', 'appointments:manage');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.name = 'admin';

INSERT IGNORE INTO exercise_categories (slug, name, name_ta, description, sort_order) VALUES
  ('neck', 'Neck', 'கழுத்து', 'Cervical mobility and posture exercises', 1),
  ('shoulder', 'Shoulder', 'தோள்பட்டை', 'Glenohumeral and scapular control exercises', 2),
  ('elbow', 'Elbow', 'முழங்கை', 'Flexion, extension, and forearm mobility', 3),
  ('wrist-hand', 'Wrist and Hand', 'மணிக்கட்டு மற்றும் கை', 'Fine motor, grip, and tendon gliding', 4),
  ('upper-back', 'Upper Back', 'மேல் முதுகு', 'Thoracic mobility and postural endurance', 5),
  ('lower-back', 'Lower Back', 'கீழ் முதுகு', 'Lumbar stability and gentle mobility', 6),
  ('hip', 'Hip', 'இடுப்பு', 'Hip strength, stability, and gluteal activation', 7),
  ('knee', 'Knee', 'முழங்கால்', 'Knee flexion, extension, and tracking stability', 8),
  ('ankle-foot', 'Ankle and Foot', 'கணுக்கால் மற்றும் பாதம்', 'Dorsiflexion, plantarflexion, and proprioception', 9),
  ('balance-mobility', 'Balance and Mobility', 'சமநிலை மற்றும் இயக்கம்', 'Integrated gait, balance, and functional movement', 10);

INSERT IGNORE INTO application_settings (setting_key, setting_value, description) VALUES
  ('clinic_name', JSON_OBJECT('value', 'PhysioAI Rehabilitation Platform'), 'Display name for clinic headers and reports'),
  ('ai_clinical_disclaimer', JSON_OBJECT('enabled', true, 'text', 'AI tracking provides movement guidance only and is not a medical diagnosis. Clinician validation is required before clinical reliance.'), 'Safety disclaimer shown inside AI studio'),
  ('default_confidence_threshold', JSON_OBJECT('minVisibility', 0.55), 'Minimum MediaPipe landmark visibility required before pausing assessment'),
  ('supported_languages', JSON_ARRAY('en', 'ta'), 'UI and voice assistant languages');
