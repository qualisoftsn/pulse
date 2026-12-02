const express = require('express');
const router = express.Router();
const axios = require('axios');
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { extractTenant } = require('../middleware/tenant');

const CHARIOW_API = 'https://api.chariow.com/v1';

router.post('/checkout', authenticate, extractTenant, async (req, res) => {
  try {
    const { plan } = req.body;
    const products = JSON.parse(process.env.CHARIOW_PRODUCTS || '{}');
    const productId = products[plan];
    if (!productId) return res.status(400).json({ success: false, message: 'Plan invalide' });

    const u = (await db.query('SELECT email, first_name, last_name, phone FROM users WHERE id=$1', [req.user.userId])).rows[0];
    const phone = (u.phone || '+221770000000').replace(/\D/g, '');

    // Récupérer le prix du plan AVANT l'appel Chariow
    const planRow = await db.query(
      'SELECT id, name, price_monthly FROM plans WHERE name ILIKE $1 LIMIT 1',
      [plan]
    );
    if (!planRow.rows.length) {
      return res.status(400).json({ success: false, message: 'Plan non trouvé en base' });
    }
    const planPrice = planRow.rows[0].price_monthly;
    const planDbId = planRow.rows[0].id;

    const r = await axios.post(CHARIOW_API + '/checkout', {
      product_id: productId,
      email: u.email,
      first_name: u.first_name || 'Client',
      last_name: u.last_name || 'Qualisoft',
      phone: { number: phone, country_code: 'SN' },
      redirect_url: 'https://pulse.qualisoft.sn/profil?payment=success',
      custom_metadata: { tenant_id: req.tenantId, plan, plan_id: planDbId },
    }, {
      headers: { Authorization: 'Bearer ' + process.env.CHARIOW_API_KEY, 'Content-Type': 'application/json' },
      timeout: 30000,
    });

    const d = r.data?.data || {};
    if (d.step === 'payment' && d.payment?.checkout_url) {
      // INSERT complet avec tous les champs NOT NULL
      await db.query(
        `INSERT INTO payments 
          (tenant_id, chariow_sale_id, chariow_transaction_id, plan_name, amount, currency, status, payment_method, payment_provider)
         VALUES ($1, $2, $3, $4, $5, 'XOF', 'pending', 'chariow', 'chariow')`,
        [
          req.tenantId,
          d.purchase?.id || null,
          d.payment?.transaction_id || null,
          plan,
          planPrice
        ]
      );
      return res.json({ success: true, checkout_url: d.payment.checkout_url });
    }
    res.json({ success: false, message: d.message || ('Etape inattendue: ' + d.step) });
  } catch (e) {
    const errDetail = e.response?.data || e.message || String(e);
    console.error('=== CHARIOW ERROR ===');
    console.error('Status:', e.response?.status);
    console.error('Data:', JSON.stringify(e.response?.data, null, 2));
    console.error('Message:', e.message);
    console.error('=== END ERROR ===');
    res.status(502).json({ 
      success: false, 
      message: 'Erreur passerelle Chariow',
      detail: typeof errDetail === 'object' ? errDetail : { error: errDetail },
      httpStatus: e.response?.status || 500
    });
  }
});

router.get('/payments', authenticate, extractTenant, async (req, res) => {
  const r = await db.query(
    'SELECT id, plan_name, amount, currency, status, created_at FROM payments WHERE tenant_id=$1 ORDER BY created_at DESC LIMIT 50',
    [req.tenantId]
  );
  res.json({ success: true, data: r.rows });
});

module.exports = router;
