const fs = require('fs');
const bcrypt = require('bcryptjs');
const cfg = JSON.parse(fs.readFileSync('/app/onboarding/pmes.json', 'utf8'));

const PLANS = {
  starter:    { limit: 8,  price: 25000 },
  pro:        { limit: 25, price: 75000 },
  enterprise: { limit: 100, price: 200000 },
};

const SECTEURS = {
  education: [
    ['Expertise', 'ISO 9001 : structurer votre établissement', '3 étapes pour certifier une école sénégalaise'],
    ['Conformité', 'RGPD scolaire : protéger les données des élèves', 'Éviter une amende ANSD liée aux dossiers élèves'],
    ['Leadership', 'Piloter la croissance de votre école', 'KPIs financiers pour directeurs et fondateurs'],
  ],
  logistique: [
    ['Focus', 'Qualilander : piloter import et transit', 'Automatiser la supply chain des PME ouest-africaines'],
    ['Conformité', 'Douane et conformité : sécuriser vos flux', 'Éviter les blocages et pénalités logistiques'],
    ['Leadership', 'Réduire vos coûts logistiques de 20%', 'Stratégies concrètes pour dirigeants de transit'],
  ],
  finance: [
    ['Expertise', 'Tableau de bord financier pour DAF', 'Piloter la trésorerie en temps réel'],
    ['Conformité', 'Audit et contrôle interne simplifié', 'Préparer une certification ISO sans stress'],
    ['Leadership', 'Lever des fonds pour une PME sénégalaise', 'Préparer un dossier bancaire gagnant'],
  ],
};

const esc = (s) => (s || '').replace(/'/g, "''");

let sql = `-- Onboarding PME généré le ${new Date().toISOString()}\n`;

for (const p of cfg.pme) {
  const plan = PLANS[p.plan] || PLANS.starter;
  const hash = bcrypt.hashSync(p.password_temp, 10);
  const tId = `gen_random_uuid()`;
  // On insère le tenant, on récupère son id via un CTE, puis user + quota + social + suggestions
  sql += `
DO $t$
DECLARE
  v_tenant UUID;
  v_plan   UUID := (SELECT id FROM plans WHERE name ILIKE '${esc(p.plan)}' LIMIT 1);
  v_user   UUID;
BEGIN
  INSERT INTO tenants (name, slug, industry, email, phone, plan_id, status)
  VALUES ('${esc(p.nom)}', '${esc(p.slug)}', '${esc(p.industry)}', '${esc(p.email_admin)}', '${esc(p.phone)}', v_plan, 'active')
  RETURNING id INTO v_tenant;

  INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role)
  VALUES (v_tenant, '${esc(p.email_admin)}', '${hash}', '${esc(p.first_name)}', '${esc(p.last_name)}', 'tenant_admin')
  RETURNING id INTO v_user;

  INSERT INTO quotas (tenant_id, month, briefs_generated, briefs_limit, users_count, users_limit)
  VALUES (v_tenant, TO_CHAR(NOW(),'YYYY-MM'), 0, ${plan.limit}, 1, 100);

  INSERT INTO social_connections (tenant_id, platform, account_name, account_handle, connected, followers_count)
  VALUES
    (v_tenant, 'linkedin',  '${esc(p.nom)}', 'linkedin.com', false, 0),
    (v_tenant, 'facebook',  '${esc(p.nom)}', 'facebook.com', false, 0),
    (v_tenant, 'instagram', '${esc(p.nom)}', '@qualisoft',   false, 0),
    (v_tenant, 'tiktok',    '${esc(p.nom)}', '@qualisoft',   false, 0),
    (v_tenant, 'youtube',   '${esc(p.nom)}', 'youtube.com',  false, 0),
    (v_tenant, 'whatsapp',  '${esc(p.nom)}', '${esc(p.phone)}', true, 0);

  INSERT INTO content_suggestions (tenant_id, category, title, description, generated)
  VALUES
    (v_tenant, '${SECTEURS[p.industry]?.[0]?.[0] || 'Focus'}', '${esc(SECTEURS[p.industry]?.[0]?.[1] || 'Suggestion 1')}', '${esc(SECTEURS[p.industry]?.[0]?.[2] || '')}', false),
    (v_tenant, '${SECTEURS[p.industry]?.[1]?.[0] || 'Conformité'}', '${esc(SECTEURS[p.industry]?.[1]?.[1] || 'Suggestion 2')}', '${esc(SECTEURS[p.industry]?.[1]?.[2] || '')}', false),
    (v_tenant, '${SECTEURS[p.industry]?.[2]?.[0] || 'Leadership'}', '${esc(SECTEURS[p.industry]?.[2]?.[1] || 'Suggestion 3')}', '${esc(SECTEURS[p.industry]?.[2]?.[2] || '')}', false);

  RAISE NOTICE 'PME onboardée: % (slug=%)', '${esc(p.nom)}', '${esc(p.slug)}';
END $t$;
`;
}

fs.writeFileSync('/app/onboarding/onboard.sql', sql);
console.log('✅ SQL généré :', cfg.pme.length, 'PME');
