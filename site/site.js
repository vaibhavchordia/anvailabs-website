{
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const main = $('main');

/* reveal on scroll */
const RV = '.card,.shot,.steps li,.feat,.cell,.sst,.letters div,.cta,.trio a,.cmp,.dash,.vt,.alert,.form,.reach .card,h2,.lead,.points,.seg,.grid4>*,.row4>*,.faq details';
if (!reduce) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  $$(RV, main).forEach(el => {
    if (el.closest('.hero-head') || el.closest('.hv .copy') || el.closest('.sv')) return;
    el.classList.add('rv');
    const sib = el.parentElement ? [...el.parentElement.children].filter(c => c.matches(RV)) : [];
    el.style.setProperty('--d', Math.min(sib.indexOf(el), 5) * 0.08 + 's');
    io.observe(el);
  });
  const h = $('h1', main);
  if (h) {
    h.classList.add('sw');
    const words = h.textContent.trim().split(/\s+/);
    h.textContent = '';
    words.forEach((w, i) => { const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i); s.textContent = w; h.append(s, ' '); });
  }
}

/* menu closes on navigation */
const menu = $('#menu');
if (menu) $$('a', menu).forEach(a => a.addEventListener('click', () => { menu.open = false; }));

/* scroll: progress bar, header, hero depth, scroll story */
const pbar = $('#pbar'), top = $('.top'), vp = $('#vp');
const sx = $('#sx'), ssts = $$('.sst'), scr = $$('.screens img'), trk = $$('#trk span'), sprog = $('#sprog'), dots = $$('#sdots button');
let ticking = false, act = -1;
const setAct = i => {
  if (i === act) return; act = i;
  ssts.forEach((el, k) => el.classList.toggle('on', k === i));
  scr.forEach((el, k) => el.classList.toggle('on', k === i));
  trk.forEach((el, k) => el.classList.toggle('on', k === i));
  dots.forEach((el, k) => el.classList.toggle('on', k === i));
};
const onScroll = () => {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const y = scrollY, H = document.documentElement.scrollHeight - innerHeight;
    if (pbar) pbar.style.transform = `scaleX(${H > 0 ? y / H : 0})`;
    if (top) top.classList.toggle('sc', y > 8);
    if (vp && !reduce) vp.style.setProperty('--p', Math.min(1, y / 520).toFixed(3));
    if (ssts.length && innerWidth > 980) {
      const mid = innerHeight / 2; let best = 0, bd = 1e9;
      ssts.forEach((el, k) => { const r = el.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = k; } });
      setAct(best);
      const r0 = ssts[0].getBoundingClientRect(), r2 = ssts[ssts.length - 1].getBoundingClientRect();
      const t = (mid - (r0.top + r0.height / 2)) / Math.max(1, (r2.top + r2.height / 2) - (r0.top + r0.height / 2));
      if (sprog) sprog.style.transform = `scaleX(${Math.min(1, Math.max(0, t)).toFixed(3)})`;
    }
  });
};
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();
if (sx) {
  sx.addEventListener('scroll', () => {
    if (innerWidth > 980) return;
    const c = sx.scrollLeft + sx.clientWidth / 2; let best = 0, bd = 1e9;
    ssts.forEach((el, k) => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - c); if (d < bd) { bd = d; best = k; } });
    setAct(best);
  }, { passive: true });
  dots.forEach((b, k) => b.addEventListener('click', () => ssts[k].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', inline: 'center', block: 'nearest' })));
}

/* hero tilt and card spotlight (mouse only) */
const vps = $('#vps');
if (vps && vp && fine && !reduce) {
  vps.addEventListener('pointermove', e => {
    const r = vps.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, yy = (e.clientY - r.top) / r.height - .5;
    vp.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg'); vp.style.setProperty('--rx', (-yy * 5).toFixed(2) + 'deg');
  });
  vps.addEventListener('pointerleave', () => { vp.style.setProperty('--ry', '0deg'); vp.style.setProperty('--rx', '0deg'); });
}
if (fine) document.addEventListener('pointermove', e => {
  const c = e.target.closest('.card,.trio a'); if (!c) return;
  const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
});

/* hero readouts */
const rc = $('#rc'), rp = $('#rp'), st = $$('.stages span');
if (rc && !reduce) { let k = 0; setInterval(() => {
  k++;
  rc.textContent = (11.2 + Math.sin(k / 2.3) * .35).toFixed(1) + ' s';
  rp.textContent = (98.4 + Math.abs(Math.sin(k / 5)) * .5).toFixed(1) + '%';
  st.forEach((s, i) => s.classList.toggle('on', i === Math.floor(k / 3) % 3));
}, 1000); }
const hv = $('#hv'); if (reduce && hv) { hv.removeAttribute('autoplay'); hv.pause(); }

/* section videos: load and play only while on screen (and never with reduced motion) */
const lv = $$('video[data-lazy]');
if (lv.length && !reduce && 'IntersectionObserver' in window) {
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (v.dataset.full) return;
    if (e.isIntersecting) { if (!v.getAttribute('src')) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
  }), { rootMargin: '200px 0px' });
  lv.forEach(v => vio.observe(v));
}
/* 'Watch the full run': swap the silent loop for the full video, with sound and controls */
$$('[data-full]').forEach(btn => btn.addEventListener('click', () => {
  const v = document.getElementById(btn.dataset.for); if (!v) return;
  v.dataset.full = '1'; v.loop = false; v.muted = false; v.controls = true; v.src = btn.dataset.full;
  v.play().catch(() => {}); $$(`[data-for="${btn.dataset.for}"]`).forEach(b => { b.hidden = true; });
}));

