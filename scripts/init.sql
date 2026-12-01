-- ============================================================
-- QUALISOFT PULSE - Schéma de base de données multi-tenant
-- Version : 1.0.0
-- Date : 2026-11-30
-- ============================================================

-- Extension pour les UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Extension pour les index full-text (recherche dans les briefs)
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================
-- TABLE : plans (plans d'abonnement SaaS)
-- ============================================================
CREATE TABLE IF NOT EXISTS plans (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  slug VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  price_monthly INTEGER NOT NULL, -- en FCFA
  price_yearly INTEGER, -- en FCFA (avec réduction)
  briefs_per_month INTEGER NOT NULL,
  max_users INTEGER NOT NULL DEFAULT 1,
  features JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE : tenants (clients SaaS - entreprises)
-- ============================================================
CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(60) NOT NULL UNIQUE,
  domain VARCHAR(150),
  industry VARCHAR(50), -- ecole, restaurant, agence, pme, etc.
  country VARCHAR(2) DEFAULT 'SN',
  phone VARCHAR(20),
  email VARCHAR(150),
  address TEXT,
  logo_url TEXT,
  brand_colors JSONB DEFAULT '{"primary": "#0066CC", "secondary": "#FF6B00"}',
  brand_voice TEXT, -- ton de communication personnalisé
  website VARCHAR(150),
  plan_id INTEGER REFERENCES plans(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'trial', -- trial, active, suspended, cancelled
  trial_ends_at TIMESTAMP WITH TIME ZONE,
  subscription_starts_at TIMESTAMP WITH TIME ZONE,
  subscription_ends_at TIMESTAMP WITH TIME ZONE,
  stripe_customer_id VARCHAR(100), -- pour future intégration
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE : users (utilisateurs liés à un tenant)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(50),
  last_name VARCHAR(50),
  phone VARCHAR(20),
  role VARCHAR(20) NOT NULL DEFAULT 'editor', -- super_admin, tenant_admin, editor, viewer
  avatar_url TEXT,
  email_verified BOOLEAN DEFAULT false,
  last_login_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id, email)
);

-- ============================================================
-- TABLE : topics (sujets de briefs personnalisés par tenant)
-- ============================================================
CREATE TABLE IF NOT EXISTS topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  industry_tags TEXT[], -- tags pour catégorisation
  is_template BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE : briefs (briefs générés - cœur du SaaS)
-- ============================================================
CREATE TABLE IF NOT EXISTS briefs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  topic_id UUID REFERENCES topics(id) ON DELETE SET NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  core_topic TEXT NOT NULL,
  speaker VARCHAR(150),
  youtube_title TEXT,
  youtube_description TEXT,
  junior_shooting_script TEXT,
  tiktok_reels_hook TEXT,
  linkedin_ceo_post TEXT,
  facebook_post TEXT,
  instagram_caption TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'draft', -- draft, approved, published, archived
  platform_targets TEXT[] DEFAULT '{}', -- ['youtube', 'tiktok', 'linkedin', 'facebook', 'instagram']
  published_at TIMESTAMP WITH TIME ZONE,
  published_urls JSONB DEFAULT '{}',
  ai_model_used VARCHAR(50) DEFAULT 'qwen2.5:7b',
  generation_duration_ms INTEGER,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE : subscriptions (abonnements actifs)
-- ============================================================
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  plan_id INTEGER REFERENCES plans(id) ON DELETE RESTRICT,
  billing_cycle VARCHAR(10) NOT NULL DEFAULT 'monthly', -- monthly, yearly
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active', -- active, past_due, cancelled, expired
  auto_renew BOOLEAN DEFAULT true,
  payment_method VARCHAR(30), -- orange_money, wave, card, bank_transfer
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE : payments (historique des paiements)
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
  amount INTEGER NOT NULL, -- en FCFA
  currency VARCHAR(3) DEFAULT 'XOF',
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending, completed, failed, refunded
  payment_method VARCHAR(30) NOT NULL,
  payment_provider VARCHAR(30), -- orange_money, wave, manual
  transaction_id VARCHAR(150),
  provider_reference VARCHAR(150),
  invoice_number VARCHAR(50) UNIQUE,
  invoice_url TEXT,
  paid_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE : quotas (suivi mensuel des utilisations)
-- ============================================================
CREATE TABLE IF NOT EXISTS quotas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  month VARCHAR(7) NOT NULL, -- format "2026-11"
  briefs_generated INTEGER NOT NULL DEFAULT 0,
  briefs_limit INTEGER NOT NULL,
  users_count INTEGER NOT NULL DEFAULT 0,
  users_limit INTEGER NOT NULL,
  storage_used_mb INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id, month)
);

