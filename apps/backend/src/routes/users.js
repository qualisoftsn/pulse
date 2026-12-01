const express = require('express');
const router = express.Router();
const Joi = require('joi');
const db = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { extractTenant, checkTenantStatus } = require('../middleware/tenant');
const { hashPassword } = require('../utils/bcrypt');

/**
 * GET /api/users
 * Lister les utilisateurs du tenant
 */
router.get('/', 
  authenticate, 
  extractTenant, 
  checkTenantStatus, 
  async (req, res) => {
    try {
      const result = await db.query(
        `SELECT id, email, first_name, last_name, role, is_active, last_login_at, created_at
         FROM users
         WHERE tenant_id = $1
         ORDER BY created_at DESC`,
        [req.tenantId]
      );

      res.json({
        success: true,
        data: result.rows,
      });
    } catch (error) {
      console.error('List users error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Erreur serveur' 
      });
    }
  }
);

/**
 * POST /api/users
 * Créer un nouvel utilisateur dans le tenant
 */
router.post('/', 
  authenticate, 
  authorize(['tenant_admin', 'super_admin']), 
  extractTenant, 
  checkTenantStatus, 
  async (req, res) => {
    try {
      const schema = Joi.object({
        email: Joi.string().email().required(),
        password: Joi.string().min(8).required(),
        firstName: Joi.string().required(),
        lastName: Joi.string().required(),
        role: Joi.string().valid('tenant_admin', 'editor', 'viewer').required(),
      });

      const { error, value } = schema.validate(req.body);
      if (error) {
        return res.status(400).json({ 
          success: false, 
          message: error.details[0].message 
        });
      }

      const { email, password, firstName, lastName, role } = value;

      // Vérifier si l'email existe déjà dans le tenant
      const existingUser = await db.query(
        'SELECT id FROM users WHERE tenant_id = $1 AND email = $2',
        [req.tenantId, email]
      );

      if (existingUser.rows.length > 0) {
        return res.status(409).json({ 
          success: false, 
          message: 'Email déjà utilisé dans ce tenant' 
        });
      }

      const passwordHash = await hashPassword(password);

      const result = await db.query(
        `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role, email_verified) 
         VALUES ($1, $2, $3, $4, $5, $6, true) 
         RETURNING id, email, first_name, last_name, role, created_at`,
        [req.tenantId, email, passwordHash, firstName, lastName, role]
      );

      res.status(201).json({
        success: true,
        message: 'Utilisateur créé',
        data: result.rows[0],
      });
    } catch (error) {
      console.error('Create user error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Erreur serveur' 
      });
    }
  }
);

/**
 * DELETE /api/users/:id
 * Désactiver un utilisateur
 */
router.delete('/:id', 
  authenticate, 
  authorize(['tenant_admin', 'super_admin']), 
  extractTenant, 
  checkTenantStatus, 
  async (req, res) => {
    try {
      const { id } = req.params;

      // Empêcher la suppression de soi-même
      if (id === req.user.userId) {
        return res.status(400).json({ 
          success: false, 
          message: 'Impossible de désactiver votre propre compte' 
        });
      }

      const result = await db.query(
        `UPDATE users 
         SET is_active = false 
         WHERE id = $1 AND tenant_id = $2 
         RETURNING id, email`,
        [id, req.tenantId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: 'Utilisateur non trouvé' 
        });
      }

      res.json({
        success: true,
        message: 'Utilisateur désactivé',
        data: result.rows[0],
      });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Erreur serveur' 
      });
    }
  }
);

module.exports = router;
