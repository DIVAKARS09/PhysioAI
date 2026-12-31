-- PhysioAI Migration 003: Clinical Assessments, SOAP Notes, Exercise Archiving, and Appointment Overlap Indexing

CREATE TABLE IF NOT EXISTS clinical_assessments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  doctor_id INT NOT NULL,
  assessment_type ENUM('initial', 'follow_up', 'discharge') NOT NULL DEFAULT 'initial',
  presenting_complaints TEXT NOT NULL,
  medical_history TEXT DEFAULT NULL,
  pain_score TINYINT DEFAULT NULL,
  affected_regions_json JSON DEFAULT NULL,
  rom_measurements_json JSON DEFAULT NULL,
  muscle_strength_json JSON DEFAULT NULL,
  functional_limitations TEXT DEFAULT NULL,
  rehab_goals TEXT DEFAULT NULL,
  precautions TEXT DEFAULT NULL,
  observations TEXT DEFAULT NULL,
  assessed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_ca_patient_date (patient_id, assessed_at),
  INDEX idx_ca_doctor (doctor_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clinical_notes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  doctor_id INT NOT NULL,
  note_type ENUM('consultation', 'assessment', 'treatment', 'progress', 'follow_up') NOT NULL DEFAULT 'consultation',
  title VARCHAR(180) NOT NULL,
  subjective TEXT DEFAULT NULL,
  objective TEXT DEFAULT NULL,
  assessment TEXT DEFAULT NULL,
  plan TEXT DEFAULT NULL,
  follow_up_instructions TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_cn_patient_created (patient_id, created_at),
  INDEX idx_cn_doctor (doctor_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
