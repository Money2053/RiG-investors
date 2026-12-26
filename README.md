# RiG Investors

A trading education website: a seven-course Education program, the Chartogram trading dashboard, a markets dashboard, a private Trading Journal, a risk calculator and a glossary.

The site is plain static files. Open `index.html` through any web host (Netlify, Cloudflare Pages, GitHub Pages) and it works. See `HOW-TO-GO-LIVE.md` for step-by-step hosting.

## What's in the site

| Section | What it does |
|---|---|
| Education | Seven courses taken in order, set out like an online course platform: course pages with modules, timed lessons, graded quizzes (80% to pass), grades and printable certificates of completion. Progress is saved in the browser. |
| Chartogram | Candlestick charts for 81 instruments (US, Swedish and Indian stocks, forex, metals, indices, crypto), indicators, drawing tools, a market scanner and live prices. |
| Markets | RSI heatmap (daily vs weekly), trend scatter and charts for every instrument. |
| Journal | A private trading journal: trade log with risk and R calculations, pre-trade checklist, emotions and mistakes, daily pages, weekly reviews, statistics with an equity curve, backup, CSV export and a printable journal book. |
| Calculator, Glossary | Position size and risk:reward calculator; terms, formulas and a reading list. |
| About, Sign up | What RiG Investors is and who it's for; a free sign-up form (name, email, interests, consent). |

The courses, in order: 1. How Markets Work · 2. Investing Fundamentals · 3. Macro and the Economy · 4. Technical Analysis: Top 5 Concepts · 5. Price Action Trading · 6. Read, Test, Trade · 7. Triangle Theory.

## Folders

```
index.html            the website (home, Markets, Calculator, Glossary; Education, Chartogram and Journal load inside it)
chartogram/           built pages: index.html (Chartogram), edu.html (Education), journal.html (Journal)
                      academy.html, learn.html, triangle.html only redirect old links to edu.html
data/stocks.json      daily price history for every instrument
markets.json          RSI heatmap data for the Markets page
source/app/           source code for the chartogram/ pages (React, TypeScript, Tailwind, Vite)
worker/index.js       Cloudflare worker: serves the site and stores sign-ups (/api/signup, /api/signups)
source/data-scripts/  Python scripts that build data/stocks.json and markets.json from the Google Sheet
```

## Rebuild the pages after changing the source

Needs Node.js 18 or newer.

```bash
cd source/app
npm install
npm run build          # or: npx vite build
rm -rf ../../chartogram/assets
cp -r dist/* ../../chartogram/
```

Lesson content lives in `source/app/src/academy/content` (Read, Test, Trade), `src/learn` (courses 1–5), `src/triangle` (Triangle Theory). The program order, modules and course descriptions are in `src/edu/catalog.ts`. The Journal is in `src/journal`.

## Market data

Prices come from Google Finance through the Google Sheet "Top 20 S&P 500 Signals (live)". A scheduled Claude task reads the sheet each weekday morning and rebuilds the two data files:

```bash
python3 source/data-scripts/build_stocks.py data.json top.json hist.json data/stocks.json markets_tab.json ohlcv.json gold.json live.json
python3 source/data-scripts/build_markets.py data/stocks.json markets.json
```

Each input is a range of the sheet saved as JSON (the script's header lists which range each file is).

Live prices: the sheet's `Live` tab holds the current Google Finance price of every instrument (up to 20 minutes delayed) and `GoldLive` holds spot gold. Inside claude.ai the pages read them through the viewer's Google Sheets connector. On any other host they read the sheet directly, which only works if the sheet is shared as "Anyone with the link: Viewer".

## Hosting on Cloudflare

`wrangler.jsonc` tells Cloudflare Workers to serve the repository root as static files and to run `worker/index.js` for `/api/*`. `.assetsignore` keeps `source/`, `worker/` and the docs out of the website. Every push to `main` redeploys.

### Sign-ups

- On Cloudflare, the form posts to `/api/signup`. The worker checks the fields, limits each connection to 10 sign-ups an hour, and stores one row per email address in a SQLite Durable Object (no database to create by hand).
- To read them, add a secret in Cloudflare: **Workers & Pages → rig-investors → Settings → Variables and Secrets → Add → Secret**, name `ADMIN_KEY`, any long password as the value. Then open `https://<your-site>/api/signups`, type the key in the form and choose Spreadsheet (CSV) or JSON. The key is not accepted in the address, so it never ends up in logs or browser history. An existing sign-up is never overwritten when someone submits the same email again. Keep the key private.
- On claude.ai, sign-ups are saved in the artifact's database under `signups/`, readable only by the owner, and listed at the bottom of the Sign up page for the owner.

## Notes

- This repository is public, so everything in it can be seen by anyone. The website reads only the public sheet **"RiG Investors – public website data"** (`1hjo5mjI…`), which holds just the tabs the site needs (Top 20, Settings, Data, Hist, Markets, HistOHLCV, GoldLive, Live, News, Earnings, Macro). Your personal sheet is not used by the website and can be set to Restricted.
- Report dates: enter announced dates in the public sheet's Earnings tab, column `next_report`, from each company's investor-relations calendar. The site shows only announced dates; it never estimates them.
- The Trading Journal keeps entries in the visitor's own claude.ai account storage when opened in claude.ai, and in the browser's local storage elsewhere. Nothing from anyone's journal is stored in this repository.
- Education only, not financial advice.
