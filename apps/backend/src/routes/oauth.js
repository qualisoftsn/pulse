const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { extractTenant } = require('../middleware/tenant');

const LINKEDIN_CLIENT_ID = process.env.LINKEDIN_CLIENT_ID;
const LINKEDIN_CLIENT_SECRET = process.env.LINKEDIN_CLIENT_SECRET;
const LINKEDIN_REDIRECT_URI = process.env.LINKEDIN_REDIRECT_URI || 'https://pulse.qualisoft.sn/api/oauth/linkedin/callback';
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://pulse.qualisoft.sn';
const SECRET = process.env.JWT_SECRET || 'qualisoft-pulse-secret';

// Scopes REDUITS (OpenID Connect seul = auto-approuve, fonctionne sans validation LinkedIn)
const SCOPES = 'openid profile email w_member_social';

function getToken(req) {
  const h = req.headers.authorization || '';
  if (h.startsWith('Bearer ')) return h.slice(7);
  return req.query.token || null;
}

// GET /api/oauth/linkedin - Initier OAuth
router.get('/linkedin', (req, res) => {
  console.log('[OAUTH] Init LinkedIn demande recue');
  if (!LINKEDIN_CLIENT_ID || LINKEDIN_CLIENT_ID.includes('VOTRE') || LINKEDIN_CLIENT_ID === 'your_linkedin_client_id') {
    return res.status(500).json({ success: false, message: 'LinkedIn OAuth non configure (credentials manquants)' });
  }
  const token = getToken(req);
  if (!token) return res.status(401).json({ success: false, message: 'Authentification requise' });

  let payload;
  try { payload = jwt.verify(token, SECRET); }
  catch (e) { return res.status(401).json({ success: false, message: 'Token invalide ou expire' }); }

  const state = jwt.sign({ tenantId: payload.tenantId, purpose: 'linkedin_oauth' }, SECRET, { expiresIn: '10m' });

  const authUrl = 'https://www.linkedin.com/oauth/v2/authorization'
    + `?response_type=code&client_id=${LINKEDIN_CLIENT_ID}`
    + `&redirect_uri=${encodeURIComponent(LINKEDIN_REDIRECT_URI)}`
    + `&scope=${encodeURIComponent(SCOPES)}&state=${state}`;

  console.log('[OAUTH] Redirection vers LinkedIn, tenant=', payload.tenantId);
  return res.redirect(authUrl);
});

// GET /api/oauth/linkedin/callback - Callback LinkedIn
router.get('/linkedin/callback', async (req, res) => {
  const { code, state, error, error_description } = req.query;
  console.log('[OAUTH] Callback recu. error=', error || 'none', '| code present=', !!code, '| state present=', !!state);

  if (error) {
    console.error('[OAUTH] LinkedIn a renvoye une erreur:', error, '-', error_description);
    return res.redirect(`${FRONTEND_URL}/profil?linkedin=error&msg=${encodeURIComponent(error + ': ' + (error_description || ''))}`);
  }
  if (!code || !state) {
    return res.redirect(`${FRONTEND_URL}/profil?linkedin=error&msg=code_ou_state_manquant`);
  }

  let tenantId;
  try { tenantId = jwt.verify(state, SECRET).tenantId; }
  catch (e) { return res.redirect(`${FRONTEND_URL}/profil?linkedin=error&msg=state_invalide`); }

  try {
    // 1. Echange code -> access_token
    const tokRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: LINKEDIN_REDIRECT_URI,
        client_id: LINKEDIN_CLIENT_ID,
        client_secret: LINKEDIN_CLIENT_SECRET,
      }),
    });
    const tok = await tokRes.json();
    console.log('[OAUTH] Echange token. status=', tokRes.status, '| access_token present=', !!tok.access_token);
    if (!tok.access_token) throw new Error('Echange token echoue: ' + (tok.error_description || JSON.stringify(tok)));

    // 2. Member ID via OpenID Connect (sub)
    const meRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { 'Authorization': `Bearer ${tok.access_token}` },
    });
    const me = await meRes.json();
    const memberId = me.sub || null;
    console.log('[OAUTH] userinfo. status=', meRes.status, '| sub=', memberId);
    if (!memberId) throw new Error('Member ID introuvable. Produit OpenID Connect non active dans LinkedIn ?');

    // 3. Stocker le token
    const expiresAt = new Date(Date.now() + (tok.expires_in || 5184000) * 1000);
    await db.query(
      `INSERT INTO oauth_tokens (tenant_id, platform, access_token, refresh_token, token_type, expires_at, linkedin_member_id)
       VALUES ($1, 'linkedin', $2, $3, 'Bearer', $4, $5)
       ON CONFLICT (tenant_id, platform)
       DO UPDATE SET access_token=$2, refresh_token=$3, expires_at=$4, linkedin_member_id=$5, updated_at=NOW()`,
      [tenantId, tok.access_token, tok.refresh_token || null, expiresAt, memberId]
    );

    // 4. Marquer la connexion sociale
    await db.query(
      `INSERT INTO social_connections (tenant_id, platform, account_name, account_handle, connected)
       VALUES ($1, 'linkedin', 'LinkedIn', $2, true)
       ON CONFLICT (tenant_id, platform) DO UPDATE SET connected=true, account_handle=$2, updated_at=NOW()`,
      [tenantId, memberId]
    );

    console.log('[OAUTH] SUCCES. LinkedIn connecte pour tenant', tenantId);
    return res.redirect(`${FRONTEND_URL}/profil?linkedin=connected`);
  } catch (e) {
    console.error('[OAUTH] Erreur callback:', e.message);
    return res.redirect(`${FRONTEND_URL}/profil?linkedin=error&msg=${encodeURIComponent(e.message)}`);
  }
});

// GET /api/oauth/status
router.get('/status', authenticate, extractTenant, async (req, res) => {
  try {
    const r = await db.query(
      "SELECT platform, linkedin_member_id, expires_at FROM oauth_tokens WHERE tenant_id = $1",
      [req.tenantId]
    );
    const status = {};
    r.rows.forEach(row => {
      status[row.platform] = { connected: true, memberId: row.linkedin_member_id, expiresAt: row.expires_at };
    });
    res.json({ success: true, data: status });
  } catch (e) {
    console.error('OAuth status error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// DELETE /api/oauth/:platform
router.delete('/:platform', authenticate, extractTenant, async (req, res) => {
  try {
    await db.query("DELETE FROM oauth_tokens WHERE tenant_id = $1 AND platform = $2", [req.tenantId, req.params.platform]);
    await db.query("UPDATE social_connections SET connected=false, updated_at=NOW() WHERE tenant_id=$1 AND platform=$2", [req.tenantId, req.params.platform]);
    res.json({ success: true, message: 'Deconnecte' });
  } catch (e) {
    console.error('OAuth disconnect error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

module.exports = router;
