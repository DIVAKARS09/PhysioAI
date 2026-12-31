const { getPool } = require('../config/db');
const { AppError } = require('../utils/response');

function requireRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to access this resource.', 403));
    }
    return next();
  };
}

/**
 * Ensures:
 *  - admin can access any patient
 *  - patient can access only their own record
 *  - doctor can access only patients actively assigned in doctor_patient_assignments
 */
async function authorizePatientAccess(req, _res, next) {
  try {
    const patientId = Number(req.params.patientId || req.params.id || req.body.patient_id);
    if (!Number.isInteger(patientId) || patientId <= 0) {
      return next(new AppError('Valid patient ID is required.', 400));
    }
    if (req.user.role === 'admin') return next();
    if (req.user.role === 'patient') {
      if (req.user.id !== patientId) {
        return next(new AppError('Patients may only access their own records.', 403));
      }
      return next();
    }
    if (req.user.role === 'doctor') {
      const pool = getPool();
      const [rows] = await pool.query(
        `SELECT id FROM doctor_patient_assignments
         WHERE doctor_id = ? AND patient_id = ? AND status = 'active' LIMIT 1`,
        [req.user.id, patientId]
      );
      if (rows.length === 0) {
        return next(new AppError('You are not authorized to access this patient.', 403));
      }
      return next();
    }
    return next(new AppError('Access denied.', 403));
  } catch (err) {
    return next(err);
  }
}

module.exports = { requireRoles, authorizePatientAccess };
