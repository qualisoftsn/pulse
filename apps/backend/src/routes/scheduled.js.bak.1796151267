const express = require('express');
const router = express.Router();
const Joi = require('joi');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { extractTenant, checkTenantStatus } = require('../middleware/tenant');
const briefQueue = require('../queue/briefQueue');

// GET /api/scheduled
router.get('/', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT sp.id, sp.platform, sp.scheduled_at, sp.status,
              b.id as brief_id, b.core_topic, b.youtube_title
       FROM scheduled_posts sp
       LEFT JOIN briefs b ON b.id = sp.brief_id
       WHERE sp.tenant_id = $1
       ORDER BY sp.scheduled_at ASC`,
      [req.tenantId]
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('List scheduled error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// POST /api/scheduled - Planifier depuis un brief existant
router.post('/', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    const schema = Joi.object({
      brief_id: Joi.string().uuid().required(),
      platform: Joi.string().valid('linkedin','facebook','instagram','tiktok','youtube','whatsapp').required(),
      scheduled_at: Joi.string().isoDate().required(),
    });
    const { error, value } = schema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.details[0].message });

    const result = await db.query(
      `INSERT INTO scheduled_posts (tenant_id, brief_id, platform, scheduled_at, status)
       VALUES ($1, $2, $3, $4, 'scheduled') RETURNING *`,
      [req.tenantId, value.brief_id, value.platform, value.scheduled_at]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Create scheduled error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// POST /api/scheduled/from-suggestion - Planifier depuis une suggestion
router.post('/from-suggestion', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    const schema = Joi.object({
      suggestion_id: Joi.string().uuid().required(),
      platform: Joi.string().valid('linkedin','facebook','instagram','tiktok','youtube','whatsapp').required(),
      scheduled_at: Joi.string().isoDate().required(),
    });
    const { error, value } = schema.validate(req.body);
    if (error) return res.status(400).json({ success: false, message: error.details[0].message });

    // Récupérer la suggestion
    const sug = await db.query(
      `SELECT * FROM content_suggestions WHERE id = $1 AND tenant_id = $2`,
      [value.suggestion_id, req.tenantId]
    );
    if (sug.rows.length === 0) return res.status(404).json({ success: false, message: 'Suggestion non trouvée' });
    const s = sug.rows[0];

    // Si pas de brief associé, en générer un
    let briefId = s.brief_id;
    if (!briefId) {
      const core_topic = `${s.category} : ${s.title}. ${s.description}`;
      const speaker = 'Abdoulaye THIONGANE, CEO Qualisoft';
      const briefResult = await db.query(
        `INSERT INTO briefs (tenant_id, user_id, core_topic, speaker, status)
         VALUES ($1, $2, $3, $4, 'pending') RETURNING id`,
        [req.tenantId, req.user.userId, core_topic, speaker]
      );
      briefId = briefResult.rows[0].id;
      await briefQueue.add(
        { briefId, tenantId: req.tenantId, userId: req.user.userId, coreTopic: core_topic, speaker },
        { jobId: briefId }
      );
      await db.query(`UPDATE content_suggestions SET brief_id = $1, generated = true WHERE id = $2`, [briefId, s.id]);
    }

    // Créer le scheduled post
    const result = await db.query(
      `INSERT INTO scheduled_posts (tenant_id, brief_id, platform, scheduled_at, status)
       VALUES ($1, $2, $3, $4, 'scheduled') RETURNING *`,
      [req.tenantId, briefId, value.platform, value.scheduled_at]
    );

    res.status(201).json({ success: true, data: result.rows[0], brief_id: briefId });
  } catch (error) {
    console.error('From suggestion error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// DELETE /api/scheduled/:id
router.delete('/:id', authenticate, extractTenant, checkTenantStatus, async (req, res) => {
  try {
    const result = await db.query(
      `DELETE FROM scheduled_posts WHERE id = $1 AND tenant_id = $2 RETURNING id`,
      [req.params.id, req.tenantId]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Non trouvé' });
    res.json({ success: true });
  } catch (error) {
    console.error('Delete scheduled error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

module.exports = router;
