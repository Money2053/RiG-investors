# RiG Investors redesign plan

## Audit (December 2026)

**Stack.** A static site on Cloudflare Workers (static assets plus `worker/index.js`, which serves `/api/signup`, `/api/signups` and `/api/news`).

**Site shell.** `index.html` is one page of hash-routed sections: home, news, markets, chartogram, education, journal, tools, glossary, about, signup. Its CSS and JavaScript are inline, and it has no build step.

**Apps.** A Vite, React, TypeScript and Tailwind app in `source/app` builds four pages into `chartogram/`:
- `index.html`: Chartogram, using lightweight-charts
- `edu.html`: the Academy, with seven courses
- `journal.html`: the Trading Journal
- `news.html`: News and Calendar

The site shows them in iframes. They are driven by the site address (`#edu-…`, `#jr-…`, `#nw-…`, `#chart-SYMBOL`), so Back and Forward work.

**Data.**
- `data/stocks.json` and `markets.json` are daily snapshots built by `source/data-scripts`.
- The Google Sheet supplies live tabs (Live, News, Earnings, Macro). The pages read it through the viewer's connector on claude.ai, or through gviz or `/api/news` elsewhere.
- `data/news.json` is a snapshot used as a fallback.

**Working features to preserve.**
- Hash routes and the old aliases (`#course-…`, `#learn-…`, `#triangle-…`), with Back and Forward navigation.
- Chartogram: drawing, scanner and live prices.
- Markets: the RSI heatmap and its filters.
- Academy: progress, quizzes, grades and certificates.
- Trading Journal: database or browser storage, backup, CSV and print.
- Risk calculator.
- Glossary.
- Sign-up: database on claude.ai, worker on Cloudflare.
- News and Calendar.

**Inconsistencies found.**
- Three visual languages: an Apple-style black and blue shell, a cream and blue course and journal style, and a dark trading UI.
- Mixed fonts (SF Pro, Inter and serif headings).
- Sections that were forced to be dark.
- Nine flat navigation items with no grouping.
- No search.
- No theme choice.
- A minimal footer.
- Inconsistent radii (12 to 28 px) and colours hard-coded inside components.

## Phases

1. **Design system and navigation.** Done in this version:
   - Design tokens: navy #101827, slate #1E293B, emerald #10B981, and green and red for financial values.
   - Inter type scale, buttons, cards, badges, tabs, inputs, tables, dropdowns and modal.
   - Light theme for reading and dark theme for dashboards, remembered per browser.
   - New header: Home, Research, Markets, Chartogram, Academy, Portfolio, Tools. Research, Academy, Tools and the account menu have dropdowns.
   - Global search (Ctrl/⌘K or /) over pages, the seven courses, stocks (opens Chartogram on that symbol), companies in the calendar, and glossary terms.
   - Theme switcher, Register, account menu and breadcrumbs.
   - New footer and mobile menu.
   - Every old URL still works.
2. Homepage redesign (hero with search, market overview, featured research, categories, Chartogram, education, tools, latest research, about).
3. Research landing page (search, region filters, featured research, categories, market intelligence, stock discovery, library, methodology).
4. Company research page (Overview, Financials, Valuation, Technical, Risks). This needs a fundamentals data source; see below.
5. Research archive and report cards.
6. Markets and Chartogram visual pass (dark theme alignment).
7. Academy, Tools and personal dashboard (Portfolio = Journal plus watchlist and progress). Bring the iframe apps onto the same tokens and theme.
8. Mobile pass and full QA.

## Open decisions

- **Login.** The site has no user accounts. On claude.ai people are signed in automatically. On Cloudflare a real login needs an auth provider (for example Cloudflare Access, Clerk or Auth0). Until then, the header offers Register (the existing sign-up).
- **Fundamentals.** Market cap, revenue growth, margins, EPS, FCF and dividend yield are not in the current data. Phases 3 and 4 need a free fundamentals source (for example stockanalysis.com via the sheet, or Financial Modeling Prep's free tier) before those filters and tabs can show real numbers. No sample data will be invented.
- **Research reports.** There are no written research reports yet, so the featured and library sections need content (or will start with the Academy and News).

## Update: research-first restructure (second brief)

- Navigation: Research · Markets · Education · Tools · Journal · About, plus Log in and Get started. Chartogram now sits under Tools, and Research is the main entry.
- New Research home (`#research`): search with suggestions, featured data reports, company analysis entry, sector research, market intelligence, stock discovery, latest research and insights, methodology.
- Company pages (`#co-SYMBOL`, for example `#co-NVDA`), with tabs: Overview, Performance, Earnings & events, News, Financials, Valuation, Risks & thesis. Each figure is labelled verified, calculated, estimated or not available. Financials and valuation are planned for premium and show no figures until a verified source exists.
- Compact home page: hero, introduction, featured research, market intelligence, tools, education, latest insights and journal, membership, about.
- Fixed:
  - The markets count is now read from the data (81).
  - Live prices fall back to daily closes instead of staying on "Connecting".
  - Empty filters explain why and offer a reset.
- The course, journal and news apps now use the same palette and type.
- The worker throttles wrong ADMIN_KEY attempts.
- Code: `ds/research.js`, `ds/sectors.js` (sector and industry classification) and `ds/phase2.css`.

## Update: master brief (research-first platform)

- **Real routes.** On Cloudflare (single-page-application mode) the site has these addresses:
  - Research: `/research`, `/research/company/NVDA`, `/research/screener`, `/research/sectors/<id>`, `/research/reports`
  - Markets: `/markets` and `/markets/<us|europe|sweden|asia|global|indicators>`
  - Education: `/education`, `/education/courses`
  - Tools: `/tools`, `/tools/compare`, `/tools/calculators`
  - Journal: `/journal`, `/journal/article/<slug>`
  - About and legal: `/about/*`, `/legal/*`
  
  Inside claude.ai the same addresses live in the hash, and old hash links still work. Tickers with a dot use `_` in URLs, for example `/research/company/VOLV-B_ST`.
- **Code.**
  - `ds/router.js`: routes, breadcrumbs, nav state and embedded apps.
  - `ds/core.js`: data, calculations, the four data states, search, charts and cards.
  - `ds/pages.js`: all native pages.
  - `ds/phase3.css`: brand tokens (#0B1220 / #36B58A / #4C8DFF) and components.
  - `source/site/shell.py`: rebuilds `index.html`.
- **New tools:** stock comparison, a compound growth calculator and a financial-analysis table.
- **Not available yet, and labelled as such on the site:**
  - financial statements, valuation multiples, market cap, EPS and dividends
  - analyst research
  - macro releases
  - European indices other than Sweden, and Asian markets other than India
  - company websites and logos (monograms are used instead)
  - user accounts
