"""Build anvailabs.com as eight static pages from the one-file preview (src.html).
Each page gets its own title, description, canonical URL, share image and structured data."""
import re, json, html, os, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
TARGET = os.environ.get('TARGET', 'prod')        # prod = live site (../public); preview = claude.ai artifact (this folder)
PROD = TARGET == 'prod'
OUT = os.path.join(HERE, '..', 'public') if PROD else HERE
SITEKEY = os.environ.get('TURNSTILE_SITEKEY', '0x4AAAAAAGcb9SphWR9Q1d7C')   # Turnstile site key (public); widget "anvailabs.com forms"
WA_TOKEN = os.environ.get('WA_TOKEN', '')        # Cloudflare Web Analytics token (empty = no beacon)
CHAT = os.environ.get('CHAT', '0') == '1'        # Ask Anvai widget: off for launch, on in a later release
SRC = open(os.path.join(HERE, 'src.html')).read()
BASE = 'https://anvailabs.com'
TODAY = datetime.date.today().isoformat()
PRIVACY_UPDATED = '8 December 2026'   # date of the last real change to the privacy text; change it only when the text changes

css = SRC[SRC.index('<style>') + 7: SRC.index('</style>')]
css = css.replace('[data-page]{display:none}\n[data-page].on{display:block;animation:fade .45s ease}', 'main{display:block;animation:fade .45s ease}')
css = css.replace('@media(prefers-reduced-motion:reduce)', r'''
/* FAQ */
.faq{display:grid;gap:10px}
.faq details{border-radius:14px;border:1px solid var(--line);background:rgba(20,32,54,.6);padding:0 18px;transition:border-color .25s}
.faq details[open]{border-color:rgba(46,212,237,.45)}
.light .faq details{background:#fff;border-color:#dbe2ec}
.light .faq details[open]{border-color:var(--deep)}
.faq summary{min-height:58px;display:flex;align-items:center;justify-content:space-between;gap:16px;cursor:pointer;font-weight:600;font-size:17px;list-style:none;padding:12px 0}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:"+";flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font:400 22px/1 var(--disp);color:var(--cyan);background:rgba(46,212,237,.1);transition:transform .25s}
.light .faq summary::after{color:var(--deep);background:rgba(14,116,144,.1)}
.faq details[open] summary::after{transform:rotate(45deg)}
.faq details p{padding:0 0 18px;margin:0;color:var(--slate);max-width:66ch}
.light .faq details p{color:#4b5a73}
.faq details[open] p{animation:fade .35s ease}
/* footer updates */
.sub{display:grid;gap:10px;margin-top:22px;max-width:420px}
.sub label{font-weight:600;font-size:15px}
.sub div{display:flex;gap:8px}
.sub input{flex:1;min-height:48px;padding:12px 14px;border-radius:12px;border:1px solid #2b3d5c;background:#0b1424;color:var(--text);font:16px/1.3 var(--disp)}
.sub input:focus{border-color:var(--cyan);outline:none;box-shadow:0 0 0 3px rgba(46,212,237,.2)}
.sub .btn{min-height:48px}
.sub-msg{font-size:14px;color:var(--slate);min-height:1em}
.sub-msg.bad{color:#ff8a8a}
@media(max-width:420px){.sub div{flex-direction:column}}
[hidden]{display:none!important}
.hp{position:absolute!important;left:-10000px;width:1px;height:1px;overflow:hidden}
.cf-turnstile{min-height:65px}
@media(prefers-reduced-motion:reduce)''', 1)

head_fonts = SRC[SRC.index('<link rel="preconnect" href="https://fonts.googleapis.com">'): SRC.index('<style>')]
if PROD:
    # Fonts served from our own domain: no render-blocking request to Google, nothing shared with a third party
    head_fonts = '<link rel="preload" href="/fonts/archivo-wdth.woff2" as="font" type="font/woff2" crossorigin>\n'
    css = ('@font-face{font-family:"Archivo";src:url(/fonts/archivo-wdth.woff2) format("woff2");font-weight:100 900;'
           'font-stretch:62% 125%;font-style:normal;font-display:swap}\n'
           '@font-face{font-family:"JetBrains Mono";src:url(/fonts/jetbrains-mono-400.woff2) format("woff2");'
           'font-weight:400;font-style:normal;font-display:swap}\n'
           '@font-face{font-family:"JetBrains Mono";src:url(/fonts/jetbrains-mono-500.woff2) format("woff2");'
           'font-weight:500;font-style:normal;font-display:swap}\n') + css
