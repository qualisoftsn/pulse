const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { extractTenant, checkTenantStatus } = require('../middleware/tenant');

/**
 * GET /api/tenants
 * Lister tous les tenants (super_admin uniquement)
 */
router.get('/', 
  authenticate, 
  authorize(['super_admin']), 
  async (req, res) => {
    try {
      const result = await db.query(
        `SELECT t.id, t.name, t.slug, t.industry, t.status, t.created_at,
                p.name as plan_name, p.price_monthly,
                COUNT(DISTINCT u.id) as users_count,
                COUNT(DISTINCT b.id) as briefs_count
         FROM tenants t
         LEFT JOIN plans p ON p.id = t.plan_id
         LEFT JOIN users u ON u.tenant_id = t.id
         LEFT JOIN briefs b ON b.tenant_id = t.id
         GROUP BY t.id, p.name, p.price_monthly
         ORDER BY t.created_at DESC`
      );

      res.json({
        success: true,
        data: result.rows,
      });
    } catch (error) {
      console.error('List tenants error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Erreur serveur' 
      });
    }
  }
);

/**
 * GET /api/tenants/:id
 * Récupérer un tenant spécifique
 */
router.get('/:id', 
  authenticate, 
  extractTenant, 
  checkTenantStatus, 
  async (req, res) => {
    try {
      const { id } = req.params;

      // Vérifier les permissions
      if (req.user.role !== 'super_admin' && req.user.tenantId !== id) {
        return res.status(403).json({ 
          success: false, 
          message: 'Accès refusé' 
        });
      }

      const result = await db.query(
        `SELECT t.id, t.name, t.slug, t.industry, t.status, t.email, t.phone,
                t.logo_url, t.brand_colors, t.brand_voice, t.website,
                p.name as plan_name, p.price_monthly, p.briefs_per_month
         FROM tenants t
         LEFT JOIN plans p ON p.id = t.plan_id
         WHERE t.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: 'Tenant non trouvé' 
        });
      }

      res.json({
        success: true,
        data: result.rows[0],
      });
    } catch (error) {
      console.error('Get tenant error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Erreur serveur' 
      });
    }
  }
);

/**
 * PUT /api/tenants/:id
 * Mettre à jour un tenant
 */
router.put('/:id', 
  authenticate, 
  extractTenant, 
  checkTenantStatus, 
  async (req, res) => {
    try {
      const { id } = req.params;

      // Vérifier les permissions
      if (req.user.role !== 'super_admin' && req.user.tenantId !== id) {
        return res.status(403).json({ 
          success: false, 
          message: 'Accès refusé' 
        });
      }

      const { name, email, phone, logo_url, brand_colors, brand_voice, website } = req.body;

      const result = await db.query(
        `UPDATE tenants 
         SET name = COALESCE($1, name),
             email = COALESCE($2, email),
             phone = COALESCE($3, phone),
             logo_url = COALESCE($4, logo_url),
             brand_colors = COALESCE($5, brand_colors),
             brand_voice = COALESCE($6, brand_voice),
             website = COALESCE($7, website)
         WHERE id = $8
         RETURNING id, name, slug, email, phone, logo_url, brand_colors, brand_voice, website`,
        [name, email, phone, logo_url, brand_colors, brand_voice, website, id]
      );

      res.json({
        success: true,
        message: 'Tenant mis à jour',
        data: result.rows[0],
      });
    } catch (error) {
      console.error('Update tenant error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Erreur serveur' 
      });
    }
  }
);

module.exports = router;
