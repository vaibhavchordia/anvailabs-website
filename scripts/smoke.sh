#!/usr/bin/env bash
# Smoke test for the site. Usage: scripts/smoke.sh [base-url]   (default http://127.0.0.1:8787)
# Read-only: it doesn't submit forms or chat messages.
B="${1:-http://127.0.0.1:8787}"; fail=0
check() { local want="$1" url="$2" got; got=$(curl -s -o /dev/null -w '%{http_code}' "$url"); if [ "$got" = "$want" ]; then echo "ok   $got $url"; else echo "FAIL $got (want $want) $url"; fail=1; fi; }
for p in / /factory-os /analytics /studio /partners /about /contact /privacy /sitemap.xml /robots.txt /llms.txt /favicon.ico /assets/chat.js /img/og.jpg /api/health; do check 200 "$B$p"; done
check 404 "$B/this-page-does-not-exist"
check 301 "$B/images/og-image.png"
curl -sI "$B/" | grep -qi '^content-security-policy' && echo "ok   CSP header" || { echo "FAIL no CSP header"; fail=1; }
curl -s "$B/contact" | grep -q 'cf-turnstile' && echo "ok   spam check on contact form" || { echo "FAIL no Turnstile on contact"; fail=1; }
exit $fail