favicon = re.search(r'<link rel="icon"[^>]+>', SRC).group(0)
sprite = SRC[SRC.index('<svg width="0" height="0"'): SRC.index('<header class="top">')]
header = SRC[SRC.index('<header class="top">'): SRC.index('</header>') + 9]
footer = SRC[SRC.index('<footer>'): SRC.index('</footer>') + 9]
mains = {m.group(1): m.group(3) for m in re.finditer(r'<main data-page="([^"]+)" data-title="([^"]+)">(.*?)</main>', SRC, re.S)}

FILE = {'home': 'index.html', 'factory-os': 'factory-os.html', 'analytics': 'analytics.html', 'studio': 'studio.html',
        'partners': 'partners.html', 'about': 'about.html', 'contact': 'contact.html', 'privacy': 'privacy.html'}
PATH = {'home': '/', 'factory-os': '/factory-os', 'analytics': '/analytics', 'studio': '/studio', 'partners': '/partners',
        'about': '/about', 'contact': '/contact', 'privacy': '/privacy'}


def link(k):
    return PATH[k] if PROD else FILE[k]


def relink(s):
    s = re.sub(r'href="#contact" data-need="(\w+)"', lambda m: f'href="{link("contact")}#{m.group(1)}"', s)
    for k in FILE:
        s = s.replace(f'href="#{k}"', f'href="{link(k)}"')
    return s


# ---------------------------------------------------------------- page facts
META = {
    'home': ("AnvaiLabs | Physical AI platform for robot cells",
             "Physical AI platform for robot cells, with vision built in. Plan in simulation, deploy with little or no code, and measure every cell in one view."),
    'factory-os': ("Robot programming with little or no code | Anvai Factory OS",
                   "Deploy robot cells with little or no code. Describe the job in plain words, add machine vision and bin picking, and run on real robots."),
    'analytics': ("Robot cell monitoring and alerts | Anvai Analytics",
                  "Monitor every robot cell in one view. Live alerts on cycle time, errors and stops, inspection pass and fail rates, on site or in the cloud."),
    'studio': ("Robot cell simulation software | Anvai Studio",
               "Simulate a robot cell before you build it. Load CAD and robot files, check paths, reach and collisions, and get a cycle time estimate."),
    'partners': ("Partner program for robot system integrators | AnvaiLabs",
                 "For system integrators and technology partners: deploy robot cells faster on Anvai Factory OS, with our team's support through commissioning."),
    'about': ("About AnvaiLabs | Robot cell software from Noida, India",
              "AnvaiLabs builds Anvai, a Physical AI platform for robot cells, with vision built in. Founded in 2025 in Noida, India."),
    'contact': ("Contact AnvaiLabs | Book a robot cell demo",
                "Book a demo, become a partner or ask about Anvai Studio. Email sales@anvailabs.com or call +91 73033 41414."),
    'privacy': ("Privacy | AnvaiLabs", "How AnvaiLabs uses the details you share through this website."),
}

# Share images (WhatsApp, LinkedIn, X previews). Product cards are made by site/og.py.
OG = {
    'home': ('og.jpg', 'AnvaiLabs: Plan, deploy and measure robot cells on one platform. Vision built in.'),
    'studio': ('og-studio.jpg', 'Anvai Studio, robot cell simulation: Simulate before you build.'),
    'factory-os': ('og-factory-os.jpg', 'Anvai Factory OS, robot cell deployment: Many robots. One platform.'),
    'analytics': ('og-analytics.jpg', 'Anvai Analytics, robot cell monitoring: Every cell. One view.'),
}

