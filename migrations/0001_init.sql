-- anvailabs.com website database (Cloudflare D1)

-- Contact form: demo, partner, Studio and other requests
CREATE TABLE IF NOT EXISTS leads (
  id          TEXT PRIMARY KEY,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  need        TEXT NOT NULL,          -- demo | partner | studio | other
  name        TEXT NOT NULL,
  company     TEXT NOT NULL,
  email       TEXT NOT NULL,
  phone       TEXT,
  country     TEXT,
  role        TEXT,                   -- system integrator, robot maker, factory, ...
  job         TEXT,                   -- their job or use case
  heard       TEXT,                   -- how they heard about us (expo, search, LinkedIn, ...)
  src         TEXT,                   -- ?src= / utm_source on the landing page
  page        TEXT,
  geo_country TEXT,
  geo_city    TEXT,
  ip_hash     TEXT,                   -- salted hash, for rate limits only
  user_agent  TEXT,
  status      TEXT NOT NULL DEFAULT 'new'
);
CREATE INDEX IF NOT EXISTS idx_leads_ip ON leads (ip_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_leads_time ON leads (created_at);

-- Footer "get updates" sign-ups
CREATE TABLE IF NOT EXISTS subscribers (
  email           TEXT PRIMARY KEY,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  page            TEXT,
  src             TEXT,
  ip_hash         TEXT,
  unsubscribed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_subs_ip ON subscribers (ip_hash, created_at);

-- Ask Anvai questions and answers (kept 12 months; a weekly job deletes older rows)
CREATE TABLE IF NOT EXISTS chat_logs (
  id          TEXT PRIMARY KEY,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  session     TEXT,
  page        TEXT,
  question    TEXT NOT NULL,
  answer      TEXT,
  model       TEXT,
  geo_country TEXT,
  ip_hash     TEXT
);
CREATE INDEX IF NOT EXISTS idx_chat_ip ON chat_logs (ip_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_chat_time ON chat_logs (created_at);
