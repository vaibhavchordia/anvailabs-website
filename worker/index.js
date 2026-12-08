// anvailabs.com Worker
// Serves the static site from /public, adds security headers and redirects,
// stores form submissions in D1, and answers the Ask Anvai assistant.
import { SYSTEM_PROMPT } from './facts.js';
import EVENTS_SQL from '../migrations/0002_events.sql';   // bundled as text; used to create the table if it is missing

const SITE = 'anvailabs.com';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NEEDS = ['demo', 'partner', 'studio', 'other'];

// Old site (single page on GoDaddy) -> new pages
const LEGACY = {
  '/index.html': '/',
  '/images/og-image.png': '/img/og.jpg',
  '/images/og-image.jpg': '/img/og.jpg',
  '/images/logo_1.png': '/img/logo.png',
  '/images/logo_2.png': '/img/logo.png',
};

// Short links for printed and shared material: anvailabs.com/expo -> /?src=expo (302, so they can be changed later)
const SHORT = { '/expo': 'expo' };
const EVENTS = ['land', 'view', 'call', 'email', 'whatsapp', 'cta', 'form_start'];

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data:",
  "media-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' mailto:",
  "object-src 'none'",
].join('; ');

const LIMIT_MSG = "You've asked a lot of questions in a short time. Please try again in a few minutes, or WhatsApp us on +91 73033 41414.";
const DOWN_MSG = "I can't answer right now. Please WhatsApp us on +91 73033 41414 or email sales@anvailabs.com, and our team will help.";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.hostname === 'www.' + SITE) {
      url.hostname = SITE;
      return Response.redirect(url.toString(), 301);
    }
    if (LEGACY[url.pathname]) return Response.redirect(url.origin + LEGACY[url.pathname], 301);
    if (url.pathname.startsWith('/images/')) return Response.redirect(url.origin + '/', 301);
    const short = SHORT[url.pathname.toLowerCase().replace(/\/+$/, '')];
    if (short) return Response.redirect(url.origin + '/?src=' + short, 302);

    if (url.pathname.startsWith('/api/')) {
      try {
        return secure(await api(request, env, ctx, url), url.pathname, url.hostname);
      } catch (e) {
        console.error('api error', url.pathname, e && e.stack || e);
        return secure(json({ ok: false, error: 'server' }, 500), url.pathname, url.hostname);
      }
    }
    return secure(await env.ASSETS.fetch(request), url.pathname, url.hostname);
  },

  // Weekly clean-up: assistant questions and click counts are kept for 12 months (see the privacy page)
  async scheduled(event, env, ctx) {
    ctx.waitUntil(env.DB.batch([
      ...eventsTable(env),
      env.DB.prepare("DELETE FROM chat_logs WHERE created_at < datetime('now', '-365 days')"),
      env.DB.prepare("DELETE FROM events WHERE created_at < datetime('now', '-365 days')"),
    ]));
  },
};

