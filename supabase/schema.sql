-- Claude Practitioner Training + Site Content — Supabase Schema
-- Run this in the Supabase SQL Editor after creating the project.

-- ============================================================
-- EXISTING TABLES (training portal)
-- ============================================================

-- Enrollments: company-level booking
CREATE TABLE IF NOT EXISTS enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  company_size TEXT,
  preferred_delivery TEXT CHECK (preferred_delivery IN ('virtual','on-site','either')),
  seat_count INTEGER NOT NULL CHECK (seat_count BETWEEN 1 AND 8),
  discount_code TEXT,
  discount_amount_paise INTEGER DEFAULT 0,
  total_paise INTEGER NOT NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','paid','payment_failed','confirmed','cancelled')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Roster: individual participants tied to an enrollment
CREATE TABLE IF NOT EXISTS roster (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
  participant_name TEXT NOT NULL,
  email TEXT NOT NULL,
  consent_given BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Certificates: issued after passing the assessment
CREATE TABLE IF NOT EXISTS certificates (
  cert_id TEXT PRIMARY KEY, -- GB-CPT-XXXXXXXX
  roster_id UUID REFERENCES roster(id) ON DELETE SET NULL,
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE SET NULL,
  candidate_name TEXT NOT NULL,
  company_name TEXT NOT NULL,
  course_name TEXT DEFAULT 'Claude Practitioner Training',
  score INTEGER, -- assessment score percentage
  completion_date DATE NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active','revoked')),
  issued_at TIMESTAMPTZ DEFAULT now(),
  issued_by TEXT,
  revoked_at TIMESTAMPTZ,
  revoked_by TEXT
);

-- Assessment attempts
CREATE TABLE IF NOT EXISTS assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roster_id UUID REFERENCES roster(id) ON DELETE SET NULL,
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE SET NULL,
  attempt_number INTEGER NOT NULL CHECK (attempt_number BETWEEN 1 AND 2),
  questions JSONB NOT NULL,
  answers JSONB,
  score INTEGER,
  total_possible INTEGER,
  percentage DECIMAL(5,2),
  passed BOOLEAN,
  started_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  status TEXT DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed','abandoned'))
);

-- Question bank
CREATE TABLE IF NOT EXISTS question_bank (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('scenario','ordering','simulation','fill_blank','decision_tree')),
  category TEXT NOT NULL,
  difficulty TEXT CHECK (difficulty IN ('easy','medium','hard')),
  question_data JSONB NOT NULL,
  points INTEGER DEFAULT 1,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Audit log (certificates)
CREATE TABLE IF NOT EXISTS cert_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cert_id TEXT,
  action TEXT NOT NULL CHECK (action IN ('issued','revoked','reissued')),
  performed_by TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- NEW TABLES (admin panel)
-- ============================================================

-- Site content: blog posts, testimonials, services
CREATE TABLE IF NOT EXISTS site_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type TEXT NOT NULL CHECK (content_type IN ('blog_post','testimonial','service')),
  content_key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  content_json JSONB NOT NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Page SEO metadata
CREATE TABLE IF NOT EXISTS page_meta (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  og_title TEXT,
  og_description TEXT,
  og_image TEXT,
  canonical_path TEXT,
  keywords TEXT[],
  no_index BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Discount codes
CREATE TABLE IF NOT EXISTS discount_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('flat','percent')),
  value INTEGER NOT NULL,
  max_uses INTEGER,
  used_count INTEGER DEFAULT 0,
  applies_to TEXT DEFAULT 'training',
  expires_at TIMESTAMPTZ,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Global site settings (key-value)
CREATE TABLE IF NOT EXISTS site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT UNIQUE NOT NULL,
  setting_value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Admin activity log (all admin actions)
CREATE TABLE IF NOT EXISTS admin_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id TEXT NOT NULL DEFAULT 'admin',
  action TEXT NOT NULL,
  resource_type TEXT,
  resource_id TEXT,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Admin MFA (optional TOTP)
