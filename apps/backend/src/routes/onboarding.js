const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');

const PMES_FILE = path.join(__dirname, '../../onboarding/pmes.json');
const SECRET = process.env.JWT_SECRET || 'qualisoft-pulse-secret';
const MASTER_EMAIL = 'admin@qualisoft.sn';

const readPmes = () => {
  try { return JSON.parse(fs.readFileSync(PMES_FILE, 'utf8')); }
  catch (e) { return { pme: [] }; }
};
const writePmes = (data) => {
  fs.writeFileSync(PMES_FILE, JSON.stringify(data, null, 2));
};

// POST /api/onboarding/login - Connexion MASTER (super_admin uniquement)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email et mot de passe requis' });

    const r = await db.query(
      `SELECT u.id, u.email, u.password_hash, u.first_name, u.last_name, u.role, u.tenant_id, t.name AS tenant_name
       FROM users u LEFT JOIN tenants t ON t.id = u.tenant_id
       WHERE LOWER(u.email) = LOWER($1) AND u.is_active = TRUE`,
      [email]
    );
    if (!r.rows.length) return res.status(401).json({ success: false, message: 'Identifiants invalides' });

    const user = r.rows[0];
    if (!bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ success: false, message: 'Identifiants invalides' });
    }
    if (user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Accès réservé à l\'administrateur Qualisoft' });
    }

    const token = jwt.sign(
      { userId: user.id, tenantId: user.tenant_id, role: user.role },
      SECRET, { expiresIn: '12h' }
    );
    res.json({
      success: true,
      data: {
        token,
        user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, role: user.role, tenantName: user.tenant_name },
      },
    });
  } catch (e) {
    console.error('Onboarding login error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// Middleware super_admin
const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'super_admin') {
    return res.status(403).json({ success: false, message: 'Accès réservé' });
  }
  next();
};

// GET /api/onboarding/pme - Liste des PMEs en préparation
router.get('/pme', authenticate, requireSuperAdmin, async (req, res) => {
  res.json({ success: true, data: readPmes().pme || [] });
});

