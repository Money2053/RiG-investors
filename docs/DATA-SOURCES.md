# RiG Investors: free stock-data integration

Budget: zero. Only free APIs, official filings and calculations done by RiG are used. When a figure cannot be obtained this way, the site says "Not available yet". It never shows an estimate in its place.

## Provider availability matrix

| Provider | Free plan | API key | Limit | Coverage | Timing | Used for | Status |
|---|---|---|---|---|---|---|---|
| **SEC EDGAR** (data.sec.gov) | Yes | No (identifiable User-Agent) | 10 req/s | US-listed SEC filers | As filed | Financial statements, segments, filings, shares outstanding | Builder written (`source/data-scripts/build_fundamentals.py`); needs a runner, see below |
| **Google Finance** via the RiG Google Sheet | Yes | No | Sheet limits | US, Sweden, India, indices, FX, crypto | Daily OHLCV; intraday ≤20 min delayed | Prices, history, technical indicators, beta | Live (existing) |
| **Finnhub** | Yes (personal use) | Yes | 60/min | US stocks | Real-time US quote | Quote, profile, earnings surprises, recommendation trends | Adapter live at `/api/quote`, `/api/profile`, `/api/estimates`; activates with the `FINNHUB_KEY` secret |
| **Twelve Data** (Basic) | Yes | Yes | 8/min, 800/day | US equities (many international venues are paid) | Depends on venue | Quote fallback | Adapter live; activates with `TWELVEDATA_KEY` |
| **Financial Modeling Prep** | Yes (personal use) | Yes | 250/day | US symbols | Daily | Company description, CEO, employees (`/stable/profile`) | Adapter live; activates with `FMP_KEY` |
| **filings.xbrl.org** (ESEF) | Yes | No | Fair use | European annual reports | As filed | Swedish and European statements | Not connected yet: proposed free route |
| Stooq, Nasdaq Nordic, BSE/NSE | Terms or scraping restrictions | — | — | — | — | — | Not used |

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
| Swedish, Indian and Danish fundamentals | — | Unavailable: no verified free structured source connected yet |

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

## Setup still needed

1. **Run the SEC builder on a schedule.** I prepared a GitHub Action, but it is not added to the repository: the automated agent was not allowed to push a workflow that commits to `main` by itself.
   - To enable it, add `.github/workflows/fundamentals.yml` with the content below, or ask Claude to add it after approving.
   - Or run `python3 source/data-scripts/build_fundamentals.py` on any computer with internet access and commit `data/fundamentals/`.
2. **Optional free keys.** Create free accounts at finnhub.io, twelvedata.com and financialmodelingprep.com. Add the keys in Cloudflare → Workers & Pages → rig-investors → Settings → Variables and Secrets, as type **Secret**, named `FINNHUB_KEY`, `TWELVEDATA_KEY` and `FMP_KEY`. Never commit keys.

```yaml
name: SEC fundamentals
on:
  schedule: [{ cron: '23 6 * * 1-6' }]
  workflow_dispatch:
permissions: { contents: write }
concurrency: { group: fundamentals, cancel-in-progress: false }
jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 40
    steps:
      - uses: actions/checkout@v4
      - run: python3 source/data-scripts/build_fundamentals.py
        env: { SEC_USER_AGENT: 'RiG Investors research (github.com/Money2053/RiG-investors) rig-investors@users.noreply.github.com' }
      - run: |
          git config user.name rig-data-bot; git config user.email rig-data-bot@users.noreply.github.com
          git add data/fundamentals; git diff --cached --quiet && exit 0
          git commit -m "Fundamentals update from SEC EDGAR"; git push
```

## Verification plan for AAPL, MSFT and META

Once the first build has run, compare the website against these figures from each company's 10-K:

| Company | Fiscal year | Revenue | Net income |
|---|---|---|---|
| Apple | FY2024 | $391,035 m | $93,736 m |
| Microsoft | FY2024 | $245,122 m | $88,136 m |
| Meta | FY2024 | $164,501 m | $62,360 m |

Apple's product-revenue table should list iPhone, Mac, iPad, Wearables and Services, with "Products" detected as a subtotal.