/* problem: Today / With Anvai */
const seg = $('#seg'), cells = $('#cells'), segcap = $('#segcap');
if (seg && cells) {
  let touched = false;
  const mode = m => {
    cells.dataset.mode = m; seg.classList.toggle('an', m === 'anvai'); if (segcap) segcap.classList.toggle('an', m === 'anvai');
    $$('button', seg).forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  };
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { touched = true; mode(b.dataset.mode); } });
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting && !reduce) { o.disconnect(); setTimeout(() => { if (!touched) mode('anvai'); }, 2600); } }), { threshold: .5 }).observe(cells);
}

/* Factory OS: vision tabs */
const vt = $('#vt');
if (vt) {
  const vtb = $$('.vtabs button', vt), vti = $$('.vimgs img', vt), vcap = $('#vcap');
  const caps = ['Calibrate one camera to every robot.', 'Teach one object. It finds the rest.', 'Every part checked before it moves.'];
  let vi = 0, vtT = null;
  const vset = i => {
    vi = i;
    vtb.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); const ii = $('i', b); ii.style.animation = 'none'; void ii.offsetWidth; ii.style.animation = ''; });
    vti.forEach((m, k) => m.classList.toggle('on', k === i));
    vcap.textContent = caps[i];
  };
  const hold = () => { vt.classList.add('held'); clearInterval(vtT); };
  if (!reduce) vtT = setInterval(() => vset((vi + 1) % 3), 4500);
  vtb.forEach((b, k) => b.addEventListener('click', () => { hold(); vset(k); }));
  let tx0 = null; const vim = $('.vimgs', vt);
  vim.addEventListener('touchstart', e => tx0 = e.touches[0].clientX, { passive: true });
  vim.addEventListener('touchend', e => { if (tx0 === null) return; const dx = e.changedTouches[0].clientX - tx0; tx0 = null; if (Math.abs(dx) > 40) { hold(); vset((vi + (dx < 0 ? 1 : 2)) % 3); } });
}