-- ============================================================
-- TABLE : activity_logs (journal d'audit)
-- ============================================================
CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(50) NOT NULL, -- brief.created, brief.approved, user.login, etc.
  resource_type VARCHAR(50),
  resource_id UUID,
  ip_address VARCHAR(45),
  user_agent TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE : settings (paramètres par tenant)
-- ============================================================
CREATE TABLE IF NOT EXISTS tenant_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE UNIQUE,
  default_speaker VARCHAR(150),
  default_platforms TEXT[] DEFAULT '{}',
  auto_generate BOOLEAN DEFAULT false,
  generation_day VARCHAR(10), -- monday, tuesday, etc.
  generation_time TIME,
  email_notifications BOOLEAN DEFAULT true,
  language VARCHAR(5) DEFAULT 'fr',
  timezone VARCHAR(50) DEFAULT 'Africa/Dakar',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- INDEX pour performances
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_briefs_tenant ON briefs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_briefs_status ON briefs(status);
CREATE INDEX IF NOT EXISTS idx_briefs_created ON briefs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_topics_tenant ON topics(tenant_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_tenant ON subscriptions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_payments_tenant ON payments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_quotas_tenant_month ON quotas(tenant_id, month);
CREATE INDEX IF NOT EXISTS idx_activity_logs_tenant ON activity_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenants_status ON tenants(status);

-- ============================================================
-- DONNÉES INITIALES : Plans d'abonnement
-- ============================================================
INSERT INTO plans (name, slug, description, price_monthly, price_yearly, briefs_per_month, max_users, features, sort_order) VALUES
(
  'Starter',
  'starter',
  'Pour les TPE et freelances qui débutent',
  15000,
  150000, -- 2 mois offerts
  8,
  1,
  '{"export_markdown": true, "email_support": true, "templates_base": true}',
  1
),
(
  'Business',
  'business',
  'Pour les PME en croissance',
  50000,
  500000,
  30,
  3,
  '{"export_markdown": true, "export_pdf": true, "priority_support": true, "templates_industrie": true, "validation_collaborative": true, "charte_graphique": true}',
  2
),
(
  'Enterprise',
  'enterprise',
  'Pour les grandes entreprises et écoles',
  150000,
  1500000,
  100,
  -1, -- illimité
  '{"all_business": true, "api_access": true, "dedicated_support": true, "formation": true, "analytics_advanced": true, "white_label": true}',
  3
),
(
  'Agency',
  'agency',
  'Pour les agences marketing et digitales',
  300000,
  3000000,
  500,
  -1,
  '{"all_enterprise": true, "multi_clients": true, "white_label_full": true, "api_unlimited": true, "account_manager": true}',
  4
);

-- ============================================================
-- DONNÉES INITIALES : Super Admin Qualisoft
-- (Mot de passe à changer après première connexion)
-- ============================================================
INSERT INTO tenants (id, name, slug, industry, status, email) VALUES
(
  '00000000-0000-0000-0000-000000000001',
  'Qualisoft',
  'qualisoft',
  'tech',
  'active',
  'admin@qualisoft.sn'
);

-- Super Admin (mot de passe : Admin@2026! - À CHANGER IMPÉRATIVEMENT)
-- Le hash bcrypt ci-dessous correspond à "Admin@2026!"
INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role, email_verified, is_active) VALUES
(
  '00000000-0000-0000-0000-000000000001',
  'admin@qualisoft.sn',
  '$2b$10$YourHashWillBeReplacedAtStepB',
  'Abthiong',
  'CEO',
  'super_admin',
  true,
  true
);

-- ============================================================
-- VUES pour reporting
-- ============================================================
CREATE OR REPLACE VIEW v_tenant_stats AS
SELECT
  t.id AS tenant_id,
  t.name AS tenant_name,
  t.slug,
  t.status,
  p.name AS plan_name,
  p.price_monthly,
  COUNT(DISTINCT u.id) AS users_count,
  COUNT(DISTINCT b.id) AS briefs_count,
  COUNT(DISTINCT CASE WHEN b.status = 'approved' THEN b.id END) AS approved_briefs_count,
  COUNT(DISTINCT CASE WHEN b.status = 'published' THEN b.id END) AS published_briefs_count,
  MAX(b.created_at) AS last_brief_at
FROM tenants t
LEFT JOIN plans p ON p.id = t.plan_id
LEFT JOIN users u ON u.tenant_id = t.id
LEFT JOIN briefs b ON b.tenant_id = t.id
WHERE t.id != '00000000-0000-0000-0000-000000000001'
GROUP BY t.id, t.name, t.slug, t.status, p.name, p.price_monthly;

-- ============================================================
-- FONCTION : Mise à jour automatique de updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers pour updated_at automatique
CREATE TRIGGER update_tenants_updated_at BEFORE UPDATE ON tenants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_briefs_updated_at BEFORE UPDATE ON briefs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_topics_updated_at BEFORE UPDATE ON topics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_payments_updated_at_column();

CREATE TRIGGER update_quotas_updated_at BEFORE UPDATE ON quotas
  FOR EACH ROW EXECUTE FUNCTION update_quotas_updated_at_column();

CREATE TRIGGER update_plans_updated_at BEFORE UPDATE ON plans
  FOR EACH ROW EXECUTE FUNCTION update_plans_updated_at_column();

-- ============================================================
-- FIN DU SCRIPT D'INITIALISATION
-- ============================================================
