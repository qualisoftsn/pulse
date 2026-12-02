const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const axios = require('axios');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { extractTenant } = require('../middleware/tenant');

const META_APP_ID = process.env.META_APP_ID;
const META_APP_SECRET = process.env.META_APP_SECRET;
const META_REDIRECT_URI = process.env.META_REDIRECT_URI || 'https://pulse.qualisoft.sn/api/oauth/meta/callback';
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://pulse.qualisoft.sn';
const SECRET = process.env.JWT_SECRET || 'qualisoft-pulse-secret';

// Scopes Meta unifiés (FB Pages + Instagram Business)
// Scopes MINIMAUX pour test Sandbox (sans IG, sans business_management)
// Les scopes IG seront ajoutés après App Review
const META_SCOPES = [
  'pages_show_list',
  'pages_read_engagement',
  'pages_manage_posts',
].join(',');

function getToken(req) {
  const h = req.headers.authorization || '';
  if (h.startsWith('Bearer ')) return h.slice(7);
  return req.query.token || null;
}

// GET /api/oauth/meta - Initier OAuth Meta
router.get('/', (req, res) => {
  if (!META_APP_ID || META_APP_ID.includes('VOTRE')) {
    return res.status(500).json({ success: false, message: 'Meta OAuth non configure' });
  }
  const token = getToken(req);
  if (!token) return res.status(401).json({ success: false, message: 'Authentification requise' });

  let payload;
  try { payload = jwt.verify(token, SECRET); }
  catch (e) { return res.status(401).json({ success: false, message: 'Token invalide' }); }

  const state = jwt.sign({ tenantId: payload.tenantId, purpose: 'meta_oauth' }, SECRET, { expiresIn: '10m' });

  const authUrl = 'https://www.facebook.com/v19.0/dialog/oauth'
    + `?client_id=${META_APP_ID}`
    + `&redirect_uri=${encodeURIComponent(META_REDIRECT_URI)}`
    + `&scope=${META_SCOPES}`
    + `&state=${state}`
    + `&response_type=code`;

  console.log('[Meta OAuth] Redirection, tenant=', payload.tenantId);
  return res.redirect(authUrl);
});

// GET /api/oauth/meta/callback
router.get('/callback', async (req, res) => {
  const { code, state, error, error_description } = req.query;
  console.log('[Meta OAuth] Callback. error=', error || 'none');

  if (error) return res.redirect(`${FRONTEND_URL}/profil?meta=error&msg=${encodeURIComponent(error + ': ' + (error_description || ''))}`);
  if (!code || !state) return res.redirect(`${FRONTEND_URL}/profil?meta=error&msg=code_manquant`);

  let tenantId;
  try { tenantId = jwt.verify(state, SECRET).tenantId; }
  catch (e) { return res.redirect(`${FRONTEND_URL}/profil?meta=error&msg=state_invalide`); }

  try {
    // 1. Échanger code contre short-lived token
    const tokRes = await axios.get('https://graph.facebook.com/v19.0/oauth/access_token', {
      params: {
        client_id: META_APP_ID,
        redirect_uri: META_REDIRECT_URI,
        client_secret: META_APP_SECRET,
        code,
      },
    });
    const shortToken = tokRes.data.access_token;

    // 2. Échanger contre long-lived token (60 jours)
    const longRes = await axios.get('https://graph.facebook.com/v19.0/oauth/access_token', {
      params: {
        grant_type: 'fb_exchange_token',
        client_id: META_APP_ID,
        client_secret: META_APP_SECRET,
        fb_exchange_token: shortToken,
      },
    });
    const longToken = longRes.data.access_token;
    const expiresIn = longRes.data.expires_in || 5184000;

    // 3. Récupérer les Pages Facebook de l'utilisateur
    const pagesRes = await axios.get('https://graph.facebook.com/v19.0/me/accounts', {
      params: { access_token: longToken },
    });
    const pages = pagesRes.data.data || [];
    if (pages.length === 0) throw new Error('Aucune Page Facebook trouvee');

    // Utiliser la première page (ou celle par défaut)
    const page = pages[0];
    const pageId = page.id;
    const pageToken = page.access_token; // Token spécifique à la page (long-lived aussi)

    // 4. Récupérer le compte Instagram Business lié (si existant)
    let igUserId = null;
    try {
      const igRes = await axios.get(`https://graph.facebook.com/v19.0/${pageId}`, {
        params: { fields: 'instagram_business_account', access_token: pageToken },
      });
      igUserId = igRes.data.instagram_business_account?.id || null;
      console.log('[Meta OAuth] IG Business Account:', igUserId || 'non lie');
    } catch (e) {
      console.warn('[Meta OAuth] IG non disponible:', e.message);
    }

    // 5. Stocker le token (unifié pour FB + IG)
    const expiresAt = new Date(Date.now() + expiresIn * 1000);
    await db.query(
      `INSERT INTO oauth_tokens (tenant_id, platform, access_token, token_type, expires_at, page_id, ig_user_id)
       VALUES ($1, 'facebook', $2, 'Bearer', $3, $4, $5)
       ON CONFLICT (tenant_id, platform)
       DO UPDATE SET access_token=$2, expires_at=$3, page_id=$4, ig_user_id=$5, updated_at=NOW()`,
      [tenantId, pageToken, expiresAt, pageId, igUserId]
    );

    // Si IG lié, stocker aussi une entrée IG
    if (igUserId) {
      await db.query(
        `INSERT INTO oauth_tokens (tenant_id, platform, access_token, token_type, expires_at, ig_user_id, page_id)
         VALUES ($1, 'instagram', $2, 'Bearer', $3, $4, $5)
         ON CONFLICT (tenant_id, platform)
         DO UPDATE SET access_token=$2, expires_at=$3, ig_user_id=$4, page_id=$5, updated_at=NOW()`,
        [tenantId, pageToken, expiresAt, igUserId, pageId]
      );
    }

    // 6. Mettre à jour social_connections
    await db.query(
      `INSERT INTO social_connections (tenant_id, platform, account_name, account_handle, connected)
       VALUES ($1, 'facebook', $2, $3, true)
       ON CONFLICT (tenant_id, platform) DO UPDATE SET connected=true, account_name=$2, account_handle=$3, updated_at=NOW()`,
      [tenantId, page.name, pageId]
    );
    if (igUserId) {
      await db.query(
        `INSERT INTO social_connections (tenant_id, platform, account_name, account_handle, connected)
         VALUES ($1, 'instagram', 'Instagram Business', $2, true)
         ON CONFLICT (tenant_id, platform) DO UPDATE SET connected=true, account_handle=$2, updated_at=NOW()`,
        [tenantId, igUserId]
      );
    }

    console.log('[Meta OAuth] SUCCES. tenant=', tenantId, 'page=', page.name, 'ig=', igUserId);
    return res.redirect(`${FRONTEND_URL}/profil?meta=connected`);
  } catch (e) {
    console.error('[Meta OAuth] Erreur:', e.response?.data || e.message);
    return res.redirect(`${FRONTEND_URL}/profil?meta=error&msg=${encodeURIComponent(e.message)}`);
  }
});

module.exports = router;
