const express = require('express');
const router = express.Router();
const Joi = require('joi');
const db = require('../config/database');
const { hashPassword, comparePassword } = require('../utils/bcrypt');
const { generateToken } = require('../utils/jwt');

/**
 * POST /api/auth/register
 * Inscription d'un nouvel utilisateur (et création d'un tenant)
 */
router.post('/register', async (req, res) => {
  try {
    // Validation des entrées
    const schema = Joi.object({
      email: Joi.string().email().required(),
      password: Joi.string().min(8).required(),
      firstName: Joi.string().required(),
      lastName: Joi.string().required(),
      tenantName: Joi.string().required(),
      industry: Joi.string().valid('ecole', 'restaurant', 'agence', 'pme', 'tech', 'autre').required(),
    });

    const { error, value } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        success: false, 
        message: error.details[0].message 
      });
    }

    const { email, password, firstName, lastName, tenantName, industry } = value;

    // Vérifier si l'email existe déjà
    const existingUser = await db.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({ 
        success: false, 
        message: 'Email déjà utilisé' 
      });
    }

    // Hash du mot de passe
    const passwordHash = await hashPassword(password);

    // Créer le tenant
    const slug = tenantName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    
    const tenantResult = await db.query(
      `INSERT INTO tenants (name, slug, industry, status, trial_ends_at) 
       VALUES ($1, $2, $3, 'trial', NOW() + INTERVAL '14 days') 
       RETURNING id, name, slug`,
      [tenantName, slug, industry]
    );

    const tenant = tenantResult.rows[0];

    // Créer l'utilisateur
    const userResult = await db.query(
      `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role, email_verified) 
       VALUES ($1, $2, $3, $4, $5, 'tenant_admin', true) 
       RETURNING id, email, first_name, last_name, role`,
      [tenant.id, email, passwordHash, firstName, lastName]
    );

    const user = userResult.rows[0];

    // Générer le token JWT
    const token = generateToken({
      userId: user.id,
      tenantId: tenant.id,
      role: user.role,
    });

    res.status(201).json({
      success: true,
      message: 'Inscription réussie',
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
        },
        tenant: {
          id: tenant.id,
          name: tenant.name,
          slug: tenant.slug,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erreur serveur' 
    });
  }
});

/**
 * POST /api/auth/login
 * Connexion d'un utilisateur
 */
router.post('/login', async (req, res) => {
  try {
    const schema = Joi.object({
      email: Joi.string().email().required(),
      password: Joi.string().required(),
    });

    const { error, value } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        success: false, 
        message: error.details[0].message 
      });
    }

    const { email, password } = value;

    // Trouver l'utilisateur
    const result = await db.query(
      `SELECT u.id, u.email, u.password_hash, u.first_name, u.last_name, u.role, u.tenant_id, t.status as tenant_status
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       WHERE u.email = $1 AND u.is_active = true`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Email ou mot de passe incorrect' 
      });
    }

    const user = result.rows[0];

    // Vérifier le mot de passe
    const isValid = await comparePassword(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ 
        success: false, 
        message: 'Email ou mot de passe incorrect' 
      });
    }

    // Vérifier le statut du tenant
    if (user.tenant_status !== 'active' && user.tenant_status !== 'trial') {
      return res.status(403).json({ 
        success: false, 
        message: `Compte ${user.tenant_status}` 
      });
    }

    // Mettre à jour last_login_at
    await db.query(
      'UPDATE users SET last_login_at = NOW() WHERE id = $1',
      [user.id]
    );

    // Générer le token JWT
    const token = generateToken({
      userId: user.id,
      tenantId: user.tenant_id,
      role: user.role,
    });

    res.json({
      success: true,
      message: 'Connexion réussie',
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erreur serveur' 
    });
  }
});

/**
 * GET /api/auth/me
 * Récupérer les informations de l'utilisateur connecté
 */
router.get('/me', require('../middleware/auth').authenticate, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.tenant_id,
              t.name as tenant_name, t.slug as tenant_slug, t.industry
       FROM users u
       JOIN tenants t ON t.id = u.tenant_id
       WHERE u.id = $1`,
      [req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Utilisateur non trouvé' 
      });
    }

    const user = result.rows[0];

    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        tenant: {
          id: user.tenant_id,
          name: user.tenant_name,
          slug: user.tenant_slug,
          industry: user.industry,
        },
      },
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erreur serveur' 
    });
  }
});

module.exports = router;
