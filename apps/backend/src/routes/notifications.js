const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { extractTenant } = require('../middleware/tenant');

// GET /api/notifications - Liste les notifications (unread first)
router.get('/', authenticate, extractTenant, async (req, res) => {
  try {
    const r = await db.query(
      `SELECT id, type, title, message, link, is_read, created_at 
       FROM notifications 
       WHERE tenant_id = $1 
       ORDER BY is_read ASC, created_at DESC 
       LIMIT 50`,
      [req.tenantId]
    );
    const unread = r.rows.filter(n => !n.is_read).length;
    res.json({ success: true, data: r.rows, unread });
  } catch (e) {
    console.error('Notifications error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// PUT /api/notifications/:id/read - Marquer comme lue
router.put('/:id/read', authenticate, extractTenant, async (req, res) => {
  try {
    await db.query(
      "UPDATE notifications SET is_read = TRUE WHERE id = $1 AND tenant_id = $2",
      [req.params.id, req.tenantId]
    );
    res.json({ success: true });
  } catch (e) {
    console.error('Mark read error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// PUT /api/notifications/read-all - Tout marquer comme lu
router.put('/read-all', authenticate, extractTenant, async (req, res) => {
  try {
    await db.query(
      "UPDATE notifications SET is_read = TRUE WHERE tenant_id = $1 AND is_read = FALSE",
      [req.tenantId]
    );
    res.json({ success: true });
  } catch (e) {
    console.error('Mark all read error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// DELETE /api/notifications/:id - Supprimer
router.delete('/:id', authenticate, extractTenant, async (req, res) => {
  try {
    await db.query(
      "DELETE FROM notifications WHERE id = $1 AND tenant_id = $2",
      [req.params.id, req.tenantId]
    );
    res.json({ success: true });
  } catch (e) {
    console.error('Delete notification error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

module.exports = router;