FAQ = {
    'factory-os': ("light", [
        ("Where does Factory OS run?", "On a computer at your factory or in your own cloud, whichever you need."),
        ("How is Factory OS licensed?", "Factory OS is licensed software. We scope the licence to your requirement, so book a demo and we'll work it out with you."),
        ("Who sets up the cell?", "Your cell is planned in Anvai Studio. Our team does this with you during onboarding. Studio access for your own team is available on request."),
        ("Do we need to write code?", "Little or no code. You describe the job in plain words, the assistant plans the workflow, and you review and adjust it."),
        ("Can you connect our hardware?", "Tell us which robots, cameras and grippers are in your cell and we'll confirm. We also connect technology partners' hardware to Factory OS."),
        ("How does it work with our other software?", "Through an API and connections to your other software."),
        ("What about safety?", "Safety stays on each robot's own controller."),
    ]),
    'analytics': ("light", [
        ("Does Analytics work without Factory OS?", "Yes. Use it with cells on Anvai Factory OS, or with cells that run without it. Either way, we set up the connection for you."),
        ("What does it measure?", "Cycle time, stops and downtime, errors, and inspection pass and fail rates. Robot temperature and load too, where the robot shares them."),
        ("How do alerts reach us?", "Alerts show on the dashboard. We can also send them by email, SMS or WhatsApp, or to your other software through the API."),
        ("Do we get reports?", "Yes: live dashboards for the floor, and reports for your management reviews."),
        ("Where does it run?", "On your site or in the cloud, whichever you need."),
    ]),
    'studio': ("light", [
        ("How do we get access to Studio?", "Today our engineers plan the cell with you in Studio during onboarding. Access for your own team is available on request."),
        ("What do we need to share?", "Models of the cell: CAD files and robot description files. We'll tell you exactly what we need on the call."),
        ("Can Studio estimate cycle time?", "Yes. You get a cycle time estimate before any hardware is bought."),
        ("Where does Studio run?", "In the cloud."),
        ("What happens after planning?", "The planned cell moves to Anvai Factory OS to be deployed."),
    ]),
    'partners': ("", [
        ("Who can become a partner?", "System integrators, and technology partners: robot, camera and gripper makers, and compute and simulation platforms."),
        ("How do we join?", "There's nothing formal to join. Sign up and we'll get in touch."),
        ("What do partners get?", "A demo of the platform, our team's support through commissioning, and a listing on our partners page. For technology partners, we connect your hardware to Anvai Factory OS."),
        ("Where do you support partners?", "Wherever they are."),
    ]),
}


def faq_html(kind, items):
    rows = ''.join(f'<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>' for q, a in items)
    cls = 'band light' if kind == 'light' else 'band'
    return f'''  <section class="{cls}" id="faq"><div class="wrap split" style="align-items:start">
    <div class="stack"><div class="kicker">FAQ</div><h2>Questions we hear.</h2><p class="lead muted">Something else? <a class="lnk" href="{link('contact')}">Ask us</a>, or WhatsApp +91 73033 41414.</p></div>
    <div class="faq">{rows}</div>
  </div></section>

'''


ORG = {"@type": "Organization", "@id": BASE + "/#org", "name": "AnvaiLabs", "legalName": "AnvaiLabs Private Limited",
       "url": BASE + "/", "logo": BASE + "/img/logo.png", "foundingDate": "2025", "slogan": "Intelligence beyond automation.",
       "email": "sales@anvailabs.com", "telephone": "+91-73033-41414",
       "address": {"@type": "PostalAddress", "streetAddress": "D-349, Sector 63", "addressLocality": "Noida",
                   "addressRegion": "Uttar Pradesh", "postalCode": "201301", "addressCountry": "IN"},
       "contactPoint": {"@type": "ContactPoint", "contactType": "sales", "email": "sales@anvailabs.com", "telephone": "+91-73033-41414"},
       "identifier": {"@type": "PropertyValue", "propertyID": "CIN", "value": "U62013UP2025PTC238331"},
       "description": "AnvaiLabs Private Limited builds Anvai, a Physical AI platform for robot cells, with vision built in: Anvai Studio, Anvai Factory OS and Anvai Analytics.",
       "disambiguatingDescription": "Robot cell software company in Noida, India. Not the anvai-labs open-source projects on GitHub and npm (Sandhi, AgentBrowser, Victor).",
       "knowsAbout": ["Physical AI", "Robot cell simulation", "Robot programming", "Machine vision for robots", "Bin picking",
                      "Robot cell monitoring"]}
PRODUCTS = {
    'factory-os': ("Anvai Factory OS", "Deploys robot cells with little or no code: workflows planned from plain-language instructions, vision built in (calibration, detection, inspection), bin picking, and an API to connect other software. Runs on site or in the customer's cloud."),
    'analytics': ("Anvai Analytics", "One view of every robot cell, with live alerts on cycle time, errors and stops, inspection results, dashboards and reports. Works with or without Anvai Factory OS; runs on site or in the cloud."),
    'studio': ("Anvai Studio", "Plans and simulates robot cells before they are built: cell layout, CAD and robot models, path, reach and collision checks, and cycle time estimates. Runs in the cloud."),
}