// ---------------------------------------------------------------- API
async function api(request, env, ctx, url) {
  const path = url.pathname;
  if (path === '/api/health') return json({ ok: true });
  if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405);

  // Same-site requests only
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return json({ ok: false, error: 'origin' }, 403);

  const b = await readJson(request);
  if (!b) return json({ ok: false, error: 'bad' }, 400);
  const ipH = await ipHash(request, env);
  const cf = request.cf || {};

  if (path === '/api/contact') {
    if (b.website) return json({ ok: true });                       // honeypot: bots get a fake success
    const d = {
      need: NEEDS.includes(b.need) ? b.need : '', name: str(b.name, 120), company: str(b.company, 160),
      email: str(b.email, 200).toLowerCase(), phone: str(b.phone, 40), country: str(b.country, 60), role: str(b.role, 80),
      job: str(b.job, 500), heard: str(b.heard, 60), src: str(b.src, 60), page: str(b.page, 80),
    };
    if (!d.need || !d.name || !d.company || !EMAIL.test(d.email)) {
      console.warn('contact rejected: fields', ['need', 'name', 'company'].filter(k => !d[k]).concat(EMAIL.test(d.email) ? [] : ['email']).join(','));
      return json({ ok: false, error: 'fields' }, 400);
    }
    if (!(await turnstileOk(b.token, request, env))) return json({ ok: false, error: 'verify' }, 400);
    if (await recentCount(env, 'leads', ipH, 60) >= 8) return json({ ok: false, error: 'limit' }, 429);

    const id = crypto.randomUUID();
    await env.DB.prepare(
      `INSERT INTO leads (id, need, name, company, email, phone, country, role, job, heard, src, page, geo_country, geo_city, ip_hash, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(id, d.need, d.name, d.company, d.email, d.phone, d.country, d.role, d.job, d.heard, d.src, d.page,
      cf.country || '', cf.city || '', ipH, str(request.headers.get('User-Agent'), 200)).run();
    ctx.waitUntil(notify(env, 'lead', { id, ...d, location: [cf.city, cf.country].filter(Boolean).join(', ') }));
    return json({ ok: true });
  }

  if (path === '/api/subscribe') {
    if (b.website) return json({ ok: true });
    const email = str(b.email, 200).toLowerCase();
    if (!EMAIL.test(email)) return json({ ok: false, error: 'fields' }, 400);
    if (await recentCount(env, 'subscribers', ipH, 60) >= 10) return json({ ok: false, error: 'limit' }, 429);
    const r = await env.DB.prepare(
      'INSERT OR IGNORE INTO subscribers (email, page, src, ip_hash) VALUES (?, ?, ?, ?)'
    ).bind(email, str(b.page, 80), str(b.src, 60), ipH).run();
    if (r.meta && r.meta.changes) ctx.waitUntil(notify(env, 'subscriber', { email, page: str(b.page, 80), src: str(b.src, 60) }));
    return json({ ok: true });
  }

  // Clicks on phone, email, WhatsApp and demo buttons, and one 'land' per visit (no cookies)
  if (path === '/api/event') {
    const name = EVENTS.includes(b.name) ? b.name : '';
    if (!name) return json({ ok: false, error: 'bad' }, 400);
    const dayH = await ipHash(request, env, new Date().toISOString().slice(0, 10));
    const ua = request.headers.get('User-Agent') || '';
    const log = async () => {
      if (await recentCount(env, 'events', dayH, 10) >= 300) return;   // drop floods quietly; high because expo Wi-Fi and mobile networks share addresses
      await env.DB.prepare(
        'INSERT INTO events (name, target, page, src, referrer, device, geo_country, geo_city, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(name, str(b.target, 80), str(b.page, 80), str(b.src, 60), str(b.ref, 80),
        /Mobi|Android|iPhone|iPad/i.test(ua) ? 'mobile' : 'desktop', cf.country || '', cf.city || '', dayH).run();
    };
    try {
      await log();
    } catch (e) {
      if (!/no such table/i.test(String(e && e.message))) throw e;
      await env.DB.batch(eventsTable(env));                             // first event after deploy: create the table (migration 0002)
      console.warn('events table created from migration 0002');
      await log();
    }
    return json({ ok: true });
  }

  if (path === '/api/chat') {
    const msgs = cleanMessages(b.messages);
    if (!msgs) return json({ ok: false, error: 'bad' }, 400);
    if (await recentCount(env, 'chat_logs', ipH, 10) >= 20 || await recentCount(env, 'chat_logs', ipH, 1440) >= 80) {
      return json({ ok: false, error: 'limit', answer: LIMIT_MSG }, 429);
    }
    let answer = DOWN_MSG, model = 'none';
    try {
      ({ answer, model } = await askModel(env, msgs));
      if (!answer) answer = DOWN_MSG;
    } catch (e) {
      console.error('model error', e && e.message);
      model = 'error: ' + String(e && e.message || e).slice(0, 120);
    }
    await env.DB.prepare(
      'INSERT INTO chat_logs (id, session, page, question, answer, model, geo_country, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(crypto.randomUUID(), str(b.session, 64), str(b.page, 80), msgs[msgs.length - 1].content, answer, model, cf.country || '', ipH).run();
    return json({ ok: true, answer });
  }

  return json({ ok: false, error: 'not found' }, 404);
}

// ---------------------------------------------------------------- assistant
function cleanMessages(list) {
  if (!Array.isArray(list)) return null;
  let msgs = list.slice(-8).map(m => ({
    role: m && m.role === 'assistant' ? 'assistant' : 'user',
    content: str(m && m.content, m && m.role === 'assistant' ? 1500 : 500),
  })).filter(m => m.content);
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  // merge consecutive turns from the same side, so the model always sees user/assistant alternating
  msgs = msgs.reduce((a, m) => {
    if (a.length && a[a.length - 1].role === m.role) a[a.length - 1].content += '\n' + m.content; else a.push({ ...m });
    return a;
  }, []);
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return null;
  return msgs;
}

async function askModel(env, msgs) {
  if (env.MOCK_CHAT === '1') {
    return { answer: 'Test answer to: ' + msgs[msgs.length - 1].content.slice(0, 80), model: 'mock' };
  }
  if (env.ANTHROPIC_API_KEY) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.CHAT_MODEL || 'claude-haiku-5-5', max_tokens: 500, system: SYSTEM_PROMPT, messages: msgs }),
    });
    if (!r.ok) throw new Error('anthropic ' + r.status + ' ' + (await r.text()).slice(0, 200));
    const j = await r.json();
    const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n').trim();
    return { answer: text, model: j.model || env.CHAT_MODEL };
  }
  if (env.AI) {
    const out = await env.AI.run(env.WORKERS_AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...msgs], max_tokens: 500,
    });
    return { answer: String(out && out.response || '').trim(), model: 'workers-ai' };
  }
  throw new Error('no model configured');
}

// ---------------------------------------------------------------- helpers
async function turnstileOk(token, request, env) {
  if (!env.TURNSTILE_SECRET) {                                     // only skipped in local development
    if (env.DEV !== 'true') console.error('turnstile: TURNSTILE_SECRET is not set');
    return env.DEV === 'true';
  }
  if (!token) { console.warn('turnstile: browser sent no token'); return false; }
  const fd = new FormData();
  fd.append('secret', env.TURNSTILE_SECRET);
  fd.append('response', String(token).slice(0, 2048));
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) fd.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: fd });
  const j = await r.json().catch(() => ({}));
  // log why a check failed (never the token or the secret), so failures can be fixed from the Workers logs
  if (!j.success) console.warn('turnstile: rejected', JSON.stringify({ status: r.status, codes: j['error-codes'] || [], hostname: j.hostname || '', action: j.action || '' }));
  return !!j.success;
}

// Lead alerts: a Google Apps Script web app on the company Google account adds a row to the
// "AnvaiLabs website leads" sheet and emails sales@ (see ops/apps-script/Code.gs).
async function notify(env, type, data) {
  if (!env.LEAD_WEBHOOK_URL) return;
  try {
    await fetch(env.LEAD_WEBHOOK_URL, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: env.LEAD_WEBHOOK_SECRET || '', type, data }),
    });
  } catch (e) {
    console.error('notify failed', e && e.message);
  }
}

// Statements from migrations/0002_events.sql (all CREATE ... IF NOT EXISTS, so safe to run again)
function eventsTable(env) {
  return EVENTS_SQL.replace(/--[^\n]*/g, '').split(';').map(q => q.trim()).filter(Boolean).map(q => env.DB.prepare(q));
}

async function recentCount(env, table, ipH, minutes) {
  const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ip_hash = ? AND created_at > datetime('now', ?)`)
    .bind(ipH, `-${minutes} minutes`).first();
  return row ? row.n : 0;
}

async function ipHash(request, env, day = '') {
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + '|' + (env.HASH_SALT || 'anvailabs') + day));
  return [...new Uint8Array(digest)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
}

async function readJson(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > 20000) return null;
  try {
    const t = await request.text();
    if (t.length > 20000) return null;
    const j = JSON.parse(t);
    return j && typeof j === 'object' ? j : null;
  } catch (_) { return null; }
}

function str(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function secure(res, path, host) {
  const r = new Response(res.body, res);
  const h = r.headers;
  // Only anvailabs.com should appear in search results, not the workers.dev or preview copies
  if (host !== SITE) h.set('X-Robots-Tag', 'noindex');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  h.set('Strict-Transport-Security', 'max-age=31536000');
  h.set('X-Frame-Options', 'DENY');
  if ((h.get('content-type') || '').includes('text/html')) h.set('Content-Security-Policy', CSP);
  if (path.startsWith('/fonts/')) {
    h.set('Cache-Control', 'public, max-age=31536000, immutable');                    // font files never change; rename to update
  } else if (/^\/(img|assets)\//.test(path) || /\.(ico|png|svg|webp|jpg|mp4)$/.test(path)) {
    h.set('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=604800'); // 30 days
  }
  return r;
}