// POST /api/onboarding/pme - Ajouter une PME au fichier
router.post('/pme', authenticate, requireSuperAdmin, async (req, res) => {
  try {
    const pme = req.body;
    const required = ['nom', 'slug', 'email_admin', 'plan'];
    for (const f of required) if (!pme[f]) return res.status(400).json({ success: false, message: `Champ manquant: ${f}` });

    const data = readPmes();
    data.pme = data.pme || [];
    if (data.pme.some(p => p.slug === pme.slug)) {
      return res.status(409).json({ success: false, message: 'Ce slug existe déjà' });
    }
    data.pme.push(pme);
    writePmes(data);
    res.json({ success: true, count: data.pme.length });
  } catch (e) {
    console.error('Add pme error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// PUT /api/onboarding/pme/:index - Modifier une PME
router.put('/pme/:index', authenticate, requireSuperAdmin, async (req, res) => {
  try {
    const idx = parseInt(req.params.index, 10);
    const data = readPmes();
    if (!data.pme || idx < 0 || idx >= data.pme.length) {
      return res.status(404).json({ success: false, message: 'PME introuvable' });
    }
    data.pme[idx] = { ...data.pme[idx], ...req.body };
    writePmes(data);
    res.json({ success: true });
  } catch (e) {
    console.error('Update pme error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// DELETE /api/onboarding/pme/:index - Supprimer une PME
router.delete('/pme/:index', authenticate, requireSuperAdmin, async (req, res) => {
  try {
    const idx = parseInt(req.params.index, 10);
    const data = readPmes();
    if (!data.pme || idx < 0 || idx >= data.pme.length) {
      return res.status(404).json({ success: false, message: 'PME introuvable' });
    }
    data.pme.splice(idx, 1);
    writePmes(data);
    res.json({ success: true, count: data.pme.length });
  } catch (e) {
    console.error('Delete pme error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// POST /api/onboarding/generate - Onboarder toutes les PMEs du fichier en base
router.post('/generate', authenticate, requireSuperAdmin, async (req, res) => {
  const data = readPmes();
  const created = [], skipped = [], errors = [];

  for (const pme of (data.pme || [])) {
    try {
      const exists = await db.query('SELECT id FROM tenants WHERE slug = $1', [pme.slug]);
      if (exists.rows.length) { skipped.push(pme.slug); continue; }

      const plan = await db.query('SELECT id, briefs_per_month FROM plans WHERE name ILIKE $1', [pme.plan]);
      if (!plan.rows.length) { errors.push(`${pme.slug}: plan '${pme.plan}' inconnu`); continue; }

      const password = pme.password_temp || 'Pulse@2026!';
      const hash = bcrypt.hashSync(password, bcrypt.genSaltSync(10));

      const t = await db.query(
        `INSERT INTO tenants (name, slug, industry, email, phone, plan_id, status)
         VALUES ($1,$2,$3,$4,$5,$6,'active') RETURNING id`,
        [pme.nom, pme.slug, pme.industry || 'autre', pme.email_admin, pme.phone || null, plan.rows[0].id]
      );
      const tenantId = t.rows[0].id;

      await db.query(
        `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role)
         VALUES ($1,$2,$3,$4,$5,'tenant_admin')`,
        [tenantId, pme.email_admin, hash, pme.first_name || 'Admin', pme.last_name || 'PME']
      );

      await db.query(
        `INSERT INTO quotas (tenant_id, month, briefs_generated, briefs_limit, users_count, users_limit)
         VALUES ($1, TO_CHAR(NOW(),'YYYY-MM'), 0, $2, 1, 100)`,
        [tenantId, plan.rows[0].briefs_per_month]
      );

      const socials = [
        ['linkedin', pme.nom, 'linkedin.com'],
        ['facebook', pme.nom, 'facebook.com'],
        ['instagram', pme.nom, '@qualisoft'],
        ['tiktok', pme.nom, '@qualisoft'],
        ['youtube', pme.nom, 'youtube.com'],
        ['whatsapp', pme.nom, pme.phone || '+221770000000'],
      ];
      for (const [platform, name, handle] of socials) {
        await db.query(
          `INSERT INTO social_connections (tenant_id, platform, account_name, account_handle, connected, followers_count)
           VALUES ($1,$2,$3,$4,$5,0)
           ON CONFLICT (tenant_id, platform) DO NOTHING`,
          [tenantId, platform, name, handle, platform === 'whatsapp']
        );
      }

      const suggestions = [
        ['Expertise', 'ISO 9001 : structurer votre etablissement', '3 etapes pour certifier une ecole senegalaise'],
        ['Conformite', 'RGPD scolaire : proteger les donnees des eleves', 'Eviter une amende ANSD liee aux dossiers eleves'],
        ['Leadership', 'Piloter la croissance de votre ecole', 'KPIs financiers pour directeurs et fondateurs'],
      ];
      for (const [cat, title, desc] of suggestions) {
        await db.query(
          `INSERT INTO content_suggestions (tenant_id, category, title, description, generated)
           VALUES ($1,$2,$3,$4,false)`,
          [tenantId, cat, title, desc]
        );
      }

      created.push(pme.slug);
    } catch (e) {
      console.error('Onboard pme error:', pme.slug, e.message);
      errors.push(`${pme.slug}: ${e.message}`);
    }
  }

  res.json({ success: true, data: { created, skipped, errors } });
});

// POST /api/onboarding/change-password - Changer le mot de passe master
router.post('/change-password', authenticate, requireSuperAdmin, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Mot de passe actuel et nouveau requis' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'Le nouveau mot de passe doit faire au moins 8 caracteres' });
    }

    const r = await db.query('SELECT password_hash FROM users WHERE LOWER(email) = LOWER($1)', [MASTER_EMAIL]);
    if (!r.rows.length || !bcrypt.compareSync(currentPassword, r.rows[0].password_hash)) {
      return res.status(401).json({ success: false, message: 'Mot de passe actuel incorrect' });
    }

    await db.query('UPDATE users SET password_hash = $1 WHERE LOWER(email) = LOWER($2)',
      [bcrypt.hashSync(newPassword, 10), MASTER_EMAIL]);
    res.json({ success: true, message: 'Mot de passe master change' });
  } catch (e) {
    console.error('Change master password error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

module.exports = router;
