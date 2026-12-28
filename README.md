# SiteScan

A website checker in a green hacker terminal, by Serjio.
Live: https://sitescan-serjio.web.app

Enter any website address and SiteScan shows its mobile speed, Google visibility,
usability and the main problems in plain words (RU · DE · EN). The data comes
from the Google PageSpeed Insights API; everything runs in the browser, no server.

## Files

- `public/index.html` — the standalone page
- `public/sitescan.js` — the bot (texts, commands, Google check, report)
- `public/sitescan.css` — terminal styles

The portfolio at https://flyaiandme.web.app loads `sitescan.js` and `sitescan.css`
from this site for its project card and its 404 page.

## Publish

```
npx firebase-tools@13 deploy --only hosting
```

The Google API key in `sitescan.js` is restricted to the SiteScan and portfolio
addresses and to the PageSpeed Insights API only.
