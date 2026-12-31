const { getPool } = require('../config/db');
const logger = require('../config/logger');

async function recordAudit({ actorUserId = null, action, resourceType, resourceId = null, metadata = null, ipAddress = null }) {
  try {
    const pool = getPool();
    await pool.query(
      `INSERT INTO audit_logs (actor_user_id, action, resource_type, resource_id, metadata_json, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        actorUserId,
        action,
        resourceType,
        resourceId !== null ? String(resourceId) : null,
        metadata ? JSON.stringify(metadata) : null,
        ipAddress || null,
      ]
    );
  } catch (err) {
    logger.warn('Failed to write audit log', { action, message: err.message });
  }
}

module.exports = { recordAudit };
