# RiG Investors: free stock-data integration

Budget: zero. Only free APIs, official filings and calculations done by RiG are used. When a figure cannot be obtained this way, the site says "Not available yet". It never shows an estimate in its place.

## Provider availability matrix

| Provider | Free plan | API key | Limit | Coverage | Public display on the website | Used for | Status |
|---|---|---|---|---|---|---|---|
| **SEC EDGAR** (data.sec.gov) | Yes | No (identifiable User-Agent) | 10 req/s | US-listed SEC filers | Allowed: US government public data | Financial statements, segments, filings, shares outstanding, past report dates | Connected (`build_fundamentals.py`), run by `update_data.py` |
| **filings.xbrl.org** (ESEF annual reports) | Yes | No | Fair use | EU/EEA listed companies, annual reports | Allowed: published company reports, open repository (terms to be confirmed on first run) | Swedish annual statements and ratios | Connected (`build_esef.py`), run by `update_data.py` |
| **Google Finance** via the RiG Google Sheet | Yes | No | Sheet limits | US, Sweden, India, indices, FX, crypto | Shown with attribution, as on the site since launch; Google's terms say the data is for information only, not trading. To be confirmed | Prices, history, technicals, market cap, P/E, EPS, 52-week range | Connected; the sheet is read through its public CSV export |
| **Finnhub** | Yes | Yes | 60/min | US stocks | **Personal use only on the free plan**, as far as known: check before enabling on the public site | Quote, profile, earnings surprises, recommendation trends | Adapter ready; switched on only with the `FINNHUB_KEY` secret |
| **Twelve Data** (Basic) | Yes | Yes | 8/min, 800/day | US equities | Free plan for personal or non-commercial use, as far as known: check before enabling | Quote fallback | Adapter ready; `TWELVEDATA_KEY` |
| **Financial Modeling Prep** | Yes | Yes | 250/day | US symbols | Free plan for personal use, as far as known: check before enabling | Company description, CEO, employees | Adapter ready; `FMP_KEY` |
| **Binance public market data** (data-api.binance.vision) | Yes | No | Generous public limits | BTC/USDT, ETH/USDT | Exchange candles with history; public market data (terms to be confirmed on first run) | Chartogram 1m–1W candles for Bitcoin and Ethereum | Connected through `/api/crypto` (worker/intraday.js), cached 20 s |
| **Intraday recorder** (own data) | Yes | No | Cloudflare cron every 5 min, SQLite Durable Object, 120 days kept | All 81 instruments in the Live tab | Same Google Finance prices as the Live tab, recorded by RiG | Chartogram 5m–4H candles for stocks, indices, forex, metals | Connected through `/api/intraday`; history starts on the day of deployment |
| Stooq, Nasdaq Nordic, BSE/NSE, Yahoo Finance, Screener.in, MarketScreener, Investing.com, Investtech, stockanalysis.com | — | — | — | — | Automated copying or redistribution not permitted, or terms unclear | — | Not used by the website |

Not used, because they are paid-only:
- Finnhub financial statements and consensus estimates
- Twelve Data fundamentals
- FMP premium endpoints

## What the website shows, and where it comes from

