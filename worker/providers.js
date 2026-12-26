// Free data-provider adapters for RiG Investors (Cloudflare Worker).
//
//   GET /api/providers        provider availability matrix, which keys are configured, today's usage
//   GET /api/quote/:symbol    latest US quote   (Finnhub /quote, else Twelve Data /quote)    cached 60 s
//   GET /api/profile/:symbol  company profile   (Finnhub /stock/profile2, FMP /stable/profile) cached 7 days
//   GET /api/estimates/:symbol analyst data     (Finnhub /stock/earnings + /stock/recommendation) cached 12 h
//
// Only endpoints offered on the providers' FREE plans are used. Keys are Cloudflare secrets
// (FINNHUB_KEY, TWELVEDATA_KEY, FMP_KEY) and never reach the browser. Without a key an endpoint
// answers 501 "not configured" and costs nothing. Every response says where the data came from.
// A Durable Object (UsageStore) counts requests per provider so the site stays well below the
// free limits, and limits each visitor to 60 API calls a minute.
import { DurableObject } from 'cloudflare:workers'

export const MATRIX = [
  { provider: 'SEC EDGAR', url: 'https://www.sec.gov/edgar', free: true, key: false, limit: '10 requests/second, identifiable User-Agent required', coverage: 'US-listed companies filing with the SEC', data: 'Annual and quarterly financial statements (XBRL), filings, company facts, segment and geographic revenue', timing: 'As filed', personalUse: 'Public data', used: 'Primary source for fundamentals (built offline by source/data-scripts/build_fundamentals.py)' },
  { provider: 'Google Finance via Google Sheets', url: 'https://support.google.com/docs/answer/3093281', free: true, key: false, limit: 'Sheet recalculation limits', coverage: 'US, Sweden, India, indices, FX, crypto', data: 'Daily OHLCV history, intraday price (delayed)', timing: 'Up to 20 minutes delayed; daily closes', personalUse: 'Personal use', used: 'Prices, history, technical indicators (existing)' },
  { provider: 'Finnhub (free plan)', url: 'https://finnhub.io/docs/api', free: true, key: true, limit: '60 calls/minute', coverage: 'US stocks on the free plan', data: 'Quote, company profile, earnings surprises, recommendation trends', timing: 'Real-time US quote (IEX/consolidated as offered)', personalUse: 'Free plan for personal use', used: 'Optional: /api/quote, /api/profile, /api/estimates (needs FINNHUB_KEY)' },
  { provider: 'Twelve Data (Basic, free)', url: 'https://twelvedata.com/docs', free: true, key: true, limit: '8 credits/minute, 800/day', coverage: 'US equities on the free plan; many international venues need a paid plan', data: 'Quote, time series', timing: 'Delayed or real-time depending on venue', personalUse: 'Basic plan terms', used: 'Optional fallback for /api/quote (needs TWELVEDATA_KEY)' },
  { provider: 'Financial Modeling Prep (free)', url: 'https://site.financialmodelingprep.com/developer/docs', free: true, key: true, limit: '250 calls/day', coverage: 'US symbols on the free plan', data: 'Company profile (description, CEO, employees)', timing: 'Daily', personalUse: 'Free plan for personal use', used: 'Optional: /api/profile description, CEO and employees (needs FMP_KEY)' },
  { provider: 'filings.xbrl.org (ESEF)', url: 'https://filings.xbrl.org/', free: true, key: false, limit: 'Fair use', coverage: 'European listed companies (ESEF annual reports)', data: 'Annual financial statements in XBRL', timing: 'As filed', personalUse: 'Public', used: 'Not yet connected: proposed free route for Swedish and European fundamentals' },
]
const BUDGET = { finnhub: { perMin: 40, perDay: 20000 }, twelvedata: { perMin: 6, perDay: 600 }, fmp: { perMin: 10, perDay: 200 } }
const SYM = /^[A-Z][A-Z0-9.\-]{0,11}$/

const json = (body, status = 200, maxAge = 0) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': maxAge ? `public, max-age=${maxAge}` : 'no-store' } })

