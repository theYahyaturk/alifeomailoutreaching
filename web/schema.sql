CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  business_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  category TEXT DEFAULT '',
  address TEXT DEFAULT '',
  website TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'queued',
  batch_name TEXT DEFAULT '',
  resend_id TEXT DEFAULT '',
  error_msg TEXT DEFAULT '',
  sent_at TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_sent_at ON leads(sent_at);

CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  html_body TEXT NOT NULL,
  banner_image_url TEXT DEFAULT '',
  is_default INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO settings (key, value) VALUES
  ('drip_enabled', 'true'),
  ('daily_limit', '35'),
  ('gap_minutes', '15'),
  ('from_name', 'Alifeo Decor'),
  ('from_email', 'suppler@alifeo.com'),
  ('ai_personalize', 'true'),
  ('last_sent_at', '');

INSERT OR IGNORE INTO templates (id, name, subject, html_body, banner_image_url, is_default, updated_at)
VALUES (
  'default_alifeo_brass',
  'Alifeo Brass City B2B Pitch',
  'In-house Brass & Metal Decor Manufacturing from Moradabad — {{business_name}}',
  '<p>Hi <strong>{{business_name}}</strong> Team,</p>
<p>I came across {{business_name}} while exploring leading {{category}} brands and loved your aesthetic.</p>
<p>I am reaching out from <strong>Alifeo</strong> — an in-house decor manufacturer based in <strong>Moradabad (the Brass City of India)</strong>. Because we handle design, casting, and finishing completely in-house, we supply retailers, interior designers, and hospitality projects with:</p>
<ul>
  <li><strong>Factory-direct B2B wholesale pricing</strong> (no middlemen)</li>
  <li><strong>Custom designs, finishes &amp; private labeling</strong> with flexible MOQs</li>
  <li><strong>Consistent export-grade quality</strong> across handcrafted brass &amp; metal decor</li>
</ul>
<p>Would you be open to me sharing our latest 2026 lookbook and wholesale price sheet? You can also preview our work at <a href="https://alifeo.com" style="color:#d97706;">alifeo.com</a>.</p>
<p>Best regards,<br/><strong>Alifeo Team</strong><br/>suppler@alifeo.com | <a href="https://alifeo.com" style="color:#d97706;">alifeo.com</a></p>
<p style="font-size:12px;color:#64748b;margin-top:24px;">If this isn''t relevant right now, simply reply "no thanks" and we won''t follow up.</p>',
  '',
  1,
  datetime('now')
);
