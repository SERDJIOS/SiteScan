# SiteScan

A website checker in a green hacker terminal.
Live: https://sitescan-app.web.app

Enter any website address and SiteScan shows its mobile speed, Google visibility,
usability and the main problems in plain words (RU · DE · EN). The data comes
from the Google PageSpeed Insights API; everything runs in the browser, no server.

## Files

- `public/index.html` — the standalone page
- `public/sitescan.js` — the bot (texts, commands, Google check, report)
- `public/sitescan.css` — terminal styles

The portfolio at https://skyaiandme.web.app loads `sitescan.js` and `sitescan.css`
from this site for its project card and its 404 page.

## Server (worker/)

A Cloudflare Worker: counts free checks per visitor (hashed IP, 3 per 30 days),
runs the AI tester (Claude Haiku looks at the screenshot and page text) and
answers the SiteScan Telegram bot. Secrets are set with `wrangler secret put`.
Wrangler needs Node 20: `npx -y node@20 node_modules/wrangler/bin/wrangler.js <command>`.

## Publish

```
npx firebase-tools@13 deploy --only hosting
```

The Google API key in `sitescan.js` is restricted to the SiteScan and portfolio
addresses and to the PageSpeed Insights API only.
