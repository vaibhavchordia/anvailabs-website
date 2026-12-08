-- Expo and demand reports. Run in Cloudflare dashboard > D1 > anvailabs-website > Console,
-- or: npx wrangler d1 execute DB --remote --command "<query>"

-- 1. What people ask for (demo, partner, Studio, other)
SELECT need, COUNT(*) AS requests FROM leads GROUP BY need ORDER BY requests DESC;

-- 2. Who they are
SELECT COALESCE(NULLIF(role, ''), 'not given') AS role, COUNT(*) AS n FROM leads GROUP BY 1 ORDER BY n DESC;

-- 3. Did the expo work? Leads by how they heard about us and by source tag
SELECT COALESCE(NULLIF(heard, ''), 'not given') AS heard, COALESCE(NULLIF(src, ''), '-') AS src, COUNT(*) AS n
FROM leads GROUP BY 1, 2 ORDER BY n DESC;

-- 4. Jobs they want automated (read these; they are the product-fit signal)
SELECT created_at, company, role, need, job FROM leads WHERE job <> '' ORDER BY created_at DESC;

-- 5. Leads per day
SELECT date(created_at) AS day, COUNT(*) AS n FROM leads GROUP BY day ORDER BY day DESC;

-- 6. What visitors ask Ask Anvai (latest first)
SELECT created_at, page, question FROM chat_logs ORDER BY created_at DESC LIMIT 100;

-- 7. Questions the assistant couldn't answer (it hands these to the team)
SELECT created_at, question, answer FROM chat_logs
WHERE answer LIKE '%don''t have that detail%' OR answer LIKE '%team can go through it%' OR model LIKE 'error%'
ORDER BY created_at DESC;

-- 8. Topics people ask about most
SELECT
  SUM(question LIKE '%price%' OR question LIKE '%cost%' OR question LIKE '%licen%') AS pricing,
  SUM(question LIKE '%robot%' OR question LIKE '%cobot%' OR question LIKE '%arm%') AS hardware,
  SUM(question LIKE '%vision%' OR question LIKE '%camera%' OR question LIKE '%inspect%') AS vision,
  SUM(question LIKE '%studio%' OR question LIKE '%simulat%') AS studio,
  SUM(question LIKE '%analytic%' OR question LIKE '%dashboard%' OR question LIKE '%alert%') AS analytics,
  SUM(question LIKE '%partner%' OR question LIKE '%integrat%') AS partners
FROM chat_logs;

-- 9. Expo days: visits and clicks per day (land = start of a visit)
SELECT date(created_at) AS day, name, COUNT(*) AS n FROM events
WHERE created_at >= '2026-12-09' GROUP BY 1, 2 ORDER BY day, n DESC;

-- 10. Where visits came from: source tag (anvailabs.com/expo -> expo), referring site, device
SELECT COALESCE(NULLIF(src, ''), '-') AS src, COALESCE(NULLIF(referrer, ''), 'direct / QR / app') AS came_from, device, COUNT(*) AS visits
FROM events WHERE name = 'land' GROUP BY 1, 2, 3 ORDER BY visits DESC;

-- 11. Likely expo QR scans (the printed QR has no tag): direct visits on phones, by city and day
SELECT date(created_at) AS day, geo_city, COUNT(*) AS visits FROM events
WHERE name = 'land' AND referrer = '' AND device = 'mobile' AND created_at >= '2026-12-09'
GROUP BY 1, 2 ORDER BY day, visits DESC;

-- 12. Intent: calls, emails, WhatsApp, demo buttons and form starts, by page
SELECT name, target, page, COUNT(*) AS n FROM events WHERE name <> 'land' GROUP BY 1, 2, 3 ORDER BY n DESC;

-- 13. Funnel: visits -> demo/partner clicks -> form starts -> leads
SELECT
  (SELECT COUNT(*) FROM events WHERE name = 'land') AS visits,
  (SELECT COUNT(*) FROM events WHERE name = 'cta') AS button_clicks,
  (SELECT COUNT(*) FROM events WHERE name = 'form_start') AS form_starts,
  (SELECT COUNT(*) FROM leads) AS leads,
  (SELECT COUNT(*) FROM events WHERE name IN ('call', 'whatsapp', 'email')) AS direct_contact_clicks;