def jsonld(p):
    graph = [ORG, {"@type": "WebSite", "@id": BASE + "/#site", "url": BASE + "/", "name": "AnvaiLabs", "alternateName": ["Anvai Labs", "Anvai"],
              "publisher": {"@id": BASE + "/#org"}},
             {"@type": "WebPage", "url": BASE + PATH[p], "name": META[p][0], "description": META[p][1], "isPartOf": {"@id": BASE + "/#site"}}]
    if p in PRODUCTS:
        n, d = PRODUCTS[p]
        graph.append({"@type": "SoftwareApplication", "name": n, "description": d, "applicationCategory": "BusinessApplication",
                      "operatingSystem": "Web", "url": BASE + PATH[p], "publisher": {"@id": BASE + "/#org"}})
    if p in FAQ:
        graph.append({"@type": "FAQPage", "url": BASE + PATH[p] + "#faq", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ[p][1]]})
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=1).replace('<', '\\u003c')


# ---------------------------------------------------------------- cross-links between pages
TRIO = {
    'studio': ('i-cube', 'Plan · Anvai Studio', 'Simulate before you build.'),
    'factory-os': ('i-grid', 'Deploy · Anvai Factory OS', 'Many robots. One platform.'),
    'analytics': ('i-pulse', 'Measure · Anvai Analytics', 'Every cell. One view.'),
    'partners': ('i-net', 'Partners', 'For system integrators and technology partners.'),
}
NEXT = {
    'studio': ['factory-os', 'analytics', 'partners'],
    'factory-os': ['studio', 'analytics', 'partners'],
    'analytics': ['factory-os', 'studio', 'partners'],
    'partners': ['studio', 'factory-os', 'analytics'],
    'about': ['studio', 'factory-os', 'analytics'],
}


def trio_html(p):
    kick = 'The platform' if p in ('partners', 'about') else 'Also on the platform'
    items = ''.join(f'<a href="{link(k)}"><span class="ic"><svg><use href="#{TRIO[k][0]}"/></svg></span>'
                    f'<span><b>{TRIO[k][1]}</b><small>{TRIO[k][2]}</small></span></a>' for k in NEXT[p])
    return ('  <section class="band tight"><div class="wrap"><div class="kicker">' + kick + '</div>'
            '<div class="trio">' + items + '</div></div></section>\n\n')


# ---------------------------------------------------------------- page bodies
def body_for(p):
    b = mains[p]
    if p in FAQ:
        i = b.rindex('  <section class="band tight">')
        b = b[:i] + faq_html(*FAQ[p]) + b[i:]
    if p in NEXT:
        i = b.rindex('  <section class="band tight">')
        b = b[:i] + trio_html(p) + b[i:]
    if p == 'privacy':
        b = b.replace('<h3>Who sees it</h3>', '''<h3>Updates by email</h3><p>If you sign up for updates, we use your email address only to send news about our products, releases and case studies. Every email lets you unsubscribe.</p>
    <h3>Measuring visits</h3><p>We use an analytics service to see how the site is used, such as which pages are viewed and which buttons are clicked, so we can improve it.</p>
    <h3>Who sees it</h3>''')
        b = b.replace('<p>Our team, and the service providers that host this website and our email, only to run those services.</p>',
                      '<p>Our team, and the service providers that host this website, our email and our analytics, only to run those services.</p>')
        b = b.replace('Updated 30 November 2026.', 'Updated 1 December 2026.')
        if PROD:
            i0 = b.index('<h3>Updates by email</h3>'); i1 = b.index('<h3>How long we keep it</h3>')
            b = b[:i0] + '<h3>Updates by email</h3><p>If you sign up for updates, we use your email address only to send news about our products, releases and case studies.</p>\n    ' + b[i1:]
            i0 = b.index('<h3>What we collect</h3>'); i1 = b.index('<h3>Contact</h3>')
            upd = b[b.index('<h3>Updates by email</h3>'):b.index('<h3>How long we keep it</h3>')]
            priv = PRIVACY_LIVE
            if not CHAT:
                priv = re.sub(r'<h3>Questions to our assistant</h3><p>.*?</p>\s*', '', priv, flags=re.S)
                priv = priv.replace('(Cloudflare), our email (Google), and the assistant\'s AI model,', '(Cloudflare) and our email (Google),').replace(' Assistant questions are kept for up to 12 months.', '')
            b = b[:i0] + priv.replace('<h3>Measuring visits</h3>', upd + '<h3>Measuring visits</h3>') + '\n    ' + b[i1:]
            b = re.sub(r'<p class="note">Updated [^<]*</p>', f'<p class="note">Updated {PRIVACY_UPDATED}.</p>', b)
    if p == 'contact' and PROD:
        b = b.replace('<button class="btn pri" type="submit" style="justify-self:start;min-width:160px">Send</button>',
                      CONTACT_EXTRA + '<button class="btn pri" type="submit" style="justify-self:start;min-width:160px">Send</button>')
        i0 = b.index('<div class="done" id="done" role="status">')
        btns_end = b.index('</div>', b.index('id="mail"')) + 6          # closes the buttons row
        done_end = b.index('</div>', btns_end) + 6                      # closes the done box
        b = b[:i0] + DONE_LIVE + b[done_end:]
    return relink(b)


