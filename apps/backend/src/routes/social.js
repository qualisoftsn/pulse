const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { extractTenant } = require('../middleware/tenant');

// GET /api/social/connections - Liste les connexions sociales du tenant
router.get('/connections', authenticate, extractTenant, async (req, res) => {
  try {
    const r = await db.query(
      'SELECT id, platform, account_name, account_handle, connected, followers_count, created_at FROM social_connections WHERE tenant_id=$1 ORDER BY platform',
      [req.tenantId]
    );
    res.json({ success: true, data: r.rows });
  } catch (e) {
    console.error('Social connections error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// POST /api/social/connect - Connecter un réseau social
router.post('/connect', authenticate, extractTenant, async (req, res) => {
  try {
    const { platform, account_name, account_handle } = req.body;
    if (!platform || !account_handle) {
      return res.status(400).json({ success: false, message: 'platform et account_handle requis' });
    }
    const r = await db.query(
      `INSERT INTO social_connections (tenant_id, platform, account_name, account_handle, connected)
       VALUES ($1, $2, $3, $4, true)
       ON CONFLICT (tenant_id, platform) DO UPDATE SET account_name=$3, account_handle=$4, connected=true, updated_at=NOW()
       RETURNING id, platform, account_name, account_handle, connected`,
      [req.tenantId, platform.toLowerCase(), account_name || account_handle, account_handle]
    );
    await db.query(
      "INSERT INTO activity_logs (tenant_id, action, entity_type, details) VALUES ($1, 'social_connected', 'social_connection', $2)",
      [req.tenantId, JSON.stringify({ platform, handle: account_handle })]
    );
    res.json({ success: true, data: r.rows[0] });
  } catch (e) {
    console.error('Social connect error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// DELETE /api/social/:id - Déconnecter un réseau social
router.delete('/:id', authenticate, extractTenant, async (req, res) => {
  try {
    const r = await db.query(
      "UPDATE social_connections SET connected=false, updated_at=NOW() WHERE id=$1 AND tenant_id=$2 RETURNING id",
      [req.params.id, req.tenantId]
    );
    if (r.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Connexion non trouvée' });
    }
    res.json({ success: true, message: 'Réseau déconnecté' });
  } catch (e) {
    console.error('Social disconnect error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});


// PUT /api/social/:id - Modifier un compte social
router.put('/:id', authenticate, extractTenant, async (req, res) => {
  try {
    const { account_name, account_handle } = req.body;
    if (!account_handle) {
      return res.status(400).json({ success: false, message: 'account_handle requis' });
    }
    const r = await db.query(
      "UPDATE social_connections SET account_name=$1, account_handle=$2, updated_at=NOW() WHERE id=$3 AND tenant_id=$4 RETURNING id, platform, account_name, account_handle",
      [account_name || account_handle, account_handle, req.params.id, req.tenantId]
    );
    if (r.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Connexion non trouvée' });
    }
    res.json({ success: true, data: r.rows[0] });
  } catch (e) {
    console.error('Social update error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

module.exports = router;