/* Studio: compare slider */
const cmp = $('#cmp'), cmpr = $('#cmpr');
if (cmp && cmpr) {
  const setX = v => { v = Math.max(0, Math.min(100, v)); cmp.style.setProperty('--x', v + '%'); cmpr.value = v; };
  const move = e => { const r = cmp.getBoundingClientRect(); setX((e.clientX - r.left) / r.width * 100); };
  let drag = false, sx0 = 0, sy0 = 0, decided = false;
  cmp.addEventListener('pointerdown', e => { drag = true; decided = e.pointerType === 'mouse'; sx0 = e.clientX; sy0 = e.clientY; if (decided) { cmp.setPointerCapture(e.pointerId); move(e); } });
  cmp.addEventListener('pointermove', e => {
    if (!drag) return;
    if (!decided) { const dx = Math.abs(e.clientX - sx0), dy = Math.abs(e.clientY - sy0); if (dx < 6 && dy < 6) return; if (dy > dx) { drag = false; return; } decided = true; cmp.setPointerCapture(e.pointerId); }
    move(e);
  });
  ['pointerup', 'pointercancel'].forEach(t => cmp.addEventListener(t, e => { if (drag && !decided && e.type === 'pointerup') move(e); drag = false; }));
  cmp.addEventListener('click', () => cmpr.focus({ preventScroll: true }));
  cmpr.addEventListener('input', () => setX(+cmpr.value));
  new IntersectionObserver((es, o) => es.forEach(e => {
    if (!e.isIntersecting || reduce) return; o.disconnect();
    const t0 = performance.now();
    const step = t => { const u = Math.min(1, (t - t0) / 2200); setX(50 + Math.sin(u * Math.PI * 2) * 22 * (1 - u)); if (u < 1 && !drag) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: .5 }).observe(cmp);
}

/* Analytics: live dashboard (example data) */
const dg = $('#dg');
if (dg) {
  const CELLS = [['Cell 01', 'Tube sorting', 12.4], ['Cell 02', 'Bin picking', 9.8], ['Cell 03', 'Machine loading', 13.3], ['Cell 04', 'Inspection', 6.1], ['Cell 05', 'Pick and place', 4.7], ['Cell 06', 'Kitting', 18.2]];
  const dalist = $('#dalist'), ddet = $('#ddet'), k2 = $('#k2');
  let D = null, dT = null, sel = 2;
  const n0 = () => (Math.random() - .5) * 2;
  const fresh = () => ({ t: 0, alerted: false, v: CELLS.map(([, , b]) => Array.from({ length: 40 }, () => b * (1 + .022 * n0()))) });
  dg.innerHTML = CELLS.map(([nm, job], i) => `<button type="button" class="tile" data-i="${i}"><span class="tn">${nm}<span class="st">Running</span></span><span class="tj">${job}</span><svg viewBox="0 0 100 32" preserveAspectRatio="none"><polyline/></svg><span class="tv"></span></button>`).join('');
  const tiles = $$('.tile', dg);
  const pts = (arr, lo, hi, w, h) => arr.map((v, i) => `${(i / (arr.length - 1) * w).toFixed(1)},${(h - (v - lo) / (hi - lo) * h).toFixed(1)}`).join(' ');
  const draw = () => {
    let sum = 0;
    CELLS.forEach(([nm, job, b], i) => {
      const a = D.v[i], last = a[a.length - 1]; sum += last;
      const slow = last > b * 1.07;
      tiles[i].classList.toggle('slow', slow); tiles[i].classList.toggle('sel', i === sel);
      $('.st', tiles[i]).textContent = slow ? 'Slow' : 'Running';
      $('polyline', tiles[i]).setAttribute('points', pts(a, b * .9, b * 1.2, 100, 32));
      $('.tv', tiles[i]).textContent = last.toFixed(1) + ' s';
    });
    k2.textContent = (sum / CELLS.length).toFixed(1) + ' s'; k2.classList.toggle('amb', D.alerted);
    const [nm, job, b] = CELLS[sel], a = D.v[sel], last = a[a.length - 1], slow = last > b * 1.07;
    const tgt = (32 - (b - b * .9) / (b * .3) * 32).toFixed(1);
    ddet.innerHTML = `<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>${nm} · ${job}</b><span class="big" style="color:${slow ? 'var(--amber)' : 'var(--text)'}">${last.toFixed(1)} s</span></div><svg viewBox="0 0 100 32" preserveAspectRatio="none"><line x1="0" x2="100" y1="${tgt}" y2="${tgt}" stroke="#8F9CB2" stroke-dasharray="2 2" vector-effect="non-scaling-stroke"/><polyline points="${pts(a, b * .9, b * 1.2, 100, 32)}" fill="none" stroke="${slow ? '#F5B400' : '#2ED4ED'}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><span class="empty">Cycle time, last 40 cycles. Dashed line: target ${b.toFixed(1)} s.</span>`;
  };
  const tick = () => {
    D.t++;
    CELLS.forEach(([, , b], i) => { let v = b * (1 + .022 * n0()); if (i === 2 && D.t > 8) v *= 1 + Math.min(.13, (D.t - 8) * .012); D.v[i].push(v); D.v[i].shift(); });
    if (!D.alerted && D.v[2][39] > CELLS[2][2] * 1.07) {
      D.alerted = true; sel = 2;
      const now = new Date(), hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      dalist.innerHTML = `<div class="al"><b>Cell 03 · cycle time up 12%</b><small>Machine loading · ${hm}</small><div class="ch">${['Dashboard', 'Email', 'SMS', 'WhatsApp'].map((c, j) => `<span style="animation-delay:${.25 + j * .22}s">✓ ${c}</span>`).join('')}</div></div>`;
    }
    draw();
  };
  const start = () => { D = fresh(); sel = 2; dalist.innerHTML = '<p class="empty">All cells within target</p>'; draw(); clearInterval(dT); if (!reduce) dT = setInterval(tick, 650); else for (let j = 0; j < 30; j++) tick(); };
  tiles.forEach((b, i) => b.addEventListener('click', () => { sel = i; draw(); }));
  $('#dreset').addEventListener('click', start);
  start();
}

/* contact form: preselect from the link (#demo, #partner, #studio); no backend in this preview */
const f = $('#cf');
if (f) {
  const need = $('#f-need'), done = $('#done'), sum = $('#sum');
  const pre = () => { const h = location.hash.slice(1); if (['demo', 'partner', 'studio', 'other'].includes(h)) need.value = h; };
  pre(); addEventListener('hashchange', pre);
  const err = (el, msg) => { const w = el.closest('.fld'); w.classList.toggle('bad', !!msg); $('.err', w).textContent = msg || ''; };
  ['input', 'change'].forEach(t => f.addEventListener(t, e => { if (e.target.closest('.fld')) err(e.target, ''); }));
  f.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true, first = null;
    for (const [id, m] of [['f-name', 'Enter your name'], ['f-co', 'Enter your company'], ['f-email', 'Enter your email'], ['f-need', 'Choose what you need']]) { const el = $('#' + id); if (!el.value.trim()) { err(el, m); ok = false; first = first || el; } }
    const em = $('#f-email');
    if (em.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value.trim())) { err(em, 'Check the email address'); ok = false; first = first || em; }
    if (!ok) { first.focus(); done.classList.remove('on'); return; }
    const v = id => $('#' + id).value.trim(), needTxt = need.options[need.selectedIndex].text;
    const lines = [`Need: ${needTxt}`, `Name: ${v('f-name')}`, `Company: ${v('f-co')}`, `Email: ${v('f-email')}`];
    if (v('f-phone')) lines.push(`Phone: ${v('f-phone')}`);
    if (v('f-country')) lines.push(`Country: ${v('f-country')}`);
    if (v('f-role')) lines.push(`You are: ${v('f-role')}`);
    if (v('f-job')) lines.push(`Job or use case: ${v('f-job')}`);
    if (v('f-heard')) lines.push(`Heard about us: ${v('f-heard')}`);
    sum.textContent = lines.join('\n');
    $('#mail').href = 'mailto:sales@anvailabs.com?subject=' + encodeURIComponent(needTxt + ' – ' + v('f-co')) + '&body=' + encodeURIComponent(sum.textContent);
    const show = () => { done.classList.add('on'); done.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' }); };
    if (!window.ANVAI_LIVE) { show(); return; }
    /* live site: send to /api/contact; if that fails, fall back to copy-and-email so no enquiry is lost */
    const btn = $('button[type="submit"]', f), label = btn.textContent;
    const fail = (h, p) => { $('#done-h').textContent = h; $('#done-p').textContent = p; sum.hidden = false; $('#done-alt').hidden = false; show(); };
    const tokenEl = $('[name="cf-turnstile-response"]', f);
    btn.disabled = true; btn.textContent = 'Sending…';
    fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      name: v('f-name'), company: v('f-co'), email: v('f-email'), phone: v('f-phone'), country: v('f-country'), role: v('f-role'),
      need: need.value, job: v('f-job'), heard: v('f-heard'), website: $('#f-web') ? $('#f-web').value : '',
      src: srcTag(), page: location.pathname, token: tokenEl ? tokenEl.value : '' }) })
      .then(r => r.json().catch(() => ({})).then(j => ({ ok: r.ok && j.ok, j })))
      .then(({ ok, j }) => {
        if (ok) {
          $('#done-h').textContent = "Thanks. We've got your request."; $('#done-p').textContent = "We'll get in touch. For anything urgent, WhatsApp or call +91 73033 41414.";
          sum.hidden = true; $('#done-alt').hidden = true; show(); f.querySelectorAll('input:not([type=hidden]),select').forEach(el => { if (el.id !== 'f-need') el.value = ''; });
        } else if (j && j.error === 'verify') {
          fail('Please complete the check above the Send button.', 'Then send again. Or copy your enquiry and email it to sales@anvailabs.com.');
        } else {
          fail("We couldn't send this just now.", 'Copy your enquiry and email it to sales@anvailabs.com, or WhatsApp +91 73033 41414.');
        }
      })
      .catch(() => fail("We couldn't send this just now.", 'Copy your enquiry and email it to sales@anvailabs.com, or WhatsApp +91 73033 41414.'))
      .finally(() => { btn.disabled = false; btn.textContent = label; try { window.turnstile && window.turnstile.reset(); } catch (_) {} });
  });
  $('#copy').addEventListener('click', async e => { try { await navigator.clipboard.writeText(sum.textContent); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Select the text above to copy'; } });
}

/* where the visitor came from (?src= or utm_source on the landing page), kept for this visit */
function srcTag() {
  try {
    const q = new URLSearchParams(location.search), t = q.get('src') || q.get('utm_source');
    if (t) sessionStorage.setItem('anvai_src', t.slice(0, 60));
    return sessionStorage.getItem('anvai_src') || '';
  } catch (_) { return ''; }
}
srcTag();

/* clicks on phone, email, WhatsApp and demo buttons, and one 'land' per visit, counted on our own server without cookies */
function track(name, target, ref) {
  if (!window.ANVAI_LIVE) return;
  try {
    const body = JSON.stringify({ name, target: target || '', page: location.pathname, src: srcTag(), ref: ref || '' });
    if (!(navigator.sendBeacon && navigator.sendBeacon('/api/event', body)))
      fetch('/api/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch (_) {}
}
try {
  if (!sessionStorage.getItem('anvai_land')) {
    sessionStorage.setItem('anvai_land', '1');
    let ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (_) {}
    track('land', '', ref === location.hostname ? '' : ref);
  }
} catch (_) {}
track('view');
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a) return;
  const h = a.getAttribute('href'), where = a.closest('footer') ? 'footer' : 'page';
  const t = (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50);
  if (h.startsWith('tel:')) track('call', where);
  else if (h.startsWith('mailto:')) track('email', where);
  else if (h.includes('wa.me/')) track('whatsapp', where);
  else if (a.classList.contains('btn') && h.startsWith('/contact')) track('cta', (h.split('#')[1] || 'contact') + ': ' + t);
}, true);
const cform = $('#cf');
if (cform) cform.addEventListener('focusin', () => track('form_start', location.hash.slice(1)), { once: true });

/* footer: email updates */
const sub = $('#sub');
if (sub) sub.addEventListener('submit', e => {
  e.preventDefault();
  const i = $('#s-email'), m = $('#submsg'), ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.value.trim());
  m.classList.toggle('bad', !ok);
  if (!ok) { m.textContent = 'Check the email address.'; return; }
  if (!window.ANVAI_LIVE) { m.textContent = 'Sign-ups open when the live site launches. Until then, write to sales@anvailabs.com.'; return; }
  const hp = $('input[name="website"]', sub);
  m.textContent = 'Signing you up…';
  fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: i.value.trim(), website: hp ? hp.value : '', page: location.pathname, src: srcTag() }) })
    .then(r => r.json().catch(() => ({})).then(j => r.ok && j.ok))
    .then(ok => { m.classList.toggle('bad', !ok); m.textContent = ok ? "Thanks. You're on the list." : "We couldn't sign you up just now. Write to sales@anvailabs.com."; if (ok) i.value = ''; })
    .catch(() => { m.classList.add('bad'); m.textContent = "We couldn't sign you up just now. Write to sales@anvailabs.com."; });
});
}