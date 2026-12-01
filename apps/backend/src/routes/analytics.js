const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { extractTenant, checkTenantStatus } = require('../middleware/tenant');

// GET /api/analytics/stats - Stats agrégées
router.get('/stats', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    const metrics = await db.query(
      `SELECT period, impressions, engagement_rate, clicks, leads, growth_impressions, growth_engagement
       FROM analytics_metrics WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 12`,
      [req.tenantId]
    );
    const briefs = await db.query(
      `SELECT status, COUNT(*) as count FROM briefs WHERE tenant_id = $1 GROUP BY status`,
      [req.tenantId]
    );
    const platforms = await db.query(
      `SELECT platform, followers_count, connected FROM social_connections WHERE tenant_id = $1`,
      [req.tenantId]
    );
    res.json({ success: true, data: { metrics: metrics.rows, briefs: briefs.rows, platforms: platforms.rows } });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// GET /api/analytics/profile - Infos utilisateur + tenant
router.get('/profile', authenticate, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.role, u.created_at,
              t.id as tenant_id, t.name as tenant_name, t.slug, t.industry, t.email as tenant_email,
              t.phone as tenant_phone, t.address, t.website,
              p.name as plan_name, p.price_monthly, p.briefs_per_month
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       LEFT JOIN plans p ON p.id = t.plan_id
       WHERE u.id = $1`,
      [req.user.userId]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Non trouvé' });
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

module.exports = router;
