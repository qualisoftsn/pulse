const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { extractTenant, checkTenantStatus } = require('../middleware/tenant');

// GET /api/dashboard - Agrégat avec VRAIES données de la base
router.get('/', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    // 1. Stats RÉELLES calculées depuis la base (pas de mock)
    const statsResult = await db.query(
      `SELECT
         COUNT(*)::int AS total_briefs,
         COUNT(*) FILTER (WHERE status = 'published')::int AS published_briefs,
         COUNT(*) FILTER (WHERE status = 'approved')::int AS approved_briefs,
         COUNT(*) FILTER (WHERE status IN ('draft','pending'))::int AS draft_briefs
       FROM briefs WHERE tenant_id = $1`,
      [req.tenantId]
    );

    const scheduledCount = await db.query(
      `SELECT COUNT(*)::int AS nb FROM scheduled_posts WHERE tenant_id = $1 AND status = 'scheduled'`,
      [req.tenantId]
    );

    const socialStats = await db.query(
      `SELECT
         COUNT(*) FILTER (WHERE connected = true)::int AS platforms_connected,
         COALESCE(SUM(followers_count) FILTER (WHERE connected = true), 0)::int AS total_followers
       FROM social_connections WHERE tenant_id = $1`,
      [req.tenantId]
    );

    const campaigns = await db.query(
      `SELECT id, name, platform, progress, status FROM campaigns
       WHERE tenant_id = $1 AND status = 'active' ORDER BY created_at DESC`,
      [req.tenantId]
    );

    const suggestions = await db.query(
      `SELECT id, category, title, description, generated FROM content_suggestions
       WHERE tenant_id = $1 AND generated = false ORDER BY created_at DESC LIMIT 3`,
      [req.tenantId]
    );

    const social = await db.query(
      `SELECT platform, account_name, account_handle, connected, followers_count
       FROM social_connections WHERE tenant_id = $1 ORDER BY platform`,
      [req.tenantId]
    );

    const scheduled = await db.query(
      `SELECT sp.id, sp.platform, sp.scheduled_at, b.id as brief_id, b.core_topic, b.youtube_title
       FROM scheduled_posts sp
       LEFT JOIN briefs b ON b.id = sp.brief_id
       WHERE sp.tenant_id = $1 AND sp.status = 'scheduled'
       ORDER BY sp.scheduled_at ASC LIMIT 10`,
      [req.tenantId]
    );

    const s = statsResult.rows[0] || {};
    const soc = socialStats.rows[0] || {};

    res.json({
      success: true,
      data: {
        stats: {
          total_briefs: s.total_briefs || 0,
          published_briefs: s.published_briefs || 0,
          approved_briefs: s.approved_briefs || 0,
          draft_briefs: s.draft_briefs || 0,
          scheduled_posts: scheduledCount.rows[0]?.nb || 0,
          platforms_connected: soc.platforms_connected || 0,
          total_followers: soc.total_followers || 0,
        },
        campaigns: campaigns.rows,
        suggestions: suggestions.rows,
        social: social.rows,
        scheduled: scheduled.rows,
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

module.exports = router;
