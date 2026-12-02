const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../config/database');

router.post('/', express.raw({ type: 'application/json' }), async (req, res) => {
  const secret = process.env.CHARIOW_PULSE_SECRET || '';
  const sig = req.header('x-chariow-signature') || '';
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(req.body).digest('hex');
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (!secret || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).send('Invalid signature');
  }

  const deliveryId = req.header('x-pulse-delivery-id');
  const event = req.header('x-pulse-event');
  const dup = await db.query('SELECT 1 FROM payments WHERE pulse_delivery_id=$1', [deliveryId]);
  if (dup.rows.length) return res.status(200).send('OK');

  const payload = JSON.parse(req.body.toString('utf8'));
  const sale = payload?.data || payload || {};
  const meta = sale.custom_metadata || payload?.custom_metadata || {};
  let tenantId = meta.tenant_id;
  let plan = meta.plan;

  if (!tenantId) {
    const email = (sale.customer?.email || sale.email || '').toLowerCase();
    if (email) {
      const row = await db.query('SELECT tenant_id FROM users WHERE LOWER(email) = $1 LIMIT 1', [email]);
      if (row.rows.length) tenantId = row.rows[0].tenant_id;
    }
  }
  if (!plan && sale.amount?.value) {
    const amt = Number(sale.amount.value);
    plan = amt >= 300000 ? 'agency' : amt >= 150000 ? 'enterprise' : amt >= 50000 ? 'business' : 'starter';
  }

  if (event === 'successful.sale' && tenantId && plan) {
    const planRow = await db.query('SELECT id, briefs_per_month FROM plans WHERE name ILIKE $1', [plan]);
    if (planRow.rows.length) {
      await db.query(
        "UPDATE tenants SET plan_id=$1, status='active', subscription_expires_at=NOW() + INTERVAL '30 days' WHERE id=$2",
        [planRow.rows[0].id, tenantId]
      );
      await db.query(
        "UPDATE quotas SET briefs_limit=$1 WHERE tenant_id=$2 AND month=TO_CHAR(NOW(),'YYYY-MM')",
        [planRow.rows[0].briefs_per_month, tenantId]
      );
    }
    await db.query(
      `INSERT INTO payments (tenant_id, chariow_sale_id, pulse_delivery_id, plan_name, amount, currency, status, payload)
       VALUES ($1,$2,$3,$4,$5,$6,'completed',$7) ON CONFLICT (pulse_delivery_id) DO NOTHING`,
      [tenantId, sale.id || null, deliveryId, plan, sale.amount?.value ?? null, sale.amount?.currency || 'XOF', payload]
    );
  }
  res.status(200).send('OK');
});

module.exports = router;
