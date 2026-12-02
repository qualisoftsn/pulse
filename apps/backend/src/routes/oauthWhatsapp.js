const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const axios = require('axios');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { extractTenant } = require('../middleware/tenant');

const META_APP_ID = process.env.META_APP_ID;
const META_APP_SECRET = process.env.META_APP_SECRET;
const WA_REDIRECT_URI = process.env.WA_REDIRECT_URI || 'https://pulse.qualisoft.sn/api/oauth/whatsapp/callback';
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://pulse.qualisoft.sn';
const SECRET = process.env.JWT_SECRET || 'qualisoft-pulse-secret';

const WA_SCOPES = 'whatsapp_business_messaging,whatsapp_business_management';

function getToken(req) {
  const h = req.headers.authorization || '';
  if (h.startsWith('Bearer ')) return h.slice(7);
  return req.query.token || null;
}

router.get('/', (req, res) => {
  if (!META_APP_ID || META_APP_ID.includes('VOTRE')) {
    return res.status(500).json({ success: false, message: 'WhatsApp OAuth non configure' });
  }
  const token = getToken(req);
  if (!token) return res.status(401).json({ success: false, message: 'Authentification requise' });

  let payload;
  try { payload = jwt.verify(token, SECRET); }
  catch (e) { return res.status(401).json({ success: false, message: 'Token invalide' }); }

  const state = jwt.sign({ tenantId: payload.tenantId, purpose: 'whatsapp_oauth' }, SECRET, { expiresIn: '10m' });

  const authUrl = 'https://www.facebook.com/v19.0/dialog/oauth'
    + `?client_id=${META_APP_ID}`
    + `&redirect_uri=${encodeURIComponent(WA_REDIRECT_URI)}`
    + `&scope=${WA_SCOPES}`
    + `&state=${state}`
    + `&response_type=code`;

  console.log('[WhatsApp OAuth] Redirection, tenant=', payload.tenantId);
  return res.redirect(authUrl);
});

router.get('/callback', async (req, res) => {
  const { code, state, error, error_description } = req.query;
  console.log('[WhatsApp OAuth] Callback. error=', error || 'none');

  if (error) return res.redirect(`${FRONTEND_URL}/profil?whatsapp=error&msg=${encodeURIComponent(error)}`);
  if (!code || !state) return res.redirect(`${FRONTEND_URL}/profil?whatsapp=error&msg=code_manquant`);

  let tenantId;
  try { tenantId = jwt.verify(state, SECRET).tenantId; }
  catch (e) { return res.redirect(`${FRONTEND_URL}/profil?whatsapp=error&msg=state_invalide`); }

  try {
    // 1. Échanger code contre token
    const tokRes = await axios.get('https://graph.facebook.com/v19.0/oauth/access_token', {
      params: { client_id: META_APP_ID, redirect_uri: WA_REDIRECT_URI, client_secret: META_APP_SECRET, code },
    });
    const shortToken = tokRes.data.access_token;

    // 2. Long-lived token
    const longRes = await axios.get('https://graph.facebook.com/v19.0/oauth/access_token', {
      params: { grant_type: 'fb_exchange_token', client_id: META_APP_ID, client_secret: META_APP_SECRET, fb_exchange_token: shortToken },
    });
    const longToken = longRes.data.access_token;
    const expiresIn = longRes.data.expires_in || 5184000;

    // 3. Récupérer l'ID utilisateur
    const meRes = await axios.get('https://graph.facebook.com/v19.0/me', {
      params: { fields: 'id,name', access_token: longToken },
    });
    const userId = meRes.data.id;
    console.log('[WhatsApp OAuth] User ID:', userId);

    // 4. Récupérer les Business Managers de l'utilisateur
    const bmsRes = await axios.get(`https://graph.facebook.com/v19.0/${userId}/businesses`, {
      params: { access_token: longToken },
    });
    const bms = bmsRes.data.data || [];
    if (bms.length === 0) throw new Error('Aucun Business Manager trouve. Creez-en un sur business.facebook.com');

    const bmId = bms[0].id;
    console.log('[WhatsApp OAuth] Business Manager ID:', bmId);

    // 5. Récupérer les WABA du Business Manager
    const wabaRes = await axios.get(`https://graph.facebook.com/v19.0/${bmId}/owned_whatsapp_business_accounts`, {
      params: { access_token: longToken },
    });
    const wabas = wabaRes.data.data || [];
    if (wabas.length === 0) throw new Error('Aucun WhatsApp Business Account dans ce Business Manager');

    const waba = wabas[0];
    const wabaId = waba.id;
    console.log('[WhatsApp OAuth] WABA ID:', wabaId);

    // 6. Récupérer les numéros de téléphone du WABA
    const phonesRes = await axios.get(`https://graph.facebook.com/v19.0/${wabaId}/phone_numbers`, {
      params: { access_token: longToken },
    });
    const phones = phonesRes.data.data || [];
    if (phones.length === 0) throw new Error('Aucun numero de telephone dans ce WABA');

    const phoneNumber = phones[0];
    const phoneNumberId = phoneNumber.id;
    const displayName = phoneNumber.verified_name || phoneNumber.display_phone_number || 'WhatsApp Business';

    // 7. Stocker
    const expiresAt = new Date(Date.now() + expiresIn * 1000);
    await db.query(
      `INSERT INTO oauth_tokens (tenant_id, platform, access_token, token_type, expires_at, phone_number_id, business_account_id)
       VALUES ($1, 'whatsapp', $2, 'Bearer', $3, $4, $5)
       ON CONFLICT (tenant_id, platform)
       DO UPDATE SET access_token=$2, expires_at=$3, phone_number_id=$4, business_account_id=$5, updated_at=NOW()`,
      [tenantId, longToken, expiresAt, phoneNumberId, wabaId]
    );

    // 8. social_connections
    await db.query(
      `INSERT INTO social_connections (tenant_id, platform, account_name, account_handle, connected)
       VALUES ($1, 'whatsapp', $2, $3, true)
       ON CONFLICT (tenant_id, platform) DO UPDATE SET connected=true, account_name=$2, account_handle=$3, updated_at=NOW()`,
      [tenantId, displayName, phoneNumber.display_phone_number]
    );

    console.log('[WhatsApp OAuth] SUCCES. tenant=', tenantId, 'phone=', phoneNumber.display_phone_number);
    return res.redirect(`${FRONTEND_URL}/profil?whatsapp=connected`);
  } catch (e) {
    console.error('[WhatsApp OAuth] Erreur:', e.response?.data || e.message);
    return res.redirect(`${FRONTEND_URL}/profil?whatsapp=error&msg=${encodeURIComponent(e.message)}`);
  }
});

module.exports = router;
