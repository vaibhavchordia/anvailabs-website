-- Clicks and visits, counted without cookies (see the privacy page). Kept 12 months; the weekly job deletes older rows.
CREATE TABLE IF NOT EXISTS events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  name        TEXT NOT NULL,          -- land (start of a visit) | view (every page) | call | email | whatsapp | cta | form_start
  target      TEXT,                   -- which button or link (e.g. "demo: Book a demo")
  page        TEXT,
  src         TEXT,                   -- ?src= / utm_source on the landing page (e.g. expo)
  referrer    TEXT,                   -- site the visitor came from (host only); empty = typed, QR or app
  device      TEXT,                   -- mobile | desktop
  geo_country TEXT,
  geo_city    TEXT,
  ip_hash     TEXT                    -- salted hash that changes daily, for rate limits only
);
CREATE INDEX IF NOT EXISTS idx_events_time ON events (created_at);
CREATE INDEX IF NOT EXISTS idx_events_ip ON events (ip_hash, created_at);
