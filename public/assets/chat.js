/* Ask Anvai: website assistant widget. Talks to /api/chat. No cookies; a random session id lives in sessionStorage. */
(() => {
  if (window.__anvaiChat) return; window.__anvaiChat = true;
  const WA = '917303341414';
  const SUGGEST = ['What does Factory OS do?', 'Can it work with our robots?', 'How does vision work?', 'How do I book a demo?'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const css = `
  .ac-btn{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:45;display:flex;align-items:center;gap:10px;
    min-height:52px;padding:0 20px 0 16px;border-radius:999px;border:1px solid rgba(46,212,237,.55);background:#0E1830;color:#F4F6FA;
    font:600 16px/1 var(--disp,Archivo,system-ui,sans-serif);cursor:pointer;box-shadow:0 12px 32px -10px rgba(0,0,0,.7),0 0 0 4px rgba(46,212,237,.08);
    transition:transform .2s,box-shadow .2s,opacity .2s}
  .ac-btn:hover{transform:translateY(-2px);box-shadow:0 16px 36px -10px rgba(0,0,0,.75),0 0 0 5px rgba(46,212,237,.14)}
  .ac-btn:focus-visible{outline:2px solid #2ED4ED;outline-offset:3px}
  .ac-btn svg{width:22px;height:22px;flex:none}
  .ac-btn.hide{opacity:0;pointer-events:none;transform:translateY(8px)}
  .ac-pan{position:fixed;z-index:80;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));width:min(400px,calc(100vw - 32px));
    height:min(620px,calc(100vh - 120px));display:flex;flex-direction:column;border-radius:20px;overflow:hidden;background:#0A1120;color:#F4F6FA;
    border:1px solid #22324D;box-shadow:0 30px 70px -20px rgba(0,0,0,.85);font:16px/1.5 var(--disp,Archivo,system-ui,sans-serif);
    opacity:0;transform:translateY(14px) scale(.98);pointer-events:none;transition:opacity .22s,transform .22s}
  .ac-pan.on{opacity:1;transform:none;pointer-events:auto}
  @media(max-width:640px){.ac-pan{inset:0;width:auto;height:auto;border-radius:0;border:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}}
  .ac-top{display:flex;align-items:center;gap:12px;padding:14px 14px 14px 18px;border-bottom:1px solid #1B2A44;background:#0E1830}
  .ac-top b{display:block;font-size:17px}.ac-top span{display:block;font-size:13px;color:#8F9CB2}
  .ac-dot{width:9px;height:9px;border-radius:50%;background:#22C55E;box-shadow:0 0 0 4px rgba(34,197,94,.15);flex:none}
  .ac-x{margin-left:auto;width:44px;height:44px;border-radius:12px;border:1px solid #22324D;background:transparent;color:#F4F6FA;font-size:22px;cursor:pointer}
  .ac-x:focus-visible,.ac-chip:focus-visible,.ac-send:focus-visible,.ac-act a:focus-visible{outline:2px solid #2ED4ED;outline-offset:2px}
  .ac-log{flex:1;overflow:auto;padding:18px 16px;display:flex;flex-direction:column;gap:12px;overscroll-behavior:contain}
  .ac-m{max-width:88%;padding:11px 14px;border-radius:16px;white-space:pre-wrap;word-wrap:break-word}
  .ac-m.a{align-self:flex-start;background:#142036;border:1px solid #1E2E4A;border-bottom-left-radius:6px}
  .ac-m.u{align-self:flex-end;background:#2ED4ED;color:#06202A;border-bottom-right-radius:6px}
  .ac-m a{color:#2ED4ED}.ac-m.u a{color:#06202A}
  .ac-typing{display:inline-flex;gap:5px}.ac-typing i{width:7px;height:7px;border-radius:50%;background:#8F9CB2;animation:acb 1s infinite ease-in-out}
  .ac-typing i:nth-child(2){animation-delay:.15s}.ac-typing i:nth-child(3){animation-delay:.3s}
  @keyframes acb{0%,80%,100%{opacity:.3;transform:none}40%{opacity:1;transform:translateY(-3px)}}
  .ac-chips{display:flex;flex-wrap:wrap;gap:8px}
  .ac-chip{min-height:40px;padding:8px 14px;border-radius:999px;border:1px solid #2B3D5C;background:transparent;color:#F4F6FA;font:inherit;font-size:14px;cursor:pointer;text-align:left}
  .ac-chip:hover{border-color:#2ED4ED}
  .ac-act{display:flex;gap:8px;flex-wrap:wrap}
  .ac-act a{display:inline-flex;align-items:center;min-height:40px;padding:8px 14px;border-radius:999px;font-size:14px;font-weight:600;text-decoration:none}
  .ac-act .wa{background:#22C55E;color:#04210F}.ac-act .demo{border:1px solid #2ED4ED;color:#2ED4ED}
  .ac-form{display:flex;gap:8px;padding:12px;border-top:1px solid #1B2A44;background:#0E1830}
  .ac-in{flex:1;resize:none;min-height:48px;max-height:120px;padding:12px 14px;border-radius:14px;border:1px solid #2B3D5C;background:#0A1120;color:#F4F6FA;font:inherit;font-size:16px}
  .ac-in:focus{outline:none;border-color:#2ED4ED;box-shadow:0 0 0 3px rgba(46,212,237,.2)}
  .ac-send{width:48px;min-height:48px;border-radius:14px;border:0;background:#2ED4ED;color:#06202A;cursor:pointer;display:grid;place-items:center}
  .ac-send:disabled{opacity:.5;cursor:default}
  .ac-note{padding:0 14px 10px;background:#0E1830;font-size:12px;color:#8F9CB2}
  @media(prefers-reduced-motion:reduce){.ac-btn,.ac-pan{transition:none}.ac-typing i{animation:none}}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const ico = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h.01M12 10h.01M16 10h.01" stroke-width="2.6"/></svg>';
  const btn = document.createElement('button');
  btn.className = 'ac-btn'; btn.type = 'button'; btn.setAttribute('aria-haspopup', 'dialog'); btn.innerHTML = ico + '<span>Ask Anvai</span>';
  const pan = document.createElement('div');
  pan.className = 'ac-pan'; pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-modal', 'false'); pan.setAttribute('aria-label', 'Ask Anvai assistant');
  pan.innerHTML = `
    <div class="ac-top"><span class="ac-dot" aria-hidden="true"></span><div><b>Ask Anvai</b><span>Answers about our products</span></div>
      <button class="ac-x" type="button" aria-label="Close">×</button></div>
    <div class="ac-log" aria-live="polite"></div>
    <form class="ac-form"><label class="hp" style="position:absolute;left:-10000px" for="ac-in">Your question</label>
      <textarea class="ac-in" id="ac-in" rows="1" maxlength="500" placeholder="Ask about our products"></textarea>
      <button class="ac-send" type="submit" aria-label="Send"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>
    <div class="ac-note">AI answers from our product facts. They can be wrong, so our team confirms details. Questions are saved to improve this site; please don't share personal details.</div>`;
  document.body.append(btn, pan);

  const log = pan.querySelector('.ac-log'), form = pan.querySelector('.ac-form'), input = pan.querySelector('.ac-in'), send = pan.querySelector('.ac-send');
  const history = [];
  let session = '', busy = false, started = false;
  try { session = sessionStorage.getItem('anvai_chat') || ''; if (!session) { session = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)); sessionStorage.setItem('anvai_chat', session); } } catch (_) { session = String(Math.random()).slice(2); }

  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const linkify = s => esc(s)
    .replace(/(^|[\s(])(\/(?:contact|partners|factory-os|studio|analytics|about|privacy)(?:#[a-z]+)?)/g, '$1<a href="$2">$2</a>')
    .replace(/\b(sales@anvailabs\.com)\b/g, '<a href="mailto:$1">$1</a>')
    .replace(/(\+91[\s-]?73033[\s-]?41414)/g, '<a href="https://wa.me/' + WA + '" target="_blank" rel="noopener">$1</a>');
  const scroll = () => log.scrollTo({ top: log.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  const bubble = (who, text) => { const m = document.createElement('div'); m.className = 'ac-m ' + who; m.innerHTML = linkify(text); log.appendChild(m); scroll(); return m; };

  function actions(q) {
    const a = document.createElement('div'); a.className = 'ac-act';
    const txt = encodeURIComponent('Hi AnvaiLabs, I was asking on your website: ' + q);
    a.innerHTML = `<a class="wa" href="https://wa.me/${WA}?text=${txt}" target="_blank" rel="noopener">WhatsApp our team</a><a class="demo" href="/contact#demo">Book a demo</a>`;
    log.appendChild(a); scroll();
  }

  function intro() {
    if (started) return; started = true;
    bubble('a', 'Hi. I can answer questions about Anvai Studio, Factory OS and Analytics. For anything specific to your cell, our team is on WhatsApp.');
    const c = document.createElement('div'); c.className = 'ac-chips';
    SUGGEST.forEach(q => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ac-chip'; b.textContent = q; b.onclick = () => { c.remove(); ask(q); }; c.appendChild(b); });
    log.appendChild(c);
  }

  async function ask(q) {
    q = q.trim().slice(0, 500); if (!q || busy) return;
    busy = true; send.disabled = true;
    const chips = log.querySelector('.ac-chips'); if (chips) chips.remove();
    bubble('u', q); history.push({ role: 'user', content: q });
    const t = document.createElement('div'); t.className = 'ac-m a'; t.innerHTML = '<span class="ac-typing" aria-label="Typing"><i></i><i></i><i></i></span>'; log.appendChild(t); scroll();
    let answer = '';
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session, page: location.pathname, messages: history.slice(-8) }) });
      const j = await r.json().catch(() => ({}));
      answer = (j && j.answer) || '';
    } catch (_) {}
    t.remove();
    if (!answer) answer = "I can't answer right now. Please WhatsApp us on +91 73033 41414 or email sales@anvailabs.com.";
    bubble('a', answer); history.push({ role: 'assistant', content: answer });
    if (history.filter(m => m.role === 'user').length === 1 || /demo|price|cost|licen|partner|quote|buy/i.test(q)) actions(q);
    busy = false; send.disabled = false; input.focus();
  }

  const open = () => { pan.classList.add('on'); btn.classList.add('hide'); btn.setAttribute('aria-expanded', 'true'); intro(); setTimeout(() => input.focus(), reduce ? 0 : 200); };
  const close = () => { pan.classList.remove('on'); btn.classList.remove('hide'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); };
  btn.addEventListener('click', open);
  pan.querySelector('.ac-x').addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape' && pan.classList.contains('on')) close(); });
  form.addEventListener('submit', e => { e.preventDefault(); const q = input.value; input.value = ''; input.style.height = ''; ask(q); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; });
})();
