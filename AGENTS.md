# Rules for AI agents working on this repository

You may change the site, test it and open pull requests. A person approves every merge. Read README.md first.

## Workflow
1. Work on a new branch. Never push to `main`, never merge your own pull request.
2. Change the source: `site/src.html` (content), `site/site.js` (behaviour), `site/build.py` (page assembly), `worker/` (server), `public/assets/chat.js` (assistant widget). Run `npm run build`; never edit `public/*.html` by hand.
3. Test: `npm run dev`, then `scripts/smoke.sh`. For visual changes, check 1440 px and 390 px wide.
4. Open a pull request that says what changed, why, and how you tested it. Add before/after screenshots for visual changes. Wait for the preview link and check it.

## Never
- Touch DNS, email (MX), SPF/DKIM/DMARC or verification (TXT) records.
- Add or change `routes` in `wrangler.jsonc` without the owner's explicit approval in the pull request.
- Commit secrets or keys. Secrets go in Cloudflare (`wrangler secret put`), local values in `.dev.vars` (ignored by git).
- Delete or rewrite rows in the production database. Read-only queries only, from ops/queries.sql.
- Add third-party scripts, trackers or cookies without updating the privacy page in the same change.

## Brand and copy rules
- Voice: precise and plain. UK spelling. Don't overuse "AI".
- Category: "Physical AI platform for robot cells". Main line: "Plan, deploy and measure robot cells on one platform." Lead proof: "Vision built in."
- Products: Anvai Studio "Simulate before you build." · Anvai Factory OS "Many robots. One platform." · Anvai Analytics "Every cell. One view."
- "Intelligence beyond automation." is a sign-off (under the logo, end card, footer), never a page headline.
- No robot, camera or gripper brand or model names. Never "any robot". Never "less dependence on each maker's software". No "win more bids". No "India's first".
- No founder names, no invented numbers, prices, timelines, customers or case studies.
- Colours: Ink #0A1120, Panel #142036, Signal cyan #2ED4ED (accent only, about 10%), Deep cyan #0E7490 (links on light), Mist #F4F6FA, Slate #8F9CB2, Live green #22C55E (status only), Alert amber #F5B400 (alerts only).
- Type: Archivo (wide cuts for headings), JetBrains Mono for data.

## The assistant (worker/facts.js)
It answers only from FACTS. Add a fact only when the owner has confirmed it. After any change, run the test questions in README.md on the preview link.
