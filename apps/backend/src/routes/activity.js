const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { extractTenant, checkTenantStatus } = require('../middleware/tenant');

// GET /api/activity - Flux d'activité du tenant
router.get('/', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const result = await db.query(
      `SELECT al.id, al.action, al.entity_type, al.entity_id, al.details, al.created_at,
              u.first_name || ' ' || u.last_name as user_name
       FROM activity_logs al
       LEFT JOIN users u ON u.id = al.user_id
       WHERE al.tenant_id = $1
       ORDER BY al.created_at DESC
       LIMIT $2`,
      [req.tenantId, parseInt(limit)]
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Activity error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

module.exports = router;