| Data | Source | Type |
|---|---|---|
| Income statement, balance sheet and cash flow (annual and quarterly, up to 10 years) | SEC XBRL company facts | Official company-reported |
| Fourth-quarter and cash-flow quarters | Year-to-date subtraction (Q4 = FY − 9M) | Internally calculated, marked **d** |
| Trailing twelve months | Sum of the last four discrete quarters | Internally calculated |
| TTM EPS | FY EPS + current YTD EPS − prior-year YTD EPS | Internally calculated (standard approximation) |
| Segment, product and geographic revenue; segment operating income | Dimensional facts in the latest 10-K and 10-Q XBRL instances | Official company-reported (each table links to its filing) |
| Shares outstanding | `dei:EntityCommonStockSharesOutstanding` (cover page) | Official company-reported |
| Market cap, EV, P/E, P/S, P/B, P/TB, P/CF, P/FCF, EV/EBITDA, EV/EBIT, EV/Revenue, yields, BVPS | Filings + latest close | Internally calculated |
| Margins, growth, ROE, ROA, ROIC, ROCE, turnover, coverage, liquidity, leverage, payout | Filings | Internally calculated |
| Technicals (SMA 20/50/100/200, EMA 20/50/200, RSI 14, MACD, Bollinger, ATR 14), beta, monthly returns | Daily OHLCV from Google Finance | Internally calculated |
| Earnings surprises, recommendation trends | Finnhub free plan (when configured) | Analyst estimates (third-party) |
| Forward P/E, PEG, consensus, price targets | — | Unavailable (needs paid data) |
| CEO, employees, description | FMP free profile (when configured) | Third-party provider |
| Swedish annual statements and ratios | ESEF annual reports via filings.xbrl.org (exact legal-name match) | Official company-reported; ratios internally calculated |
| Swedish quarterly figures, TTM | — | Unavailable: quarterly reports are not published as structured data |
| Market cap, P/E, EPS for companies without official figures (India; Swedish companies not matched) | Google Finance (Live tab); market cap only when it agrees with price × shares within 5% | Third-party, labelled with snapshot date |
| 52-week high and low | Google Finance (Live tab) | Third-party |
| Indian financial statements | — | Unavailable: no free source permits automated use |

**P/Q** is not shown. It has no single, verifiable definition.

## Formulas

All ratios are left blank when a denominator is zero or negative. Balance-sheet averages use the start and end of the year.

- Gross profit = reported, or revenue − cost of revenue (marked calculated)
- EBIT = operating income
- EBITDA = operating income + depreciation and amortisation (from the cash flow statement)
- Total debt = short-term debt (DebtCurrent, or current long-term debt + commercial paper + short-term borrowings) + long-term debt. Leases are excluded and shown separately.
- Net debt = total debt − cash − short-term investments
- Free cash flow = operating cash flow − capital expenditure. Capex is shown as cash paid, a positive number.
- Margins (gross, operating, EBITDA, net, FCF) = item ÷ revenue × 100
- CapEx intensity = capex ÷ revenue × 100
- Cash conversion = OCF ÷ net income
- ROE = net income ÷ average equity
- ROA = net income ÷ average assets
- ROIC = EBIT × (1 − effective tax rate) ÷ average (equity + total debt − cash). Only calculated when the tax rate is between 0 and 60%.
- ROCE = EBIT ÷ average (total assets − current liabilities)
- Interest coverage = EBIT ÷ interest expense
- Current ratio = current assets ÷ current liabilities
- Quick ratio = (cash + short-term investments + receivables) ÷ current liabilities
- Debt to equity = total debt ÷ equity
- Net debt ÷ EBITDA (annual only)
- Equity ratio = equity ÷ total assets
- Payout ratio = dividends paid ÷ net income
- Market cap = latest close × shares outstanding. It is not calculated:
  - when the reporting currency differs from the trading currency (for example TSMC: TWD statements, USD ADR)
  - for Berkshire Hathaway, whose share classes have unequal economic weights
- EV = market cap + total debt − cash − short-term investments
- Valuation multiples use TTM figures where available, otherwise the latest fiscal year. Every row states which.
- Historical P/E, P/S and P/B are calculated only for fiscal-year ends inside the available price history, using that year's weighted diluted shares.
- Technical indicators:
  - RSI and ATR use Wilder smoothing, 14 periods
  - MACD is 12/26 EMA with a 9-period signal
  - Bollinger bands are 20-period SMA ± 2 standard deviations (population)
  - Beta is 1-year daily returns against the S&P 500 (US), OMXS30 (Sweden) or Nifty 50 (India), and needs at least 120 paired days

