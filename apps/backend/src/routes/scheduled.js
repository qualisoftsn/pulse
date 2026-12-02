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
      `SELECT sp.id, sp.platform, sp.scheduled_at, sp.status, sp.published_url, sp.published_at, sp.notes,
              b.id as brief_id, b.core_topic, b.youtube_title, b.youtube_description,
              b.linkedin_ceo_post, b.facebook_post, b.tiktok_reels_hook, b.instagram_caption,
              b.junior_shooting_script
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


// POST /api/scheduled/:id/publish - Marquer comme publié avec URL réelle
router.post('/:id/publish', authenticate, extractTenant, async (req, res) => {
  try {
    const { published_url, notes } = req.body;
    
    // 1. Mettre à jour le statut
    const r = await db.query(
      `UPDATE scheduled_posts
       SET status = 'published',
           published_at = NOW(),
           published_url = $1,
           notes = $2,
           updated_at = NOW()
       WHERE id = $3 AND tenant_id = $4
       RETURNING id, platform, status, published_at, published_url, brief_id`,
      [published_url || null, notes || null, req.params.id, req.tenantId]
    );
    
    if (r.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Publication non trouvée' });
    }
    
    // 2. Récupérer le titre du brief (optionnel, ne bloque pas)
    let title = null;
    try {
      if (r.rows[0].brief_id) {
        const b = await db.query('SELECT core_topic FROM briefs WHERE id = $1', [r.rows[0].brief_id]);
        title = b.rows[0]?.core_topic || null;
      }
    } catch (e) {
      console.warn('Brief retrieval warning:', e.message);
    }
    
    // 3. Logger l'activité (optionnel, ne bloque pas)
    try {
      await db.query(
        "INSERT INTO activity_logs (tenant_id, action, entity_type, entity_id, details) VALUES ($1, 'post_published', 'scheduled_post', $2, $3)",
        [req.tenantId, r.rows[0].id, JSON.stringify({ platform: r.rows[0].platform, url: published_url })]
      );
    } catch (e) {
      console.warn('Activity log warning:', e.message);
    }
    
    res.json({ success: true, data: { ...r.rows[0], title } });
  } catch (e) {
    console.error('Publish error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});




// POST /api/scheduled/:id/publish-queue - Publier via file d attente
router.post('/:id/publish-queue', authenticate, extractTenant, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Récupérer le post et le token OAuth
    const post = await db.query(
      `SELECT sp.*, ot.access_token, ot.linkedin_member_id 
       FROM scheduled_posts sp
       LEFT JOIN oauth_tokens ot ON ot.tenant_id = sp.tenant_id AND ot.platform = 'linkedin'
       WHERE sp.id = $1 AND sp.tenant_id = $2`,
      [id, req.tenantId]
    );
    
    if (!post.rows.length) {
      return res.status(404).json({ success: false, message: 'Post non trouvé' });
    }
    
    const postData = post.rows[0];
    
    if (!postData.access_token) {
      return res.status(400).json({ success: false, message: 'LinkedIn non connecté' });
    }
    
    if (postData.platform !== 'linkedin') {
      return res.status(400).json({ success: false, message: 'Publication automatique supportée uniquement pour LinkedIn' });
    }
    
    // Récupérer le contenu du brief
    let content = postData.core_topic || '';
    if (postData.brief_id) {
      const brief = await db.query(
        "SELECT linkedin_ceo_post FROM briefs WHERE id = $1",
        [postData.brief_id]
      );
      content = brief.rows[0]?.linkedin_ceo_post || content;
    }
    
    if (!content) {
      return res.status(400).json({ success: false, message: 'Contenu vide' });
    }
    
    // Ajouter à la file d attente
    let linkedinQueue;
    try {
      linkedinQueue = require('../workers/linkedinWorker');
    } catch (e) {
      console.warn('LinkedIn worker non disponible:', e.message);
      return res.status(503).json({ success: false, message: 'Service de publication indisponible' });
    }
    const job = await linkedinQueue.add({
      postId: id,
      tenantId: req.tenantId,
      content,
      accessToken: postData.access_token,
      linkedinMemberId: postData.linkedin_member_id,
    });
    
    // Mettre à jour le statut
    await db.query(
      "UPDATE scheduled_posts SET status = 'queued', updated_at = NOW() WHERE id = $1",
      [id]
    );
    
    res.json({ 
      success: true, 
      message: 'Publication ajoutee a la file d attente',
      data: { jobId: job.id, status: 'queued' }
    });
  } catch (error) {
    console.error('Publish queue error:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

module.exports = router;
