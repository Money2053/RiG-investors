// Intraday data for Chartogram, on free Cloudflare features only.
//
// 1. Recorder (scheduled every 5 minutes): reads the public RiG Google Sheet's Live tab (Google Finance,
//    up to ~20 minutes delayed) and stores one price per instrument per new trade time in a SQLite
//    Durable Object. Nothing is stored while a market is closed (the trade time does not change).
//    GET /api/intraday?sym=AAPL&tf=5m   -> candles built from those recordings (5m to 4H)
//    GET /api/intraday?status=1         -> when recording started, how many prices are stored
// 2. Crypto (Binance public market data, free, no key): real exchange candles with history.
//    GET /api/crypto?sym=BTCUSD&tf=1m   -> BTC/USDT or ETH/USDT candles, 1m to 1W
//
// Candles from the recorder contain only the recorded prices, not every trade, so they are labelled
// "built from delayed snapshots" in the app. No price is ever estimated or filled in.

import { DurableObject } from 'cloudflare:workers'

const SHEET = '1hjo5mjIxOV5JFsRx2A0Vgww3Pao6o_mOswtXhDwpaqg'
const LIVE_CSV = `https://docs.google.com/spreadsheets/d/${SHEET}/gviz/tq?tqx=out:csv&headers=1&sheet=Live&range=A1:K82`
const TF = { '1m': 60, '2m': 120, '5m': 300, '15m': 900, '30m': 1800, '1H': 3600, '2H': 7200, '4H': 14400, '1D': 86400, '1W': 604800 }
const REC_TF = ['5m', '15m', '30m', '1H', '2H', '4H']                       // recorded every 5 minutes: nothing finer is meaningful
const WINDOW = { '5m': 10, '15m': 25, '30m': 45, '1H': 90, '2H': 90, '4H': 90 } // days of recordings per timeframe
const KEEP_DAYS = 120
const json = (o, status = 200, cache = 'no-store') => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache, 'access-control-allow-origin': '*' } })

// ---------- time zones: Google Finance gives each trade time in its exchange's local time ----------
const zoneOf = sym => /\.ST$/.test(sym) || sym === 'OMXS30' ? 'Europe/Stockholm'
  : /\.NS$/.test(sym) || sym === 'NIFTY50' ? 'Asia/Kolkata'
  : /^(EURUSD|USDSEK|EURSEK|BTCUSD|ETHUSD|XAUUSD)$/.test(sym) ? null      // 24-hour markets: use the recording time
  : 'America/New_York'
function zoneOffset(utcMs, zone) {                                          // minutes the zone is ahead of UTC at that moment
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(utcMs)).map(x => [x.type, x.value]))
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(utcMs / 60000) * 60000) / 60000
}
function localToUtc(text, zone) {                                           // '2026-12-24 13:05' in zone -> unix seconds
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(text || ''); if (!m) return null
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
  let utc = guess - zoneOffset(guess, zone) * 60000
  utc = guess - zoneOffset(utc, zone) * 60000                               // second pass settles daylight-saving edges
  return Math.floor(utc / 1000)
}

function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++ } else q = false } else cell += c }
    else if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = '' }
    else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}

// ---------- recorder: runs from the Worker's scheduled() handler ----------
export async function recordLive(env) {
  const r = await fetch((env.LIVE_CSV_URL || LIVE_CSV) + '&t=' + Date.now(), { headers: { 'user-agent': 'RiG Investors intraday recorder' } })  // LIVE_CSV_URL: local testing only
  if (!r.ok) throw new Error('Live tab HTTP ' + r.status)
  const text = await r.text()
  if (text.trimStart().startsWith('<')) throw new Error('Live tab is not shared publicly')
  const rows = parseCsv(text).slice(1)
  const now = Math.floor(Date.now() / 1000), out = []
  for (const c of rows) {
    const sym = (c[0] || '').trim(), price = parseFloat(String(c[2]).replace(/,/g, '')), vol = parseFloat(String(c[8]).replace(/,/g, ''))
    if (!sym || !isFinite(price) || price <= 0) continue
    const zone = zoneOf(sym)
    let t = zone ? localToUtc(c[9], zone) : Math.floor(now / 60) * 60
    if (t == null || t > now + 300 || t < now - 4 * 86400) continue         // unreadable or stale trade time: skip, never guess
    out.push([sym, t, price, isFinite(vol) ? vol : null])
  }
  if (!out.length) throw new Error('no prices in the Live tab')
  const stub = env.INTRADAY.get(env.INTRADAY.idFromName('main'))
  return stub.fetch('https://intraday/record', { method: 'POST', body: JSON.stringify(out) }).then(x => x.json())
}