## Data quality

Every statement value carries:
- its XBRL concept, form, filing date and accession number
- a filing URL, shown as a hover title on each figure and as a "Source filing" link per column

When a period was restated, the latest filing's value is shown and the earlier value is kept in `restated`.

Reconciliation checks run on every build:
- total assets = liabilities and equity
- reported gross profit = revenue − cost of revenue

Failed checks are flagged on the company page. Missing values are `null`, not zero. Annual, quarterly and TTM figures are stored separately and labelled.

## Quotas and caching

- **SEC:** at most 5 requests a second with an identifiable User-Agent. Companies whose latest filing is unchanged are skipped, using `data/fundamentals/_state.json`.
- **Worker adapters:**
  - edge cache: quote 60 s, profile 7 days, estimates 12 h
  - safety budgets below the free limits (Finnhub 40/min, Twelve Data 6/min and 600/day, FMP 200/day), counted in the `UsageStore` Durable Object
  - each visitor is limited to 60 calls a minute
- All of this runs on free Cloudflare features: the Workers free plan, the edge cache and SQLite Durable Objects.

## Intraday candles (Chartogram)

- **Stocks, indices, forex, metals:** a Cloudflare scheduled job (`worker/intraday.js`, every 5 minutes) stores the Live tab's price, cumulative volume and trade time for each instrument. Trade times are converted from each exchange's time zone (New York, Stockholm, India), including daylight-saving changes. Nothing is stored while a market is closed (the trade time does not change). Chartogram builds 5m, 15m, 30m, 1H, 2H and 4H candles from these recordings. A candle contains only the recorded prices (up to ~20 minutes delayed), not every trade, so the app labels them "built from delayed snapshots". 1- and 2-minute candles are not offered for these markets because Google Finance often updates only every few minutes.
- **Bitcoin and Ethereum:** real Binance exchange candles for 1m to 1W (2m is aggregated from 1m). Prices are in USDT, a dollar stablecoin, not exactly USD.
- **Gold (XAUUSD):** the existing live 30-second feed while the page is open.
- Inside claude.ai there is no worker, so only daily and weekly candles (and live gold) are available there.

## How the data is updated

`python3 source/data-scripts/update_data.py` refreshes everything. The GitHub Action `.github/workflows/data-update.yml` runs it twice on weekdays, after the European and US market closes, and commits the new data files; Cloudflare then redeploys the site automatically. Stages:
- `prices`: Google Sheet → `data/stocks.json`, `markets.json`
- `quotes`: Live tab → `data/quotes.json`
- `news`: News, Earnings and Macro tabs → `data/news.json`
- `sec`: SEC EDGAR → `data/fundamentals/<SYM>.json` (US)
- `esef`: filings.xbrl.org → `data/fundamentals/<SYM>.json` (Sweden)

A failing stage keeps the previous files and is recorded in `data/pipeline-status.json`. Which companies get fundamentals is set in `data/pipeline-config.json` (`"pilot"` or `"all"`).

Optional free keys (`FINNHUB_KEY`, `TWELVEDATA_KEY`, `FMP_KEY`) go in Cloudflare → Workers & Pages → rig-investors → Settings → Variables and Secrets, as type **Secret**. Check each provider's terms for public display first. Never commit keys.

See `docs/DATA-AUDIT.md` for the audit, the problems found and the pilot verification steps.

## Verification plan for AAPL, MSFT and META

Once the first build has run, compare the website against these figures from each company's 10-K:

| Company | Fiscal year | Revenue | Net income |
|---|---|---|---|
| Apple | FY2024 | $391,035 m | $93,736 m |
| Microsoft | FY2024 | $245,122 m | $88,136 m |
| Meta | FY2024 | $164,501 m | $62,360 m |

Apple's product-revenue table should list iPhone, Mac, iPad, Wearables and Services, with "Products" detected as a subtotal.
