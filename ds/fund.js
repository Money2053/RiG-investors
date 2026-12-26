// RiG Investors fundamentals layer for company research pages.
// Reads data/fundamentals/<SYMBOL>.json (built from SEC EDGAR filings, or ESEF annual reports for Swedish companies, by
// source/data-scripts/build_fundamentals.py) and fills the existing company-page tabs
// using the existing components. If no file exists for a company, the page is left exactly
// as it was. Price-dependent ratios are calculated here from the latest close.
(() => {
  const C = window.RIGC
  const { esc, num, pct, fdate, tag, lineChart, drawCharts, short, H, table } = C
  const cache = new Map()
  const UNEQUAL_CLASSES = { 'BRK.B': 'Berkshire Hathaway has Class A and Class B shares with different economic weights, so price × shares outstanding would be wrong.' }
  let qP = null
  const loadQuotes = () => qP || (qP = fetch('data/quotes.json').then(r => r.ok ? r.json() : null).catch(() => null))
  let idxP = null
  const loadIndex = () => idxP || (idxP = fetch('data/fundamentals/index.json').then(r => r.ok ? r.json() : null).catch(() => null))
  // only request files the index lists as built, so pages never ask for files that do not exist
  const loadF = sym => { if (!cache.has(sym)) cache.set(sym, loadIndex().then(ix => ix?.companies?.[sym]?.status === 'ok' ? fetch('data/fundamentals/' + encodeURIComponent(sym) + '.json').then(r => r.ok ? r.json() : null) : null).catch(() => null)); return cache.get(sym) }
  let ohlcv = null
  const loadOHLCV = () => ohlcv ??= fetch('data/stocks.json').then(r => r.json()).then(j => Object.fromEntries(j.stocks.map(s => [s.s, s]))).catch(() => ({}))

  // ---------- formatting ----------
  const M = (v, cur) => v == null ? '<span class="na">–</span>' : (Math.abs(v) >= 1e9 ? (v / 1e9).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' bn' : Math.abs(v) >= 1e6 ? (v / 1e6).toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' m' : v.toLocaleString('en-US', { maximumFractionDigits: 2 }))
  const P = v => v == null ? '<span class="na">–</span>' : v.toFixed(1) + '%'
  const X = (v, d = 2) => v == null || !isFinite(v) ? '<span class="na">–</span>' : v.toFixed(d) + '×'
  const R = (v, d = 2) => v == null ? '<span class="na">–</span>' : v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d })
  const ratio = (a, b) => a == null || b == null || b <= 0 ? null : a / b
  const last = arr => { if (!arr) return [null, -1]; for (let i = arr.length - 1; i >= 0; i--) if (arr[i] != null) return [arr[i], i]; return [null, -1] }
  const srcTitle = s => s ? `${s.concept} · ${s.form} filed ${s.filed}` : ''

  // ---------- technical indicators (end-of-day data) ----------
  function technicals(rows) {
    const c = rows.map(r => r[4]), h = rows.map(r => r[2]), l = rows.map(r => r[3]), n = c.length
    const sma = k => n >= k ? c.slice(-k).reduce((a, b) => a + b, 0) / k : null
    const emaSeries = k => { if (n < k) return null; let e = c.slice(0, k).reduce((a, b) => a + b, 0) / k; const out = Array(k - 1).fill(null); out.push(e); const a = 2 / (k + 1); for (let i = k; i < n; i++) { e = c[i] * a + e * (1 - a); out.push(e) } return out }
    const ema = k => { const s = emaSeries(k); return s ? s[s.length - 1] : null }
    let g = 0, ls = 0; for (let i = 1; i <= 14 && i < n; i++) { const d = c[i] - c[i - 1]; d > 0 ? g += d : ls -= d }
    let ag = g / 14, al = ls / 14; for (let i = 15; i < n; i++) { const d = c[i] - c[i - 1]; ag = (ag * 13 + Math.max(d, 0)) / 14; al = (al * 13 + Math.max(-d, 0)) / 14 }
    const rsi = n > 15 ? (al === 0 ? 100 : 100 - 100 / (1 + ag / al)) : null
    const e12 = emaSeries(12), e26 = emaSeries(26)
    const macdLine = e12 && e26 ? c.map((_, i) => e12[i] != null && e26[i] != null ? e12[i] - e26[i] : null) : null
    let macd = null, signal = null
    if (macdLine) { const v = macdLine.filter(x => x != null); if (v.length >= 9) { let s = v.slice(0, 9).reduce((a, b) => a + b, 0) / 9; for (let i = 9; i < v.length; i++) s = v[i] * 0.2 + s * 0.8; macd = v[v.length - 1]; signal = s } }
    const m20 = sma(20), sd = n >= 20 ? Math.sqrt(c.slice(-20).reduce((a, b) => a + (b - m20) ** 2, 0) / 20) : null
    let atr = null
    if (n > 15) { const tr = []; for (let i = 1; i < n; i++) tr.push(Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1]))); atr = tr.slice(0, 14).reduce((a, b) => a + b, 0) / 14; for (let i = 14; i < tr.length; i++) atr = (atr * 13 + tr[i]) / 14 }
    return { sma20: m20, sma50: sma(50), sma100: sma(100), sma200: sma(200), ema20: ema(20), ema50: ema(50), ema200: ema(200), rsi, macd, signal, hist: macd != null && signal != null ? macd - signal : null, bbUp: m20 != null ? m20 + 2 * sd : null, bbLow: m20 != null ? m20 - 2 * sd : null, atr, last: c[n - 1], n }
  }
  function returnsTable(rows) {
    const byM = {}; for (const r of rows) byM[r[0].slice(0, 7)] = r[4]
    const months = Object.keys(byM).sort(); const mret = []
    for (let i = 1; i < months.length; i++) mret.push([months[i], (byM[months[i]] / byM[months[i - 1]] - 1) * 100])
    return mret.slice(-12)
  }
  function beta(x, idx) {
    if (!idx) return null
    const m = new Map(idx.d.map(r => [r[0], r[1]])); const pairs = []
    const rows = x.d.slice(-253)
    for (let i = 1; i < rows.length; i++) { const a0 = rows[i - 1], a1 = rows[i], b0 = m.get(a0[0]), b1 = m.get(a1[0]); if (a0[1] && a1[1] && b0 && b1) pairs.push([a1[1] / a0[1] - 1, b1 / b0 - 1]) }
    if (pairs.length < 120) return null
    const mx = pairs.reduce((a, p) => a + p[0], 0) / pairs.length, my = pairs.reduce((a, p) => a + p[1], 0) / pairs.length
    const cov = pairs.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0), vr = pairs.reduce((a, p) => a + (p[1] - my) ** 2, 0)
    return { value: cov / vr, n: pairs.length }
  }

  // ---------- valuation from filings + latest price ----------
  function valuation(f, x) {
    const out = { ok: false, why: null }
    if (!f) { out.why = 'No financial statements for this company.'; return out }
    if (f.currency !== x.cur) { out.why = `Financial statements are in ${f.currency} while the share trades in ${x.cur}; RiG does not mix currencies.`; return out }
    if (UNEQUAL_CLASSES[x.t]) { out.why = UNEQUAL_CLASSES[x.t]; return out }
    if (!f.shares?.value) { out.why = 'Shares outstanding are not reported in the filings.'; return out }
    const T = f.ttm?.items || {}, A = f.annual.items, Q = f.quarterly.items
    const fyIdx = f.annual.periods.length - 1
    const pick = k => T[k] != null ? [T[k], 'TTM'] : (A[k]?.[fyIdx] != null ? [A[k][fyIdx], 'FY'] : [null, null])
    const bal = k => { const [v] = last(Q[k]); return v != null ? v : last(A[k])[0] }
    const price = x.k.last, shares = f.shares.value, mcap = price * shares
    const [rev, revB] = pick('revenue'), [ni, niB] = pick('netIncome'), [ocf, ocfB] = pick('operatingCashFlow'), [fcf, fcfB] = pick('freeCashFlow'), [ebitda, ebitdaB] = pick('ebitda'), [ebit, ebitB] = pick('operatingIncome')
    const eps = T.epsDiluted ?? A.epsDiluted?.[fyIdx] ?? null, epsB = T.epsDiluted != null ? 'TTM' : 'FY'
    const equity = bal('equity'), debt = bal('totalDebt'), cash = bal('cash'), sti = bal('shortTermInvestments') || 0, tang = bal('tangibleEquity')
    const ev = debt != null && cash != null ? mcap + debt - cash - sti : null
    const dps = last(A.dividendPerShare)[0]
    Object.assign(out, { ok: true, price, shares, mcap, ev, sharesDate: f.shares.date, rows: [
      ['Market capitalisation', M(mcap), `Latest close ${num(price)} × ${shares.toLocaleString('en-US')} shares (${f.shares.concept}, ${fdate(f.shares.date)})${f.origin === 'esef' ? '. All share classes are valued at this share’s price; Swedish A and B shares usually trade close together' : ''}`],
      ['Enterprise value', M(ev), 'Market cap + total debt − cash − short-term investments (latest balance sheet; leases excluded)'],
      ['P/E', X(ratio(price, eps)), `Price ÷ diluted EPS (${epsB}${epsB === 'TTM' ? ': ' + esc(f.ttm.epsMethod || '') : ''})`],
      ['P/S', X(ratio(mcap, rev)), `Market cap ÷ revenue (${revB})`],
      ['P/B', X(ratio(mcap, equity)), 'Market cap ÷ shareholders’ equity (latest balance sheet)'],
      ['Price to tangible book', X(ratio(mcap, tang)), 'Market cap ÷ (equity − goodwill − intangible assets)'],
      ['P/CF', X(ratio(mcap, ocf)), `Market cap ÷ operating cash flow (${ocfB})`],
      ['P/FCF', X(ratio(mcap, fcf)), `Market cap ÷ free cash flow (${fcfB}; FCF = operating cash flow − capital expenditure)`],
      ['EV/EBITDA', X(ratio(ev, ebitda)), `EV ÷ EBITDA (${ebitdaB}; EBITDA = operating income + depreciation and amortisation)`],
      ['EV/EBIT', X(ratio(ev, ebit)), `EV ÷ operating income (${ebitB})`],
      ['EV/Revenue', X(ratio(ev, rev)), `EV ÷ revenue (${revB})`],
      ['Earnings yield', P(ni != null && mcap > 0 ? ni / mcap * 100 : null), `Net income (${niB}) ÷ market cap`],
      ['FCF yield', P(fcf != null && mcap > 0 ? fcf / mcap * 100 : null), `Free cash flow (${fcfB}) ÷ market cap`],
      ['Dividend yield', P(dps != null ? dps / price * 100 : null), 'Dividends declared per share in the latest fiscal year ÷ latest close'],
      ['Book value per share', R(equity != null ? equity / shares : null), 'Shareholders’ equity ÷ shares outstanding'],
      ['Forward P/E, PEG', tag('n'), 'Needs analyst forecasts, which are not available from a free verified source'],
    ], pe: ratio(price, eps), ps: ratio(mcap, rev), pb: ratio(mcap, equity), evEbitda: ratio(ev, ebitda), fcfYield: fcf != null && mcap > 0 ? fcf / mcap * 100 : null, divYield: dps != null ? dps / price * 100 : null, rev, ni, eps, ebitda })
    // historical valuation where the price history covers a fiscal-year end
    const hist = []
    f.annual.periods.forEach((p, i) => {
      const row = x.d.filter(r => r[0] <= p.end && r[1] != null).pop(); if (!row || (Date.parse(p.end) - Date.parse(row[0])) / 864e5 > 7) return
      const sh = A.sharesDiluted?.[i]; if (!sh) return
      const mc = row[1] * sh
      hist.push([p.label + ' (' + fdate(p.end) + ')', num(row[1]), X(ratio(row[1], A.epsDiluted?.[i])), X(ratio(mc, A.revenue?.[i])), X(ratio(mc, A.equity?.[i]))])
    })
    out.hist = hist
    return out
  }

  // ---------- statements table ----------
  const ROWS = [
    ['Income statement'], ['revenue', 'Revenue'], ['costOfRevenue', 'Cost of revenue'], ['grossProfit', 'Gross profit'], ['rnd', 'Research and development'], ['sga', 'Selling, general and administrative'], ['opex', 'Operating expenses'], ['operatingIncome', 'Operating income (EBIT)'], ['depreciationAmortization', 'Depreciation and amortisation'], ['ebitda', 'EBITDA (calculated)'], ['interestExpense', 'Interest expense'], ['pretaxIncome', 'Income before tax'], ['incomeTax', 'Income tax'], ['netIncome', 'Net income'], ['epsBasic', 'EPS, basic', 'ps'], ['epsDiluted', 'EPS, diluted', 'ps'], ['sharesDiluted', 'Weighted diluted shares', 'sh'],
    ['Balance sheet'], ['totalAssets', 'Total assets'], ['currentAssets', 'Current assets'], ['cash', 'Cash and cash equivalents'], ['shortTermInvestments', 'Short-term investments'], ['receivables', 'Accounts receivable'], ['inventory', 'Inventory'], ['ppe', 'Property, plant and equipment'], ['goodwill', 'Goodwill'], ['intangibles', 'Intangible assets'], ['totalLiabilities', 'Total liabilities'], ['currentLiabilities', 'Current liabilities'], ['payables', 'Accounts payable'], ['shortTermDebt', 'Short-term debt'], ['longTermDebt', 'Long-term debt'], ['totalDebt', 'Total debt (calculated)'], ['operatingLeaseLiability', 'Operating lease liabilities'], ['equity', 'Shareholders’ equity'], ['retainedEarnings', 'Retained earnings'], ['treasuryStock', 'Treasury stock'], ['netDebt', 'Net debt (calculated)'], ['workingCapital', 'Working capital (calculated)'],
    ['Cash flow statement'], ['operatingCashFlow', 'Cash from operations'], ['changeWorkingCapital', 'Change in operating capital (as tagged: + = increase, uses cash)'], ['changeReceivables', 'Change in receivables'], ['changeInventory', 'Change in inventory'], ['changePayables', 'Change in payables'], ['capex', 'Capital expenditure (cash paid)'], ['acquisitions', 'Acquisitions'], ['purchasesOfInvestments', 'Purchases of investments'], ['assetSaleProceeds', 'Proceeds from asset sales'], ['debtIssued', 'Debt issued'], ['debtRepaid', 'Debt repaid'], ['shareIssuance', 'Shares issued'], ['buybacks', 'Share buybacks'], ['dividendsPaid', 'Dividends paid'], ['netChangeInCash', 'Net change in cash'], ['beginningCash', 'Beginning cash (incl. restricted)'], ['endingCash', 'Ending cash (incl. restricted)'], ['freeCashFlow', 'Free cash flow (calculated)'], ['dividendPerShare', 'Dividends per share', 'ps'],
  ]
  const MROWS = [['Profitability and quality'], ['grossMargin', 'Gross margin', '%'], ['operatingMargin', 'Operating margin', '%'], ['ebitdaMargin', 'EBITDA margin', '%'], ['netMargin', 'Net margin', '%'], ['fcfMargin', 'FCF margin', '%'], ['capexIntensity', 'CapEx intensity', '%'], ['cashConversion', 'Cash conversion (OCF ÷ net income)', 'x'], ['roe', 'ROE (avg equity)', '%'], ['roa', 'ROA (avg assets)', '%'], ['roic', 'ROIC (NOPAT ÷ avg invested capital)', '%'], ['roce', 'ROCE (EBIT ÷ avg capital employed)', '%'], ['assetTurnover', 'Asset turnover', 'x'], ['interestCoverage', 'Interest coverage (EBIT ÷ interest)', 'x'], ['effectiveTaxRate', 'Effective tax rate', '%'],
    ['Balance-sheet strength'], ['currentRatio', 'Current ratio', 'x'], ['quickRatio', 'Quick ratio', 'x'], ['debtToEquity', 'Debt to equity', 'x'], ['netDebtToEbitda', 'Net debt ÷ EBITDA', 'x'], ['equityRatio', 'Equity ratio', '%'],
    ['Growth (vs prior year)'], ['revenueGrowth', 'Revenue growth', '%'], ['grossProfitGrowth', 'Gross profit growth', '%'], ['operatingIncomeGrowth', 'Operating income growth', '%'], ['ebitdaGrowth', 'EBITDA growth', '%'], ['netIncomeGrowth', 'Net income growth', '%'], ['epsGrowth', 'EPS growth', '%'], ['dividendGrowth', 'Dividend-per-share growth', '%'], ['shareCountChange', 'Change in diluted shares', '%'], ['payoutRatio', 'Payout ratio (dividends ÷ net income)', '%']]
  function statements(f, mode) {
    if (mode === 'ttm') {
      const T = f.ttm?.items || {}
      if (!f.ttm?.periods?.length) return '<p class="note">Trailing twelve months cannot be calculated reliably: four consecutive quarters are not available.</p>'
      const rows = ROWS.filter(r => r.length > 1 && T[r[0]] !== undefined).map(([k, l, t]) => [l, t === 'ps' ? R(T[k]) : M(T[k])])
      return `<p class="note">TTM = ${esc(f.ttm.periods.join(' + '))}. ${esc(f.ttm.method)} Balance-sheet items are the latest quarter. EPS: ${esc(f.ttm.epsMethod || '')}.</p>` + table(['Item', `TTM to ${fdate(f.ttm.end)} (${f.currency})`], rows)
    }
    if (mode === 'quarterly' && !f.quarterly?.periods?.length) return `<p class="note">${f.origin === 'esef' ? 'Quarterly figures are not available: Swedish companies publish structured (ESEF) data only for their annual reports.' : 'No quarterly figures were found in the filings.'}</p>`
    const blk = mode === 'quarterly' ? f.quarterly : f.annual
    const per = blk.periods.slice(mode === 'quarterly' ? -8 : -8)
    const off = blk.periods.length - per.length
    const head = `<tr><th>${esc(f.currency)}</th>${per.map(p => `<th class="r">${esc(p.label)}<br><small>${fdate(p.end)}</small></th>`).join('')}</tr>`
    const met = f.metrics[mode]
    let body = ''
    for (const r of [...ROWS, ...MROWS]) {
      if (r.length === 1) { body += `<tr class="grp"><th colspan="${per.length + 1}">${esc(r[0])}</th></tr>`; continue }
      const [k, l, t] = r, isM = met && k in met
      const vals = isM ? met[k] : blk.items[k]; if (!vals || vals.slice(off).every(v => v == null)) continue
      body += `<tr><td>${esc(l)}</td>${per.map((_, j) => { const i = off + j, v = vals[i]; const s = !isM && blk.src?.[k]?.[i]; const d = !isM && (blk.derived?.[k]?.[i] || blk.calc?.[k]?.[i]); const cell = isM ? (t === 'x' ? X(v) : P(v)) : t === 'ps' ? R(v) : t === 'sh' ? M(v) : M(v); return `<td class="r num"${s ? ` title="${esc(srcTitle(s))}"` : ''}>${cell}${d ? '<sup class="dv" title="Derived: annual minus nine months, or difference of year-to-date figures">d</sup>' : ''}</td>` }).join('')}</tr>`
    }
    const srcRow = `<tr class="srcrow"><td>Source filing</td>${per.map((_, j) => { const s = blk.src?.revenue?.[off + j] || blk.src?.netIncome?.[off + j] || blk.src?.totalAssets?.[off + j]; return `<td class="r">${s?.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.form)} ↗</a>` : '–'}</td>` }).join('')}</tr>`
    return `<div class="tscroll tall"><table class="ftable stmt"><thead>${head}</thead><tbody>${body}${srcRow}</tbody></table></div><p class="note">Figures in ${esc(f.currency)}; “bn” = billions, “m” = millions. Hover a figure for its XBRL concept and filing. <sup class="dv">d</sup> = derived, not reported separately (for example the fourth quarter = full year − nine months). Ratios use average balance-sheet values where marked “avg” and are left blank when a denominator is zero or negative.</p>`
  }

  // ---------- render into the existing company page ----------
  async function enhance(x, D, host) {
    const [f, OH, QJ] = await Promise.all([loadF(x.t), loadOHLCV(), loadQuotes()])
    const q = QJ?.quotes?.[x.t]
    if (!document.body.contains(host)) return
    const oh = OH[x.t]
    if (!Object.keys(OH).length) {  // the daily price file did not load: say so and offer a retry instead of leaving gaps
      host.querySelector('#cp-overview')?.insertAdjacentHTML('beforeend', `<div class="err-st" role="alert" id="fund-err"><b>Market data and technical indicators could not be loaded.</b><p>The daily price file did not arrive. Check your connection and try again.</p><button class="btn sm" type="button">Retry</button></div>`)
      host.querySelector('#fund-err button')?.addEventListener('click', () => location.reload())
    }
    // market data and technicals (all companies; end-of-day)
    if (oh?.rows?.length > 30) {
      const t = technicals(oh.rows), r = oh.rows, lr = r[r.length - 1], pr = r[r.length - 2]
      const avgVol = r.slice(-31, -1).reduce((a, z) => a + (z[5] || 0), 0) / 30
      const b = beta(x, D.by.SPX && x.m === 'US' ? D.by.SPX : x.m === 'Sweden' ? D.by.OMXS30 : x.m === 'India' ? D.by.NIFTY50 : null)
      const mret = returnsTable(r)
      const ov = host.querySelector('#cp-overview')
      ov?.insertAdjacentHTML('beforeend', `<div class="grid2"><div class="card"><div class="ch"><h3>Market data</h3>${tag('v')}</div><dl class="kv">
        <div><dt>Last close</dt><dd class="num">${num(lr[4])} ${esc(x.cur)}</dd></div><div><dt>Previous close</dt><dd class="num">${num(pr[4])}</dd></div><div><dt>Change</dt><dd>${pct((lr[4] / pr[4] - 1) * 100, 2)} (${(lr[4] - pr[4] >= 0 ? '+' : '−') + num(Math.abs(lr[4] - pr[4]))})</dd></div><div><dt>Open</dt><dd class="num">${num(lr[1])}</dd></div><div><dt>Day high / low</dt><dd class="num">${num(lr[2])} / ${num(lr[3])}</dd></div><div><dt>Volume</dt><dd class="num">${lr[5] ? lr[5].toLocaleString('en-US') : '–'}</dd></div><div><dt>Average volume (30 sessions)</dt><dd class="num">${avgVol ? Math.round(avgVol).toLocaleString('en-US') : '–'}</dd></div><div><dt>Beta (1 year, daily, vs ${x.m === 'US' ? 'S&P 500' : x.m === 'Sweden' ? 'OMXS30' : 'Nifty 50'})</dt><dd class="num">${b ? b.value.toFixed(2) + ' <small>' + b.n + ' days</small>' : '–'}</dd></div>${q ? `${!f && q.marketcap && q.marketcapConsistent ? `<div><dt>Market capitalisation</dt><dd class="num">${M(q.marketcap)} ${esc(q.currency || x.cur)}</dd></div>` : ''}${!f && q.pe ? `<div><dt>P/E (Google Finance)</dt><dd class="num">${X(q.pe, 1)}</dd></div>` : ''}${!f && q.eps ? `<div><dt>EPS (Google Finance)</dt><dd class="num">${R(q.eps)}</dd></div>` : ''}` : ''}</dl><p class="note">Session ${fdate(lr[0])}, end-of-day data from Google Finance; not real-time. Beta is a RiG calculation.${q && !f && (q.pe || q.eps || q.marketcapConsistent) ? ` ${[q.marketcap && q.marketcapConsistent && 'Market cap', q.pe && 'P/E', q.eps && 'EPS'].filter(Boolean).join(', ')}: Google Finance (third-party), snapshot ${fdate((QJ.asof || '').slice(0, 10))}.` : ''}${q ? `${!f && q.marketcap && !q.marketcapConsistent ? ' Google Finance’s market cap does not match its own price × share count (often several share classes), so it is not shown.' : ''}` : ''}${f ? ' Market cap, P/E and EPS are calculated from official filings (Valuation tab), so Google Finance’s versions are not shown.' : ''}</p></div>
        <div class="card"><div class="ch"><h3>Technical indicators</h3>${tag('c')}</div><dl class="kv">
        <div><dt>SMA 20 / 50</dt><dd class="num">${num(t.sma20)} / ${num(t.sma50)}</dd></div><div><dt>SMA 100 / 200</dt><dd class="num">${num(t.sma100)} / ${t.sma200 ? num(t.sma200) : '–'}</dd></div><div><dt>EMA 20 / 50</dt><dd class="num">${num(t.ema20)} / ${num(t.ema50)}</dd></div><div><dt>EMA 200</dt><dd class="num">${t.ema200 ? num(t.ema200) : '–'}</dd></div><div><dt>RSI 14 (Wilder)</dt><dd class="num">${t.rsi?.toFixed(1)}</dd></div><div><dt>MACD 12/26/9</dt><dd class="num">${R(t.macd)} · signal ${R(t.signal)} · hist ${R(t.hist)}</dd></div><div><dt>Bollinger 20, 2σ</dt><dd class="num">${num(t.bbLow)} – ${num(t.bbUp)}</dd></div><div><dt>ATR 14 (Wilder)</dt><dd class="num">${num(t.atr)} (${(t.atr / t.last * 100).toFixed(1)}%)</dd></div></dl>
        <p class="note">Calculated from ${t.n} daily sessions (high, low, close). Moving averages need as many sessions as their length. Monthly returns: ${mret.slice(-6).map(([m, v]) => `${m.slice(5)}/${m.slice(2, 4)} ${pct(v)}`).join(' · ')}</p></div></div>`)
    }
    if (!f) {
      // Until official figures exist, fill the key-figure boxes from the Google Finance snapshot (labelled, consistent values only)
      if (q) {
        const when = fdate((QJ.asof || '').slice(0, 10)), put = (label, val, basis) => {
          const box = [...host.querySelectorAll('.kpis2 .kpi.na')].find(e => e.querySelector('span')?.textContent === label)
          if (box && val) { box.classList.remove('na'); box.querySelector('b').className = 'num'; box.querySelector('b').innerHTML = val; box.querySelector('em').innerHTML = `${basis} · Google Finance (third-party), ${when}` }
        }
        if (q.marketcapConsistent) put('Market capitalisation', M(q.marketcap) + ' <small>' + esc(q.currency || x.cur) + '</small>', 'Price × shares')
        if (q.pe) put('P/E ratio', X(q.pe, 1), 'Price ÷ EPS')
        if (q.eps) put('EPS (TTM)', R(q.eps), 'Earnings per share')
      }
      const fin = host.querySelector('#cp-financials .callout')
      if (fin && x.m !== 'US') fin.innerHTML = `${tag('n')} <span>${x.m === 'Sweden' ? 'Swedish financial statements are read from official ESEF annual reports (filings.xbrl.org). No report has been matched to this company yet (companies registered outside Sweden, such as ABB and AstraZeneca, do not file Swedish ESEF reports), so nothing is shown rather than unverified figures.' : `For ${({ India: 'Indian' })[x.m] || esc(C.MKT[x.m])} companies no free, verified structured source of financial statements is connected yet, so nothing is shown rather than unverified figures.`}</span>`
      return
    }
    const v = valuation(f, x), A = f.annual, Q = f.quarterly, T = f.ttm?.items || {}, fy = A.periods.length - 1
    const fyLabel = A.periods[fy]?.label
    const ES = f.origin === 'esef'
    const SRC = ES ? 'ESEF annual reports' : 'SEC filings', SRCR = ES ? 'figures from the ESEF annual reports' : 'SEC-reported figures'
    const lastRep = ES ? f.filings?.[0] : f.filings?.find(z => /10-[KQ]|20-F/.test(z.form))
    // header facts
    const sub = host.querySelector('.co-sub.small')
    if (sub && ES) sub.innerHTML = `${esc(x.cls?.[1] || '')} · Legal name: ${esc(f.name || '–')}${f.lei ? ` · <a href="${esc(f.sources.lei)}" target="_blank" rel="noopener noreferrer">LEI ${esc(f.lei)} ↗</a>` : ''}`
    else if (sub) sub.innerHTML = `${esc(x.cls?.[1] || '')} · SEC industry: ${esc(f.industry || '–')} · ${f.headquarters ? 'HQ ' + esc(f.headquarters) + ' · ' : ''}${f.website ? `<a href="${esc(/^https?:/.test(f.website) ? f.website : 'https://' + f.website)}" target="_blank" rel="noopener noreferrer">Website ↗</a>` : 'Website: not listed in SEC data'}`
    // key metrics strip
    const kp = host.querySelector('.kpis2')
    if (kp) {
      const cell = (l, val, sub2, t2 = 'c') => `<div class="kpi"><span>${l}</span><b class="num">${val}</b><em>${sub2} ${tag(t2)}</em></div>`
      const revG = f.metrics.annual.revenueGrowth[fy]
      kp.innerHTML = kp.querySelector('.kpi.main').outerHTML +
        cell('Market capitalisation', v.ok ? M(v.mcap) : '–', v.ok ? `${f.currency} · shares ${fdate(v.sharesDate)}` : esc(v.why || '').slice(0, 40), v.ok ? 'c' : 'n') +
        cell(T.revenue != null ? 'Revenue (TTM)' : 'Revenue (latest year)', M(T.revenue ?? A.items.revenue[fy]), T.revenue != null ? 'to ' + fdate(f.ttm.end) : fyLabel, 'v') +
        cell('Revenue growth', P(revG), fyLabel + ' vs prior year') +
        cell(T.netIncome != null ? 'Net income (TTM)' : 'Net income (latest year)', M(T.netIncome ?? A.items.netIncome[fy]), T.netIncome != null ? 'to ' + fdate(f.ttm.end) : fyLabel, 'v') +
        cell('P/E ratio', v.ok ? X(v.pe, 1) : '–', `Price ÷ diluted EPS (${T.epsDiluted != null ? 'TTM' : esc(fyLabel || 'FY')})`, v.ok && v.pe != null ? 'c' : 'n') +
        cell(T.epsDiluted != null ? 'EPS, diluted (TTM)' : 'EPS, diluted (latest year)', R(T.epsDiluted ?? A.items.epsDiluted[fy]), T.epsDiluted != null ? 'TTM' : fyLabel, T.epsDiluted != null ? 'c' : 'v') +
        cell('Dividend yield', v.ok && v.divYield != null ? P(v.divYield) : '–', (ES ? 'paid during ' : '') + fyLabel + (ES ? '' : ' dividends declared'), v.ok && v.divYield != null ? 'c' : 'n')
    }
    // fundamentals facts
    const fund = host.querySelector('#cp-overview .fund dl')
    if (fund && ES) fund.insertAdjacentHTML('beforeend', `<div><dt>Legal name (filer)</dt><dd>${esc(f.name || '–')}</dd></div><div><dt>LEI</dt><dd>${f.lei ? `<a href="${esc(f.sources.lei)}" target="_blank" rel="noopener noreferrer">${esc(f.lei)} ↗</a>` : '–'}</dd></div><div><dt>Fiscal year</dt><dd>${esc(A.periods[fy] ? fdate(A.periods[fy].start) + ' – ' + fdate(A.periods[fy].end) : '–')}</dd></div><div><dt>Share count used</dt><dd>${f.shares ? f.shares.value.toLocaleString('en-US') + ' <small>weighted average diluted, ' + esc(fyLabel || '') + '</small>' : '–'}</dd></div><div><dt>CEO, employees, description</dt><dd>${tag('n')}</dd></div>`)
    else if (fund) fund.insertAdjacentHTML('beforeend', `<div><dt>SEC industry (SIC ${esc(f.sic || '')})</dt><dd>${esc(f.industry || '–')}</dd></div><div><dt>Headquarters</dt><dd>${esc(f.headquarters || '–')}</dd></div><div><dt>Fiscal year ends</dt><dd>${f.fiscalYearEnd ? esc(f.fiscalYearEnd.slice(0, 2) + '/' + f.fiscalYearEnd.slice(2)) + ' (MM/DD)' : '–'}</dd></div><div><dt>Shares outstanding</dt><dd>${f.shares ? f.shares.value.toLocaleString('en-US') + ' <small>' + fdate(f.shares.date) + '</small>' : '–'}</dd></div><div><dt>CEO, employees, description</dt><dd>${tag('n')}</dd></div><div><dt>SEC CIK</dt><dd><a href="${esc(f.sources.edgar)}" target="_blank" rel="noopener noreferrer">${esc(f.cik)} ↗</a></dd></div>`)
    // financials tab
    const finP = host.querySelector('#cp-financials')
    const ser = (blk, k) => blk.periods.map((p, i) => [p.end, blk.items[k]?.[i] ?? null])
    const mser = (blk, mode, k) => blk.periods.map((p, i) => [p.end, f.metrics[mode][k]?.[i] ?? null])
    const ann = A.periods.length >= 2
    finP.innerHTML = `<div class="callout">${tag('v')} <span>${ES ? `Official figures from ${esc(f.name)}’s annual reports in ESEF format (IFRS, inline XBRL), collected by filings.xbrl.org; retrieved ${fdate(f.retrieved.slice(0, 10))}. Latest annual report: fiscal year ending ${fdate(lastRep?.report)}. Annual figures only: Swedish quarterly reports are not published as structured data, so quarterly and TTM figures are not available.` : `Official figures from ${esc(f.name)}’s SEC filings (XBRL), retrieved ${fdate(f.retrieved.slice(0, 10))}. Latest filing: ${esc(lastRep?.form || '')} filed ${fdate(lastRep?.filed)}.`} Calculated rows are marked.</span></div>
      <div class="tabs pills" role="tablist" id="st-tabs"><button type="button" data-m="annual" aria-selected="true">Annual</button><button type="button" data-m="quarterly" aria-selected="false">Quarterly</button><button type="button" data-m="ttm" aria-selected="false">Trailing twelve months</button></div><div id="st-body">${statements(f, 'annual')}</div>
      ${ann ? `<div class="grid2"><div class="card">${lineChart({ series: [{ name: 'Revenue', color: '#4C8DFF', rows: ser(A, 'revenue') }, { name: 'Net income', color: '#36B58A', rows: ser(A, 'netIncome') }, { name: 'EBITDA', color: '#F2B84B', dash: 1, rows: ser(A, 'ebitda') }], title: 'Revenue, EBITDA and net income (annual)', unit: f.currency, source: ES ? 'ESEF annual reports. EBITDA calculated.' : 'SEC filings, annual reports (10-K / 20-F). EBITDA calculated.' })}</div>
      <div class="card">${lineChart({ series: [{ name: 'Gross margin', color: '#4C8DFF', rows: mser(A, 'annual', 'grossMargin') }, { name: 'Operating margin', color: '#F2B84B', rows: mser(A, 'annual', 'operatingMargin') }, { name: 'Net margin', color: '#36B58A', rows: mser(A, 'annual', 'netMargin') }], title: 'Profit margins (annual)', unit: '% of revenue', source: 'Calculated from ' + SRCR + '.' })}</div>
      <div class="card">${lineChart({ series: [{ name: 'Operating cash flow', color: '#4C8DFF', rows: ser(A, 'operatingCashFlow') }, { name: 'Free cash flow', color: '#36B58A', rows: ser(A, 'freeCashFlow') }, { name: 'Capital expenditure', color: '#E56A72', dash: 1, rows: ser(A, 'capex') }], title: 'Cash flow (annual)', unit: f.currency, source: SRC + '; FCF = operating cash flow − capital expenditure.' })}</div>
      <div class="card">${lineChart({ series: [{ name: 'Cash and equivalents', color: '#36B58A', rows: ser(A, 'cash') }, { name: 'Total debt', color: '#E56A72', rows: ser(A, 'totalDebt') }, { name: 'Net debt', color: '#F2B84B', dash: 1, rows: ser(A, 'netDebt') }], title: 'Cash and debt (fiscal year end)', unit: f.currency, source: SRC + ' (balance sheets); total debt = short-term + long-term debt, leases excluded.' })}</div></div>` : ''}`
    const stt = finP.querySelector('#st-tabs')
    stt.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; stt.querySelectorAll('button').forEach(o => o.setAttribute('aria-selected', String(o === b))); finP.querySelector('#st-body').innerHTML = statements(f, b.dataset.m) }
    // valuation tab
    const valP = host.querySelector('#cp-valuation')
    valP.innerHTML = v.ok ? `<div class="callout">${tag('c')} <span>Calculated by RiG from ${SRCR} and the latest close (${num(v.price)} ${esc(x.cur)}, ${fdate(x.k.date)}). Each row states its period and formula. No analyst estimates are used.</span></div>${table(['Metric', 'Value', 'Period and basis'], v.rows.map(r => [`<b>${r[0]}</b>`, r[1], `<span class="note">${r[2]}</span>`]))}
      ${v.hist.length ? `<h3 class="sub-h">Historical valuation at fiscal-year ends</h3>${table(['Fiscal year end', 'Close', 'P/E', 'P/S', 'P/B'], v.hist)}<p class="note">Only fiscal years whose year-end falls inside the available price history (${fdate(x.d[0][0])} onwards) are shown. Market cap uses weighted diluted shares for that year.</p>` : `<p class="note">Historical valuation needs prices at past fiscal-year ends; the available price history starts ${fdate(x.d[0][0])}, so no full fiscal year is covered yet.</p>`}`
      : `<div class="callout cw">${tag('n')} <span>${esc(v.why)}</span></div>`
    // growth tab
    const grP = host.querySelector('#cp-growth')
    const gm = f.metrics.annual, per = A.periods
    grP.insertAdjacentHTML('beforeend', `<div class="card"><div class="ch"><h3>Business growth (annual, as reported)</h3>${tag('c')}</div>${table(['Fiscal year', 'Revenue', 'Revenue growth', 'Net income growth', 'EPS (diluted)', 'EPS growth', 'FCF'], per.map((p, i) => [esc(p.label), M(A.items.revenue[i]), P(gm.revenueGrowth[i]), P(gm.netIncomeGrowth[i]), R(A.items.epsDiluted[i]), P(gm.epsGrowth[i]), M(A.items.freeCashFlow[i])]).reverse())}<p class="note">Growth versus the prior fiscal year. Left blank when the prior value is zero or negative. Analyst growth forecasts are not available from free verified sources.</p></div>`)
    grP.querySelector('.card .vtag.n')?.closest('.card')?.remove()
    // risks tab: balance-sheet and financial-risk indicators
    const rk = host.querySelector('#cp-risks'), m = f.metrics.annual
    const tenK = ES ? f.filings?.[0] : f.filings?.find(z => /^(10-K|20-F)/.test(z.form))
    rk.insertAdjacentHTML('afterbegin', `<div class="card"><div class="ch"><h3>Financial risk indicators (${esc(fyLabel || '')})</h3>${tag('c')}</div><ul class="risk">
      <li><b>Debt to equity</b><span>${X(m.debtToEquity[fy])}</span></li><li><b>Net debt ÷ EBITDA</b><span>${X(m.netDebtToEbitda[fy])}${A.items.netDebt[fy] != null && A.items.netDebt[fy] < 0 ? ' (net cash position)' : ''}</span></li>
      <li><b>Interest coverage</b><span>${X(m.interestCoverage[fy], 1)}</span></li><li><b>Current ratio / quick ratio</b><span>${X(m.currentRatio[fy])} / ${X(m.quickRatio[fy])}</span></li>
      <li><b>Change in diluted share count</b><span>${P(m.shareCountChange[fy])}</span></li><li><b>Free cash flow</b><span>${M(A.items.freeCashFlow[fy])} ${esc(f.currency)}</span></li></ul><p class="note">Calculated from the latest annual report. Thresholds are not judgements; compare with peers in the Competitors tab.</p></div>
      ${tenK ? `<div class="card"><div class="ch"><h3>Risk factors disclosed by the company</h3>${tag('v')}</div><p>${esc(f.name)} lists its principal risks (business, competition, regulation, litigation, debt) ${ES ? 'in the risk section of its annual report' : 'in Item 1A of its annual report'}. <a href="${esc(tenK.url)}" target="_blank" rel="noopener noreferrer">Read ${esc(tenK.form)} filed ${fdate(tenK.filed)} ↗</a></p><p class="note">Company disclosure, not RiG analysis. RiG summaries of these risks are not yet written.</p></div>` : ''}`)
    // research tab: KPIs, coverage, checks, filings
    const rs = host.querySelector('#cp-research')
    const segHtml = f.segments?.length ? f.segments.map(s => `<div class="card seg"><div class="ch"><h3>${esc(s.metric)}</h3>${tag('v')}</div><p class="note">${s.period.type === 'annual' ? 'Fiscal year' : 'Quarter'} ${fdate(s.period.start)} – ${fdate(s.period.end)} · ${esc(s.unit)} · <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.form)} filed ${fdate(s.filed)} ↗</a> · extracted ${fdate(s.extracted)}</p>${table(['Member', 'Value', 'Share'], s.members.filter(z => !z.subtotal).map(z => [esc(z.label), M(z.value), s.consolidatedTotal ? P(z.value / s.consolidatedTotal * 100) : '–']))}${s.note ? `<p class="note">${esc(s.note)} (not double-counted).</p>` : ''}${s.reconciles === false && !s.note ? '<p class="note">Members overlap or do not cover the whole company, so they do not add up to the consolidated total.</p>' : ''}</div>`).join('') : '<p class="note">No segment, product or geographic breakdowns were found in the latest XBRL filings.</p>'
    const valCov = v.ok ? { 'P/E': v.pe != null ? 'Calculated' : 'Unavailable', 'P/B': v.pb != null ? 'Calculated' : 'Unavailable', 'EV/EBITDA': v.evEbitda != null ? 'Calculated' : 'Unavailable', 'Market capitalisation': 'Calculated' } : { 'Valuation metrics': 'Unavailable' }
    const cov = { ...f.coverage, ...valCov }
    const fails = (f.checks || []).filter(c => c.status !== 'pass')
    rs.insertAdjacentHTML('afterbegin', `<h3 class="sub-h">Company-specific KPIs and segments</h3><p class="note">Extracted automatically from the XBRL data of ${esc(f.name)}’s latest ${ES ? 'annual reports' : 'annual and quarterly filings'}. Operating KPIs that companies publish only in press releases or presentations (for example user numbers) are not extracted yet.</p><div class="grid2">${segHtml}</div>
      <div class="grid2"><div class="card"><div class="ch"><h3>Data coverage report</h3></div>${table(['Data', 'Status'], Object.entries(cov).map(([k, s]) => [esc(k), `<span class="badge ${s === 'Unavailable' ? '' : 'up'}">${esc(s)}</span>`]))}<p class="note">Based on the data actually retrieved for this company.</p></div>
      <div class="card"><div class="ch"><h3>Data quality checks</h3></div><p>${(f.checks || []).length} reconciliation checks: ${(f.checks || []).length - fails.length} passed${fails.length ? `, <b>${fails.length} flagged</b>` : ''}.</p>${fails.length ? table(['Check', 'Period', 'Detail'], fails.slice(0, 8).map(c => [esc(c.check), esc(c.period), esc(c.detail)])) : ''}${f.restated?.length ? `<p class="note">${f.restated.length} figure(s) were restated in later filings; the latest filed value is shown. Example: ${esc(f.restated[0].item)} for ${esc(String(f.restated[0].period))} changed from ${M(f.restated[0].old)} to ${M(f.restated[0].new)}.</p>` : '<p class="note">No restatements detected.</p>'}</div></div>
      <div class="card"><div class="ch"><h3>${ES ? 'Annual reports used (ESEF)' : 'Recent SEC filings'}</h3>${tag('v')}</div><ul class="nlist">${(f.filings || []).slice(0, 10).map(z => `<li><a href="${esc(z.url)}" target="_blank" rel="noopener noreferrer">${esc(z.form)}${z.desc ? ' · ' + esc(z.desc) : ''} ↗</a><span>Filed ${fdate(z.filed)}${z.report ? ' · period ' + fdate(z.report) : ''}</span></li>`).join('')}</ul></div>`)
    const mb = rs.querySelector('.method-box dl')
    if (mb) mb.insertAdjacentHTML('afterbegin', `<div><dt>Financial statements</dt><dd>${ES ? 'ESEF annual reports via filings.xbrl.org' : 'SEC EDGAR XBRL company facts'} (official company-reported data), retrieved ${fdate(f.retrieved.slice(0, 10))}; reporting currency ${esc(f.currency)}</dd></div>`)
    // competitors: fundamental peer table
    const comp = host.querySelector('#cp-competitors')
    const peers = (D.sectors.find(s => s.id === x.cls?.[0])?.list || []).filter(p => p.m === x.m)
    const pf = await Promise.all(peers.map(p => loadF(p.t).then(ff => [p, ff])))
    const rows2 = pf.filter(([, ff]) => ff).map(([p, ff]) => { const vv = valuation(ff, p), fi = ff.annual.periods.length - 1, mm = ff.metrics.annual, TT = ff.ttm?.items || {}; return [`<a href="${H('/research/company/' + C.slug(p.t))}">${esc(short(p.t))}</a>${p.t === x.t ? ' ★' : ''}`, vv.ok ? M(vv.mcap) : '–', M(TT.revenue ?? ff.annual.items.revenue[fi]), P(mm.revenueGrowth[fi]), M(TT.netIncome ?? ff.annual.items.netIncome[fi]), R(TT.epsDiluted ?? ff.annual.items.epsDiluted[fi]), M(TT.ebitda ?? ff.annual.items.ebitda[fi]), P(mm.operatingMargin[fi]), P(mm.netMargin[fi]), P(mm.roe[fi]), P(mm.roic[fi]), X(mm.debtToEquity[fi]), vv.ok ? X(vv.pe, 1) : '–', vv.ok ? X(vv.ps, 1) : '–', vv.ok ? X(vv.pb, 1) : '–', vv.ok ? X(vv.evEbitda, 1) : '–', vv.ok ? P(vv.fcfYield) : '–', vv.ok ? P(vv.divYield) : '–', esc(ff.currency)] })
    if (rows2.length > 1) comp.insertAdjacentHTML('beforeend', `<div class="card"><div class="ch"><h3>Fundamental peer comparison</h3>${tag('c')}</div>${table(['Company', 'Market cap', 'Revenue', 'Rev. growth', 'Net income', 'EPS', 'EBITDA', 'Op. margin', 'Net margin', 'ROE', 'ROIC', 'D/E', 'P/E', 'P/S', 'P/B', 'EV/EBITDA', 'FCF yield', 'Div. yield', 'Currency'], rows2)}<p class="note">${ES ? 'Swedish peers in the same RiG sector with ESEF data (annual figures).' : 'US peers in the same RiG sector with SEC data.'} Revenue, net income, EPS and EBITDA are TTM where available, otherwise the latest fiscal year; margins, ROE, ROIC and D/E are latest fiscal year. Fiscal years end in different months, and banks and insurers define revenue differently, so compare like with like.</p></div>`)
    drawCharts(host)
    providerData(x, host)
  }
  // optional third-party data through the site's own API (Cloudflare only; needs free keys as secrets)
  async function providerData(x, host) {
    const rs = host.querySelector('#cp-research'); if (!rs) return
    const note = '<p class="note">Third-party provider data, shown separately from SEC-reported figures.</p>'
    if (!window.RIG?.PATHS) { rs.insertAdjacentHTML('beforeend', `<div class="card"><div class="ch"><h3>Analyst estimates</h3>${tag('n')}</div><p class="note">Analyst estimates come from an optional free provider through the RiG website’s server, which is not available in this view.</p></div>`); return }
    const get = u => fetch(u).then(async r => ({ ok: r.ok, status: r.status, j: await r.json().catch(() => ({})) })).catch(() => ({ ok: false, status: 0, j: {} }))
    const [pr, es] = await Promise.all([get('/api/profile/' + encodeURIComponent(x.t)), get('/api/estimates/' + encodeURIComponent(x.t))])
    if (!document.body.contains(host)) return
    if (pr.ok && (pr.j.description || pr.j.ceo || pr.j.employees)) {
      const fund = host.querySelector('#cp-overview .fund')
      fund?.insertAdjacentHTML('afterend', `<div class="card"><div class="ch"><h3>Company profile</h3><span class="vtag e">Third-party data</span></div>${pr.j.description ? `<p>${esc(pr.j.description)}</p>` : ''}<dl class="kv">${pr.j.ceo ? `<div><dt>CEO</dt><dd>${esc(pr.j.ceo)}</dd></div>` : ''}${pr.j.employees ? `<div><dt>Employees</dt><dd>${pr.j.employees.toLocaleString('en-US')}</dd></div>` : ''}${pr.j.ipo ? `<div><dt>IPO date</dt><dd>${fdate(pr.j.ipo)}</dd></div>` : ''}</dl><p class="note">Source: ${esc([pr.j.sourceDescription, pr.j.sourceProfile].filter(Boolean).join('; '))}, retrieved ${fdate((pr.j.retrieved || '').slice(0, 10))}.</p></div>`)
    }
    let html
    if (es.ok && (es.j.earnings?.length || es.j.recommendations?.length)) {
      html = `${es.j.earnings?.length ? table(['Quarter', 'Actual EPS', 'Estimate', 'Surprise'], es.j.earnings.map(e => [fdate(e.period), R(e.actualEPS), R(e.estimateEPS), e.surprisePct != null ? pct(e.surprisePct) : '–'])) : ''}${es.j.recommendations?.length ? table(['Month', 'Strong buy', 'Buy', 'Hold', 'Sell', 'Strong sell'], es.j.recommendations.map(r => [fdate(r.period), r.strongBuy, r.buy, r.hold, r.sell, r.strongSell])) : ''}<p class="note">Source: ${esc(es.j.source)}, retrieved ${fdate((es.j.retrieved || '').slice(0, 10))}. Consensus forecasts and price targets are not available on free plans and are not shown.</p>`
    } else html = `<p class="note">${es.status === 501 ? 'Not configured: the free Finnhub key has not been added to the site yet.' : 'Unavailable for this company from free sources.'} RiG does not create its own consensus estimates or price targets.</p>`
    rs.insertAdjacentHTML('beforeend', `<div class="card"><div class="ch"><h3>Analyst estimates and earnings surprises</h3><span class="vtag e">Analyst estimates · third-party</span></div>${note}${html}</div>`)
  }
  window.RIGF = { enhance, technicals, valuation, loadF }
})()
