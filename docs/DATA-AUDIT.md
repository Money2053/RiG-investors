# RiG Investors: data audit (26 December 2026)

This audit reviews where every piece of data on the website comes from, what was wrong or missing, and what this phase changed. The website's design, navigation and modules were not changed.

## 1. What was already working

| Data | Source | Status |
|---|---|---|
| Live and delayed prices (price, change, open, high, low, volume) | Google Finance in the RiG Google Sheet, **Live** tab, read by the browser through the sheet's public link | Working |
| Daily price history (about 14 months), RSI, SMA, trend, heatmap | Google Finance history in the sheet (Data, Hist, HistOHLCV, Markets tabs) copied into `data/stocks.json` and `markets.json` | Working, but **copied by hand**: the copy was not refreshed automatically |
| Technical indicators on company pages (SMA, EMA, RSI, MACD, Bollinger, ATR, beta) | Calculated in the browser from `data/stocks.json` | Working; checked against an independent calculation |
| News headlines, central-bank dates | Google News RSS (IMPORTFEED) and official central-bank pages through the sheet | Working |
| US financial statements | SEC EDGAR builder (`build_fundamentals.py`) | Written, but **never run**: no automatic runner existed |
| Optional Finnhub, Twelve Data and FMP data | Cloudflare Worker `/api/*` | Working only once free keys are added as Cloudflare secrets |

## 2. Problems found

1. **Data was not refreshed automatically.** `stocks.json`, `markets.json` and `news.json` were updated only when someone ran the scripts by hand. The site therefore showed history up to 24 December 2026, while the live price kept moving.
2. **No company had financial statements.** The SEC builder had never run, so every company page showed "Not available yet" for statements, valuation and growth.
3. **Market cap, P/E and EPS were missing for non-US companies.** No source was connected for them.
4. **Earnings dates come from scraping stockanalysis.com.** The **Earnings** tab uses `IMPORTXML` on stockanalysis.com pages. That is automated copying from a third-party website, whose terms are likely to forbid it. It is also unreliable: many cells are blank, and some dates appear as plain numbers (for example 46343) instead of dates. The website shows these as "estimated" when only a past date is known. **Recommendation:** replace this tab with dates from official sources: past report dates from SEC filings (already in the fundamentals files), and companies' own investor-relations calendars entered by hand. The tab is not changed yet, because it is yours; see section 5.
5. **The Investtech and MarketScreener tabs** ("Nordic Banks (Investtech)", "US Top 20 Levels") are hand-copied snapshots for your own use. The website does not read them, and should not publish them, because those services do not allow redistribution.
6. **Some Google Finance values contradict each other.** For 21 of 69 stocks, Google Finance's market cap does not match its own price × share count. The causes are several share classes (Alphabet, Meta, Berkshire, Volvo, Atlas Copco), and for Indian stocks share counts that are clearly out of date. Publishing these would show wrong numbers.
7. **Labels said "TTM" when the figure was annual.** The key-figure strip labelled revenue, net income, EPS and P/E "TTM" even when only a fiscal-year figure existed.

## 3. What this phase changed

| Change | Where |
|---|---|
| One pipeline that refreshes every data file automatically, keeping the old file whenever a source fails or returns suspicious data | `source/data-scripts/update_data.py`, `sheet_fetch.py` |
| The Google Sheet is read through its public CSV export. No API key and no Claude connection are needed | `sheet_fetch.py` |
| New Live-tab columns: market cap, P/E, EPS, 52-week high and low, shares, beta, currency (Google Finance) | Google Sheet, Live tab, columns L–S |
| `data/quotes.json` snapshot of those values. Market cap is published only when it agrees with price × shares within 5% | `update_data.py` (quotes stage) |
| Swedish financial statements from official ESEF annual reports (filings.xbrl.org). A company is matched only by its exact legal name, never by guesswork | `source/data-scripts/build_esef.py` |
| More IFRS concepts mapped (share counts, borrowings, depreciation, dividends per share), for Swedish reports and IFRS filers at the SEC | `build_fundamentals.py` |
| Company pages: Swedish data is labelled with its ESEF source and LEI. For stocks without official figures, Google Finance P/E, EPS, consistent market cap and the 52-week range are shown, labelled third-party with the snapshot date. Where official figures exist, Google's versions are not shown (one value per field) | `ds/fund.js` |
| Honest labels: "latest year" instead of "TTM" when no TTM exists; quarterly tab explains why Swedish quarters are missing | `ds/fund.js` |
| Pilot mode: fundamentals are built first for AAPL, MSFT, META, VOLV-B, ERIC-B and SAND, to be checked against the original reports before the full list | `data/pipeline-config.json` |
| Run status of every stage, with the time of the last success | `data/pipeline-status.json` |

## 4. How to verify the pilot

After the first automatic run:
1. Open `data/pipeline-status.json` and check that every stage says `"ok": true`.
2. Compare these figures on the website with the annual reports:
   - Apple FY2024: revenue $391,035 m, net income $93,736 m
   - Microsoft FY2024: revenue $245,122 m, net income $88,136 m
   - Meta FY2024: revenue $164,501 m, net income $62,360 m
   - Volvo, Ericsson, Sandvik: compare revenue, net income and diluted EPS with the income statement in each company's latest annual report (the "Source filing" links on the Financials tab open it)
3. If they match, change `"stage": "pilot"` to `"stage": "all"` in `data/pipeline-config.json`.

## 5. Decisions for you

- **Earnings tab:** replace the stockanalysis.com scraping (recommended), or keep it for your own use only.
- **Indian financial statements:** no free source permits automated use, so they stay "Not available".

## 6. Follow-up changes (26 December, afternoon)

- **Public data sheet.** The website, the Chartogram app and the pipeline now read **"RiG Investors – public website data"**, a copy of the old sheet holding only the 11 tabs the site needs. The Investtech and MarketScreener snapshots, the update log, the growth lists and the trading-model research in Settings are not in it. The old personal sheet can now be set to *Restricted* in Google Drive.
- **Earnings tab.** The stockanalysis.com scraping is removed from the public sheet; `next_report` is filled by hand from company investor-relations calendars. The site no longer generates "estimated" dates (the +91-day rule is gone); a past date is shown as the last report.
- **Loading.** Asset paths are absolute on Cloudflare, so deep links no longer request wrong files; `markets.json` is fetched once per page; company pages request financial files only when the index lists them; the live-price message names the real cause (offline, not shared, or connection blocked).
- **Security.** The admin key is no longer accepted in the URL (open `/api/signups` for a password form); an existing sign-up cannot be overwritten by someone submitting the same email; CSV exports neutralise spreadsheet formulas; `.dev.vars` is excluded from uploads.
- **Labels.** Gold (XAUUSD) is labelled as derived from the GLD ETF.
- **Phones.** Small text is at least 12 px and tap targets at least 32–44 px on screens up to 640 px; no page scrolls sideways at 390 px. Desktop layout is unchanged.