foot = relink(footer).replace('''<p class="muted" style="margin-top:10px;max-width:34ch">Physical AI platform for robot cells, with vision built in.</p></div>''',
'''<p class="muted" style="margin-top:10px;max-width:34ch">Physical AI platform for robot cells, with vision built in.</p>
      <form class="sub" id="sub" novalidate><label for="s-email">Get updates on new releases and case studies.</label><div><input id="s-email" type="email" placeholder="name@company.com" autocomplete="email" inputmode="email"><button class="btn pri" type="submit">Subscribe</button></div><p class="sub-msg" id="submsg" role="status"></p></form></div>''')
if PROD:
    foot = foot.replace('<button class="btn pri" type="submit">Subscribe</button></div>',
                        '<button class="btn pri" type="submit">Subscribe</button></div><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">')
foot = foot.replace('<span>© 2026 AnvaiLabs Private Limited</span>', '<span>© 2026 AnvaiLabs Private Limited<!-- CIN / GSTIN go here once provided --></span>')

JS = open(os.path.join(HERE, 'site.js')).read()


# ---------------------------------------------------------------- live-site pieces (TARGET=prod)
if PROD:
    HEAD_EXTRA = ('<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n'
                  '<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">\n'
                  '<link rel="apple-touch-icon" href="/apple-touch-icon.png">')
    LIVE_FLAG = 'window.ANVAI_LIVE = true;\n'
else:
    HEAD_EXTRA = '<link rel="artifact-thumbnail" href="img/og.jpg">\n' + favicon
    LIVE_FLAG = ''


def TAIL(p):
    if not PROD:
        return ''
    t = '<script src="/assets/chat.js" defer></script>' if CHAT else ''
    if p == 'contact':
        t = '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>\n' + t
    if WA_TOKEN:
        t += f"\n<script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{{\"token\": \"{WA_TOKEN}\"}}'></script>"
    return t


CONTACT_EXTRA = f'''<div class="fld"><label for="f-heard">How did you hear about us?</label><select id="f-heard" name="heard"><option value="">Select</option><option>At an expo</option><option>Search</option><option>LinkedIn</option><option>Someone referred me</option><option>Other</option></select><span class="err"></span></div>
        <div class="hp" aria-hidden="true"><label for="f-web">Leave this empty</label><input id="f-web" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="cf-turnstile" data-sitekey="{SITEKEY}" data-theme="dark" data-size="flexible" data-action="contact"></div>
        '''
DONE_LIVE = '''<div class="done" id="done" role="status">
          <b id="done-h">Thanks. We've got your request.</b>
          <p class="muted" id="done-p">We'll get in touch. For anything urgent, WhatsApp or call +91 73033 41414.</p>
          <pre id="sum" hidden></pre>
          <div class="btns" id="done-alt" hidden><button class="btn pri" type="button" id="copy">Copy enquiry</button><a class="btn sec" href="mailto:sales@anvailabs.com" id="mail">Open email</a></div>
        </div>'''