export async function providers(request, env, ctx) {
  const url = new URL(request.url)
  const parts = url.pathname.split('/').filter(Boolean) // api, kind, symbol
  const kind = parts[1]
  const usage = env.USAGE.get(env.USAGE.idFromName('global'))
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
  if (kind === 'providers') {
    const u = await (await usage.fetch('https://do/usage')).json()
    return json({ providers: MATRIX, configured: { finnhub: !!env.FINNHUB_KEY, twelvedata: !!env.TWELVEDATA_KEY, fmp: !!env.FMP_KEY }, budget: BUDGET, usageToday: u })
  }
  const symbol = decodeURIComponent(parts[2] || '').toUpperCase()
  if (!['quote', 'profile', 'estimates'].includes(kind)) return json({ error: 'Not found.' }, 404)
  if (!SYM.test(symbol)) return json({ error: 'Invalid symbol.' }, 400)
  if (/\.(ST|NS|CO|HE|OL)$/.test(symbol)) return json({ error: 'Free provider plans cover US-listed stocks only for this endpoint.', symbol, status: 'unavailable' }, 404)
  const lim = await (await usage.fetch('https://do/visitor?ip=' + encodeURIComponent(ip))).json()
  if (!lim.ok) return json({ error: 'Too many requests. Please wait a minute.' }, 429)

  const cache = caches.default
  const key = new Request(`https://cache.rig/${kind}/${symbol}`)
  const hit = await cache.match(key)
  if (hit) return hit
  const ttl = { quote: 60, profile: 7 * 86400, estimates: 12 * 3600 }[kind]
  const spend = async p => (await (await usage.fetch('https://do/spend?p=' + p + '&min=' + BUDGET[p].perMin + '&day=' + BUDGET[p].perDay)).json()).ok
  const get = async u => { const r = await fetch(u, { headers: { 'user-agent': 'RiG Investors (rig-investors)' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() }
  const fsym = symbol // providers use the dotted class form, e.g. BRK.B
  let body = null
  try {
    if (kind === 'quote') {
      if (env.FINNHUB_KEY && await spend('finnhub')) {
        const q = await get(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(fsym)}&token=${env.FINNHUB_KEY}`)
        if (q && q.c) body = { symbol, price: q.c, change: q.d, changePct: q.dp, open: q.o, high: q.h, low: q.l, prevClose: q.pc, time: q.t ? new Date(q.t * 1000).toISOString() : null, source: 'Finnhub /quote (free plan)', type: 'Third-party provider data' }
      }
      if (!body && env.TWELVEDATA_KEY && await spend('twelvedata')) {
        const q = await get(`https://api.twelvedata.com/quote?symbol=${encodeURIComponent(fsym)}&apikey=${env.TWELVEDATA_KEY}`)
        if (q && q.close && q.status !== 'error') body = { symbol, price: +q.close, change: +q.change, changePct: +q.percent_change, open: +q.open, high: +q.high, low: +q.low, prevClose: +q.previous_close, volume: +q.volume || null, time: q.datetime || null, exchange: q.exchange, source: 'Twelve Data /quote (Basic plan)', type: 'Third-party provider data' }
      }
    } else if (kind === 'profile') {
      body = { symbol, type: 'Third-party provider data' }
      if (env.FINNHUB_KEY && await spend('finnhub')) {
        const p = await get(`https://finnhub.io/api/v1/stock/profile2?symbol=${encodeURIComponent(fsym)}&token=${env.FINNHUB_KEY}`)
        if (p && p.name) Object.assign(body, { name: p.name, country: p.country, exchange: p.exchange, industry: p.finnhubIndustry, ipo: p.ipo, website: p.weburl, marketCapMillions: p.marketCapitalization, sharesOutstandingMillions: p.shareOutstanding, currency: p.currency, sourceProfile: 'Finnhub /stock/profile2 (free plan)' })
      }
      if (env.FMP_KEY && await spend('fmp')) {
        const a = await get(`https://financialmodelingprep.com/stable/profile?symbol=${encodeURIComponent(fsym)}&apikey=${env.FMP_KEY}`)
        const p = Array.isArray(a) ? a[0] : null
        if (p) Object.assign(body, { description: p.description, ceo: p.ceo, employees: p.fullTimeEmployees ? +p.fullTimeEmployees : null, sector: p.sector, beta: p.beta, sourceDescription: 'Financial Modeling Prep /stable/profile (free plan)' })
      }
      if (!body.sourceProfile && !body.sourceDescription) body = null
    } else if (kind === 'estimates') {
      if (env.FINNHUB_KEY && await spend('finnhub')) {
        const [e, r] = await Promise.all([
          get(`https://finnhub.io/api/v1/stock/earnings?symbol=${encodeURIComponent(fsym)}&token=${env.FINNHUB_KEY}`),
          spend('finnhub').then(ok => ok ? get(`https://finnhub.io/api/v1/stock/recommendation?symbol=${encodeURIComponent(fsym)}&token=${env.FINNHUB_KEY}`) : [])])
        body = { symbol, type: 'Analyst estimates (third-party)', source: 'Finnhub /stock/earnings and /stock/recommendation (free plan)',
          earnings: (e || []).slice(0, 8).map(x => ({ period: x.period, actualEPS: x.actual, estimateEPS: x.estimate, surprise: x.surprise, surprisePct: x.surprisePercent })),
          recommendations: (r || []).slice(0, 4).map(x => ({ period: x.period, strongBuy: x.strongBuy, buy: x.buy, hold: x.hold, sell: x.sell, strongSell: x.strongSell })) }
      }
    }
  } catch (err) {
    return json({ error: 'Provider request failed.', detail: String(err.message || err).slice(0, 120), symbol }, 502)
  }
  if (!body) {
    const configured = kind === 'quote' ? (env.FINNHUB_KEY || env.TWELVEDATA_KEY) : kind === 'profile' ? (env.FINNHUB_KEY || env.FMP_KEY) : env.FINNHUB_KEY
    return json({ error: configured ? 'No data from the free provider for this symbol, or the safety budget is used up.' : 'Not configured: add a free provider key as a Cloudflare secret.', symbol, status: 'unavailable' }, configured ? 404 : 501)
  }
  body.retrieved = new Date().toISOString()
  const res = json(body, 200, ttl)
  ctx.waitUntil(cache.put(key, res.clone()))
  return res
}

export class UsageStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec('CREATE TABLE IF NOT EXISTS calls (p TEXT, at INTEGER)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS visits (ip TEXT, at INTEGER)')
  }
  async fetch(request) {
    const url = new URL(request.url), now = Date.now()
    if (url.pathname === '/visitor') {
      this.sql.exec('DELETE FROM visits WHERE at < ?', now - 60_000)
      const ip = url.searchParams.get('ip')
      const n = this.sql.exec('SELECT COUNT(*) AS n FROM visits WHERE ip = ?', ip).one().n
      if (n >= 60) return Response.json({ ok: false })
      this.sql.exec('INSERT INTO visits (ip, at) VALUES (?, ?)', ip, now)
      return Response.json({ ok: true })
    }
    if (url.pathname === '/spend') {
      const p = url.searchParams.get('p'), perMin = +url.searchParams.get('min'), perDay = +url.searchParams.get('day')
      this.sql.exec('DELETE FROM calls WHERE at < ?', now - 86_400_000)
      const m = this.sql.exec('SELECT COUNT(*) AS n FROM calls WHERE p = ? AND at > ?', p, now - 60_000).one().n
      const d = this.sql.exec('SELECT COUNT(*) AS n FROM calls WHERE p = ?', p).one().n
      if (m >= perMin || d >= perDay) return Response.json({ ok: false })
      this.sql.exec('INSERT INTO calls (p, at) VALUES (?, ?)', p, now)
      return Response.json({ ok: true })
    }
    if (url.pathname === '/usage') {
      this.sql.exec('DELETE FROM calls WHERE at < ?', now - 86_400_000)
      const rows = this.sql.exec('SELECT p, COUNT(*) AS n FROM calls GROUP BY p').toArray()
      return Response.json(Object.fromEntries(rows.map(r => [r.p, r.n])))
    }
    return new Response('Not found', { status: 404 })
  }
}