// ---------- Binance crypto candles ----------
const BINANCE = { BTCUSD: 'BTCUSDT', ETHUSD: 'ETHUSDT' }
const BIN_TF = { '1m': '1m', '2m': '1m', '5m': '5m', '15m': '15m', '30m': '30m', '1H': '1h', '2H': '2h', '4H': '4h', '1D': '1d', '1W': '1w' }
async function crypto(url, ctx) {
  const sym = (url.searchParams.get('sym') || '').toUpperCase(), tf = url.searchParams.get('tf') || '1H'
  if (!BINANCE[sym] || !BIN_TF[tf]) return json({ error: 'Supported: sym=BTCUSD or ETHUSD, tf=' + Object.keys(BIN_TF).join(',') }, 400)
  const key = new Request(`https://cache.rig/crypto/${sym}/${tf}`), cache = caches.default
  const hit = await cache.match(key); if (hit) return hit
  const api = `https://data-api.binance.vision/api/v3/klines?symbol=${BINANCE[sym]}&interval=${BIN_TF[tf]}&limit=1000`
  const r = await fetch(api, { headers: { 'user-agent': 'RiG Investors' } }).catch(() => null)
  if (!r || !r.ok) return json({ error: 'Binance market data is not reachable right now', status: r?.status ?? 0 }, 502)
  let candles = (await r.json()).map(k => ({ time: Math.floor(k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }))
  if (tf === '2m') candles = bucket(candles.map(c => [c.time, c]), 120, true)
  const res = json({ sym, tf, source: `Binance ${BINANCE[sym].replace('USDT', '/USDT')} (data-api.binance.vision), exchange candles; USDT is a dollar stablecoin, not exactly USD`, retrieved: new Date().toISOString(), candles }, 200, 'public, max-age=20')
  ctx.waitUntil(cache.put(key, res.clone()))
  return res
}

// group [time, candle] or [time, price, cumVolume] rows into fixed-size buckets
function bucket(rows, size, isCandle = false) {
  const out = []; let prevVol = null, prevDay = null
  for (const r of rows) {
    const t = Math.floor(r[0] / size) * size
    let o, h, l, c, v
    if (isCandle) ({ open: o, high: h, low: l, close: c, volume: v } = r[1])
    else {
      o = h = l = c = r[1]
      const day = Math.floor(r[0] / 86400), cum = r[2]
      v = cum == null ? 0 : prevVol != null && day === prevDay && cum >= prevVol ? cum - prevVol : 0 // cumulative day volume -> volume since the last recording
      prevVol = cum; prevDay = day
    }
    const last = out[out.length - 1]
    if (last && last.time === t) { last.high = Math.max(last.high, h); last.low = Math.min(last.low, l); last.close = c; last.volume += v }
    else out.push({ time: t, open: o, high: h, low: l, close: c, volume: v })
  }
  return out
}

export async function intraday(request, env, ctx) {
  const url = new URL(request.url)
  if (url.pathname.startsWith('/api/crypto')) return crypto(url, ctx)
  if (!env.INTRADAY) return json({ error: 'Intraday storage is not configured' }, 501)
  const stub = env.INTRADAY.get(env.INTRADAY.idFromName('main'))
  if (url.searchParams.get('status')) return stub.fetch('https://intraday/status')
  const sym = (url.searchParams.get('sym') || '').toUpperCase(), tf = url.searchParams.get('tf') || '1H'
  if (!/^[A-Z0-9&.\-]{1,14}$/.test(sym) || !REC_TF.includes(tf)) return json({ error: 'Use sym=<symbol>&tf=' + REC_TF.join(',') }, 400)
  const key = new Request(`https://cache.rig/intraday/${encodeURIComponent(sym)}/${tf}`), cache = caches.default
  const hit = await cache.match(key); if (hit) return hit
  const res = await stub.fetch(`https://intraday/candles?sym=${encodeURIComponent(sym)}&tf=${tf}`)
  const out = new Response(res.body, res); out.headers.set('cache-control', 'public, max-age=60')
  if (res.ok) ctx.waitUntil(cache.put(key, out.clone()))
  return out
}

export class IntradayStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec('CREATE TABLE IF NOT EXISTS ticks (sym TEXT NOT NULL, t INTEGER NOT NULL, p REAL NOT NULL, v REAL, PRIMARY KEY (sym, t)) WITHOUT ROWID')
    this.sql.exec('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)')
  }
  async fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === '/record') {
      const rows = await request.json(); let added = 0
      for (const [sym, t, p, v] of rows) {
        const last = this.sql.exec('SELECT t, p FROM ticks WHERE sym = ? ORDER BY t DESC LIMIT 1', sym).toArray()[0]
        if (last && last.t >= t) continue                                  // same or older trade time: market closed or no new trade
        this.sql.exec('INSERT OR IGNORE INTO ticks (sym, t, p, v) VALUES (?, ?, ?, ?)', sym, t, p, v); added++
      }
      const now = Math.floor(Date.now() / 1000)
      this.sql.exec('DELETE FROM ticks WHERE t < ?', now - KEEP_DAYS * 86400)
      if (!this.sql.exec("SELECT v FROM meta WHERE k = 'since'").toArray()[0]) this.sql.exec("INSERT INTO meta (k, v) VALUES ('since', ?)", new Date().toISOString())
      this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('last', ?)", new Date().toISOString())
      return json({ ok: true, received: rows.length, added })
    }
    if (url.pathname === '/status') {
      const m = Object.fromEntries(this.sql.exec('SELECT k, v FROM meta').toArray().map(r => [r.k, r.v]))
      const n = this.sql.exec('SELECT COUNT(*) AS n, COUNT(DISTINCT sym) AS s FROM ticks').one()
      return json({ since: m.since || null, lastRecording: m.last || null, prices: n.n, instruments: n.s, timeframes: REC_TF, every: '5 minutes' })
    }
    if (url.pathname === '/candles') {
      const sym = url.searchParams.get('sym'), tf = url.searchParams.get('tf')
      const from = Math.floor(Date.now() / 1000) - WINDOW[tf] * 86400
      const rows = this.sql.exec('SELECT t, p, v FROM ticks WHERE sym = ? AND t >= ? ORDER BY t', sym, from).toArray().map(r => [r.t, r.p, r.v])
      const since = this.sql.exec("SELECT v FROM meta WHERE k = 'since'").toArray()[0]?.v || null
      return json({ sym, tf, since, recorded: rows.length, source: 'Google Finance prices from the RiG Google Sheet, recorded every 5 minutes (up to about 20 minutes delayed). Each candle contains only the recorded prices, not every trade.', candles: bucket(rows, TF[tf]) })
    }
    return json({ error: 'not found' }, 404)
  }
}