CREATE TABLE IF NOT EXISTS admin_mfa (
  admin_id TEXT PRIMARY KEY,
  totp_secret TEXT NOT NULL,
  enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Admin users (for role-based access)
CREATE TABLE IF NOT EXISTS admin_users (
  admin_id TEXT PRIMARY KEY,
  role TEXT NOT NULL DEFAULT 'super_admin' CHECK (role IN ('super_admin','editor','viewer')),
  permissions JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- INDEXES
-- ============================================================

-- Existing indexes
CREATE INDEX IF NOT EXISTS idx_enrollments_status ON enrollments(status);
CREATE INDEX IF NOT EXISTS idx_roster_enrollment ON roster(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_certificates_status ON certificates(status);
CREATE INDEX IF NOT EXISTS idx_certificates_company ON certificates(company_name);
CREATE INDEX IF NOT EXISTS idx_certificates_roster ON certificates(roster_id);
CREATE INDEX IF NOT EXISTS idx_certificates_enrollment ON certificates(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_roster ON assessment_attempts(roster_id);
CREATE INDEX IF NOT EXISTS idx_assessment_enrollment ON assessment_attempts(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_cert ON cert_audit_log(cert_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_action ON cert_audit_log(action);
CREATE INDEX IF NOT EXISTS idx_question_bank_active ON question_bank(active, category);

-- New indexes
CREATE INDEX IF NOT EXISTS idx_site_content_type_status ON site_content(content_type, status);
CREATE INDEX IF NOT EXISTS idx_site_content_key ON site_content(content_key);
CREATE INDEX IF NOT EXISTS idx_site_content_published ON site_content(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_meta_key ON page_meta(page_key);
CREATE INDEX IF NOT EXISTS idx_discount_codes_code ON discount_codes(code);
CREATE INDEX IF NOT EXISTS idx_discount_codes_active ON discount_codes(active);
CREATE INDEX IF NOT EXISTS idx_site_settings_key ON site_settings(setting_key);
CREATE INDEX IF NOT EXISTS idx_activity_created ON admin_activity_log(created_at);
CREATE INDEX IF NOT EXISTS idx_activity_admin ON admin_activity_log(admin_id);

-- ============================================================
-- RLS
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE roster ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_bank ENABLE ROW LEVEL SECURITY;
ALTER TABLE cert_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE page_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE discount_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_mfa ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Public read policies (for content that the public site needs)
CREATE POLICY "Certificates are viewable by everyone"
  ON certificates FOR SELECT USING (true);

CREATE POLICY "Published blog posts viewable by everyone"
  ON site_content FOR SELECT
  USING (content_type = 'blog_post' AND status = 'published');

CREATE POLICY "Published testimonials viewable by everyone"
  ON site_content FOR SELECT
  USING (content_type = 'testimonial' AND status = 'published');

CREATE POLICY "Published services viewable by everyone"
  ON site_content FOR SELECT
  USING (content_type = 'service' AND status = 'published');

CREATE POLICY "Page meta viewable by everyone"
  ON page_meta FOR SELECT USING (true);

CREATE POLICY "Active discount codes viewable by everyone"
  ON discount_codes FOR SELECT USING (active = true);

-- Service role bypass policies (RLS is bypassed by service_role by default,
-- but explicit policies ensure clarity)
CREATE POLICY "Service role can manage enrollments"
  ON enrollments FOR ALL USING (false);

CREATE POLICY "Service role can manage roster"
  ON roster FOR ALL USING (false);

CREATE POLICY "Service role can manage certificates"
  ON certificates FOR ALL USING (false);

CREATE POLICY "Service role can manage assessments"
  ON assessment_attempts FOR ALL USING (false);

CREATE POLICY "Service role can manage questions"
  ON question_bank FOR ALL USING (false);

CREATE POLICY "Service role can manage audit log"
  ON cert_audit_log FOR ALL USING (false);

CREATE POLICY "Service role can manage site content"
  ON site_content FOR ALL USING (false);

CREATE POLICY "Service role can manage page meta"
  ON page_meta FOR ALL USING (false);

CREATE POLICY "Service role can manage discount codes"
  ON discount_codes FOR ALL USING (false);

CREATE POLICY "Service role can manage site settings"
  ON site_settings FOR ALL USING (false);

CREATE POLICY "Service role can manage activity log"
  ON admin_activity_log FOR ALL USING (false);

CREATE POLICY "Service role can manage admin MFA"
  ON admin_mfa FOR ALL USING (false);

CREATE POLICY "Service role can manage admin users"
  ON admin_users FOR ALL USING (false);

-- ============================================================
-- SEED DATA
-- ============================================================

-- Default discount code
INSERT INTO discount_codes (code, type, value, applies_to, active)
VALUES ('CLAUDE500', 'flat', 50000, 'training', true)
ON CONFLICT (code) DO NOTHING;

-- Default site settings
INSERT INTO site_settings (setting_key, setting_value, description) VALUES
  ('contact_email', '"saswatasg@gmail.com"', 'Primary contact email'),
  ('contact_phone', '"+91 9836312162"', 'Primary contact phone'),
  ('whatsapp_url', '"https://wa.me/919836312162"', 'WhatsApp contact link'),
  ('base_price_paise', '349900', 'Training base price in paise (₹3,499)'),
  ('next_cohort_date', '"October 2026"', 'Next training cohort date'),
  ('company_name', '"The Growth Bench"', 'Company name'),
  ('pass_threshold', '60', 'Assessment pass threshold percentage'),
  ('max_attempts', '2', 'Maximum assessment attempts'),
  ('timer_minutes', '40', 'Assessment timer in minutes'),
  ('question_count', '20', 'Questions per assessment attempt')
ON CONFLICT (setting_key) DO NOTHING;

-- Default admin user (super_admin)
INSERT INTO admin_users (admin_id, role, permissions)
VALUES ('admin', 'super_admin', '{}')
ON CONFLICT (admin_id) DO NOTHING;
