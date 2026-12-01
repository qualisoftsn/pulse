const express = require('express');
const router = express.Router();
const Joi = require('joi');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { extractTenant, checkTenantStatus } = require('../middleware/tenant');
const briefQueue = require('../queue/briefQueue');

// POST /api/briefs/generate
router.post('/generate', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    const schema = Joi.object({
      core_topic: Joi.string().min(10).max(500).required(),
      speaker: Joi.string().min(3).max(150).required(),
    });
    const { error, value } = schema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.details[0].message });

    const currentMonth = new Date().toISOString().slice(0, 7);
    const quotaResult = await db.query(
      'SELECT * FROM quotas WHERE tenant_id = $1 AND month = $2',
      [req.tenantId, currentMonth]
    );
    if (quotaResult.rows.length > 0 && quotaResult.rows[0].briefs_generated >= quotaResult.rows[0].briefs_limit) {
      return res.status(429).json({ success: false, message: 'Quota mensuel atteint' });
    }

    const briefResult = await db.query(
      `INSERT INTO briefs (tenant_id, user_id, core_topic, speaker, status)
       VALUES ($1, $2, $3, $4, 'pending')
       RETURNING id, core_topic, speaker, status, created_at`,
      [req.tenantId, req.user.userId, value.core_topic, value.speaker]
    );
    const brief = briefResult.rows[0];

    await briefQueue.add(
      { briefId: brief.id, tenantId: req.tenantId, userId: req.user.userId,
        coreTopic: value.core_topic, speaker: value.speaker },
      { jobId: brief.id }
    );

    if (quotaResult.rows.length === 0) {
      const planResult = await db.query(
        `SELECT p.briefs_per_month FROM tenants t JOIN plans p ON p.id = t.plan_id WHERE t.id = $1`,
        [req.tenantId]
      );
      const limit = planResult.rows[0] ? planResult.rows[0].briefs_per_month : 8;
      await db.query(
        `INSERT INTO quotas (tenant_id, month, briefs_generated, briefs_limit, users_count, users_limit)
         VALUES ($1, $2, 1, $3, 1, 100)`,
        [req.tenantId, currentMonth, limit]
      );
    } else {
      await db.query(
        `UPDATE quotas SET briefs_generated = briefs_generated + 1 WHERE tenant_id = $1 AND month = $2`,
        [req.tenantId, currentMonth]
      );
    }

    res.status(202).json({ success: true, message: 'Brief en cours de generation', data: brief });
  } catch (error) {
    console.error('Generate brief error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// GET /api/briefs
router.get('/', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT b.id, b.core_topic, b.speaker, b.status, b.created_at,
              b.youtube_title, b.tiktok_reels_hook, b.ai_model_used, b.generation_duration_ms
       FROM briefs b WHERE b.tenant_id = $1 ORDER BY b.created_at DESC`,
      [req.tenantId]
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('List briefs error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// GET /api/briefs/:id
router.get('/:id', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM briefs WHERE id = $1 AND tenant_id = $2',
      [req.params.id, req.tenantId]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Brief non trouve' });
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Get brief error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// GET /api/briefs
router.get('/', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT b.id, b.core_topic, b.speaker, b.status, b.created_at,
              b.youtube_title, b.tiktok_reels_hook, b.ai_model_used, b.generation_duration_ms
       FROM briefs b WHERE b.tenant_id = $1 ORDER BY b.created_at DESC`,
      [req.tenantId]
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('List briefs error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// GET /api/briefs/:id
router.get('/:id', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM briefs WHERE id = $1 AND tenant_id = $2',
      [req.params.id, req.tenantId]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Brief non trouve' });
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Get brief error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// PUT /api/briefs/:id/status - UNIQUE VERSION (sans updated_at redondant)
router.put('/:id/status', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['draft', 'approved', 'published', 'archived'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Statut invalide' });
    }
    const result = await db.query(
      `UPDATE briefs SET status = $1,
       published_at = CASE WHEN $1::varchar = 'published' THEN NOW() ELSE published_at END
       WHERE id = $2 AND tenant_id = $3 RETURNING *`,
      [status, req.params.id, req.tenantId]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Brief non trouve' });
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur: ' + error.message });
  }
});

module.exports = router;