PRIVACY_LIVE = '''<h3>What we collect</h3><p>When you fill in the contact form we receive your name, company, email, and anything else you choose to give: phone, country, the kind of company you are, what you need, your use case and how you heard about us. If you sign up for updates, we receive your email address.</p>
    <h3>Questions to our assistant</h3><p>If you use the Ask Anvai assistant, we keep your questions and its answers so we can improve our answers and our products. Please don't share personal details in it. Its answers are produced by an AI model from our product facts and can be wrong, so our team confirms anything important.</p>
    <h3>Why we use it</h3><p>To reply to you, arrange a demo or a call, scope what you need, and send updates you asked for. We don't sell your details.</p>
    <h3>Measuring visits</h3><p>We count visits with Cloudflare Web Analytics, which doesn't use cookies or build profiles of visitors. Our own server also counts clicks on our phone, email, WhatsApp and demo buttons, and each page you open, with the page, the site you came from, your device type and your rough location (city), again without cookies; your browser remembers where you arrived from only until you close the tab. It keeps a one-way code made from your network address that changes every day, to stop abuse, and deletes these counts after 12 months. To stop spam, our forms use Cloudflare Turnstile, which checks that a person, not a bot, is sending the form.</p>
    <h3>Who sees it</h3><p>Our team, and the service providers that run this website and its database (Cloudflare), our email (Google), and the assistant's AI model, only to run those services.</p>
    <h3>How long we keep it</h3><p>As long as we need it to work with you, or until you ask us to delete it. Assistant questions are kept for up to 12 months.</p>
    <h3>Your choices</h3><p>Write to sales@anvailabs.com to see, correct or delete what we hold about you, or to stop updates. Every update email also lets you unsubscribe.</p>'''



HERO_PRELOAD = ('<link rel="preload" href="/img/hero-arms-poster.webp" as="image" type="image/webp" fetchpriority="high">\n'
                if PROD else '')


def page(p):
    title, desc = META[p]
    og_img, og_alt = OG.get(p, OG['home'])
    hdr = relink(header)
    hdr = re.sub(rf'(<nav class="nav"[^>]*>.*?)href="{link(p)}"', rf'\1href="{link(p)}" aria-current="page"', hdr, count=1, flags=re.S)
    canon = BASE + PATH[p]
    return f'''<!DOCTYPE html>
<html lang="en-GB" class="js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{canon}">
<meta name="theme-color" content="#0A1120">
<meta property="og:type" content="website">
<meta property="og:site_name" content="AnvaiLabs">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:locale" content="en_GB">
<meta property="og:image" content="{BASE}/img/{og_img}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{html.escape(og_alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{html.escape(title)}">
<meta name="twitter:description" content="{html.escape(desc)}">
<meta name="twitter:image" content="{BASE}/img/{og_img}">
<meta name="twitter:image:alt" content="{html.escape(og_alt)}">
{HEAD_EXTRA}
{head_fonts}{HERO_PRELOAD if p == 'home' else ''}
<script type="application/ld+json">
{jsonld(p)}
</script>
<style>{css}</style>
</head>
<body data-page="{p}">
<div id="pbar"></div>
{sprite}{hdr}

<main>{body_for(p)}</main>

{foot}

<script>
{LIVE_FLAG}{JS}
</script>
{TAIL(p)}
</body>
</html>
'''


os.makedirs(OUT, exist_ok=True)
for p in FILE:
    open(os.path.join(OUT, FILE[p]), 'w').write(page(p))
    print(FILE[p], len(page(p)) // 1024, 'KB')

# 404 page (live site only)
if PROD:
    FILE['404'] = '404.html'; PATH['404'] = '/404'
    META['404'] = ("Page not found | AnvaiLabs", "This page doesn't exist. Go to the AnvaiLabs home page or contact us.")
    mains['404'] = '''
  <section class="hero"><div class="wrap prose">
    <div class="kicker">404</div><h1>We can't find that page.</h1>
    <p class="lead muted">It may have moved when we rebuilt the site.</p>
    <div class="btns" style="margin-top:22px"><a class="btn pri" href="#home">Go to the home page</a><a class="btn sec" href="#contact">Contact us</a></div>
  </div></section>
'''
    open(os.path.join(OUT, '404.html'), 'w').write(page('404').replace('<meta name="description"', '<meta name="robots" content="noindex">\n<meta name="description"', 1))
    del FILE['404']

# sitemap, robots
open(os.path.join(OUT, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    ''.join(f'  <url><loc>{BASE}{PATH[p]}</loc><lastmod>{TODAY}</lastmod></url>\n' for p in FILE) + '</urlset>\n')
open(os.path.join(OUT, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n')
