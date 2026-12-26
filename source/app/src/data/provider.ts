import type { Candle, Quote, Timeframe } from '../types'
import { registerReal } from './symbols'
import { TF_SECONDS } from '../types'
import { LIVE_SYMBOL, liveTicks, onTick, tickCandles, liveRow, onLiveRows, startLive, type LiveRow } from './live'

/**
 * Market data contract. The UI only talks to this interface, so a live
 * provider (broker API, websocket feed) can be added later without
 * touching chart or panel components. All data is real: there is no simulator.
 */
export interface MarketDataProvider {
  readonly name: string
  readonly live: boolean
  /** Loads anything the provider needs before first use. */
  init(): Promise<void>
  /** Timeframes this provider can serve for a symbol. */
  timeframes(symbol: string): Timeframe[]
  /** Short description of where a symbol's data comes from, shown in the UI. */
  sourceOf(symbol: string, tf?: Timeframe): string
  getHistory(symbol: string, tf: Timeframe): Promise<Candle[]>
  /** Streams updates to the newest bar (same time = update, new time = new bar). */
  subscribeBars(symbol: string, tf: Timeframe, onBar: (c: Candle) => void): () => void
  getQuote(symbol: string): Quote
  /** Called about once a second with every quote that changed. */
  subscribeQuotes(onQuotes: (q: Quote[]) => void): () => void
}


// ---------- real daily history from the Google Sheet (via data/stocks.json) ----------
export interface RealStock { s: string; n: string; m: string; cur: string; kind: 'ohlcv' | 'hlc' | 'close' | 'spot'; ratio?: number; spot?: number; spotAt?: string; rows: [string, number, number, number, number, number][] }
export interface RealData { asof: string; source: string; stocks: RealStock[] }

const dayTime = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 1000

export function toWeekly(d: Candle[]): Candle[] {
  const out: Candle[] = []
  for (const c of d) {
    const day = Math.floor(c.time / 86400); const dow = (day + 3) % 7 // 0 = Monday
    const wk = (day - dow) * 86400
    const last = out[out.length - 1]
    if (last && last.time === wk) { last.high = Math.max(last.high, c.high); last.low = Math.min(last.low, c.low); last.close = c.close; last.volume += c.volume }
    else out.push({ time: wk, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume })
  }
  return out
}

export class SheetProvider implements MarketDataProvider {
  readonly name = 'Sheet data'
  readonly live = false
  /** Stocks only (US, Sweden, India). The course uses these. */
  data: RealData | null = null
  /** Forex, crypto, indices and metal ETFs. */
  markets: RealStock[] = []
  private map = new Map<string, RealStock>()
  constructor(private url: string) {}
  async init() {
    if (this.data) return
    try {
      const r = await fetch(this.url); if (!r.ok) throw new Error(String(r.status))
      const all: RealData = await r.json()
      const STOCK = new Set(['US', 'Sweden', 'India'])
      this.data = { ...all, stocks: all.stocks.filter(s => STOCK.has(s.m)) }
      this.markets = all.stocks.filter(s => !STOCK.has(s.m))
      for (const s of all.stocks) this.map.set(s.s.toUpperCase(), s)
      registerReal(all.stocks.map(s => ({ s: s.s, n: s.n, m: s.m, cur: s.cur, last: s.rows[s.rows.length - 1][4] })))
    } catch { this.data = { asof: '', source: '', stocks: [] } }
  }
  has(symbol: string) { return this.map.has(symbol.toUpperCase()) }
  stock(symbol: string) { return this.map.get(symbol.toUpperCase()) }
  timeframes(): Timeframe[] { return ['1D', '1W'] }
  sourceOf(symbol: string) {
    const s = this.stock(symbol)!
    const last = s.rows[s.rows.length - 1][0]
    if (s.kind === 'spot') return `Live spot gold (api.gold-api.com via the Google Sheet, every 30 s). Daily history to ${last} is GLD × ${s.ratio} (1 GLD share ≈ 1/${s.ratio} oz). Intraday candles build from live prices while this page is open.`
    const note = s.kind === 'hlc' ? ' (opens = previous close, no volume)' : s.kind === 'close' ? ' (daily closes only: each candle runs from the previous close to the close)' : ''
    return `Real daily prices to ${last}, Google Finance${note}`
  }
  async getHistory(symbol: string, tf: Timeframe): Promise<Candle[]> {
    const s = this.stock(symbol); if (!s) return []
    const d = s.rows.map(r => ({ time: dayTime(r[0]), open: r[1], high: r[2], low: r[3], close: r[4], volume: r[5] }))
    if (tf === '1W') return toWeekly(d)
    if (tf === '1D') return d
    return []
  }
  subscribeBars() { return () => {} }
  all() { return [...(this.data?.stocks ?? []), ...this.markets] }
  getQuote(symbol: string): Quote {
    const st = this.stock(symbol); if (!st) return { symbol, price: NaN, prevClose: NaN, change: NaN, volume: 0 }
    const r = st.rows; const a = r[r.length - 1], b = r[r.length - 2] ?? a
    return { symbol, price: a[4], prevClose: b[4], change: (a[4] / b[4] - 1) * 100, volume: a[5] }
  }
  subscribeQuotes() { return () => {} }
}

// ---------- intraday: recorded snapshots (all instruments) and Binance (crypto), served by the site's worker ----------
const CRYPTO = new Set(['BTCUSD', 'ETHUSD'])
const ALL_INTRA: Timeframe[] = ['1m', '2m', '5m', '15m', '30m', '1H', '2H', '4H']
const REC_INTRA: Timeframe[] = ['5m', '15m', '30m', '1H', '2H', '4H']
const isIntra = (tf: Timeframe) => tf !== '1D' && tf !== '1W'
interface IntraMeta { source: string; since?: string | null; recorded?: number; error?: string }

/** The app's data source: real daily history from the RiG Investors Google Sheet. */
export class RealProvider implements MarketDataProvider {
  readonly name = 'Google Sheet (Google Finance)'
  readonly live = true
  constructor(public sheet: SheetProvider) {}
  /** true when the site's worker serves intraday data (on Cloudflare; not inside claude.ai) */
  api = false
  since: string | null = null
  meta = new Map<string, IntraMeta>()
  async init() {
    startLive()
    const probe = fetch('/api/intraday?status=1').then(r => r.ok ? r.json() : null).then(j => { if (j && typeof j.prices === 'number') { this.api = true; this.since = j.since } }).catch(() => {})
    await Promise.all([this.sheet.init(), Promise.race([probe, new Promise(r => setTimeout(r, 4000))])])
  }
  private async intraHistory(symbol: string, tf: Timeframe): Promise<Candle[]> {
    const crypto = CRYPTO.has(symbol.toUpperCase()), key = symbol + '|' + tf
    try {
      const r = await fetch(`/api/${crypto ? 'crypto' : 'intraday'}?sym=${encodeURIComponent(symbol)}&tf=${tf}`)
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { this.meta.set(key, { source: '', error: j.error || 'HTTP ' + r.status }); return [] }
      this.meta.set(key, { source: j.source, since: j.since, recorded: j.recorded })
      return (j.candles || []) as Candle[]
    } catch { this.meta.set(key, { source: '', error: 'Intraday data could not be loaded' }); return [] }
  }
  /** Explains an empty intraday chart (shown instead of a blank chart). */
  emptyNote(symbol: string, tf: Timeframe) {
    const m = this.meta.get(symbol + '|' + tf)
    if (m?.error) return `${m.error}. Try again in a minute, or switch to 1D.`
    if (CRYPTO.has(symbol.toUpperCase())) return 'No candles returned for this timeframe yet.'
    return `No ${tf} candles recorded for ${symbol} yet. Intraday prices are recorded every 5 minutes while the market trades${this.since ? ` (recording since ${new Date(this.since).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })})` : ''}; candles appear as recordings build up. Daily (1D) history is available now.`
  }
  isReal(symbol: string) { return this.sheet.has(symbol) }
  /** Gold has its own intraday tick feed; every other instrument gets a live daily bar. */
  isLive(symbol: string) { return symbol.toUpperCase() === LIVE_SYMBOL && this.sheet.has(symbol) }
  hasLive(symbol: string) { return this.sheet.has(symbol) && !!liveRow(symbol) }
  timeframes(symbol?: string): Timeframe[] {
    if (!symbol) return ['1D', '1W']
    if (this.isLive(symbol)) return [...ALL_INTRA, '1D', '1W']                             // gold: live 30-second feed while the page is open
    if (this.api && CRYPTO.has(symbol.toUpperCase())) return [...ALL_INTRA, '1D', '1W']    // Binance exchange candles
    if (this.api && this.sheet.has(symbol)) return [...REC_INTRA, '1D', '1W']              // recorded every 5 minutes: 1m/2m would be flat
    return ['1D', '1W']
  }
  sourceOf(symbol: string, tf?: Timeframe) {
    if (!this.sheet.has(symbol)) return 'No data for this symbol'
    if (tf && isIntra(tf) && !this.isLive(symbol)) {
      const m = this.meta.get(symbol + '|' + tf)
      if (m?.source) return CRYPTO.has(symbol.toUpperCase()) ? m.source : `${m.source}${m.since ? ` Recording since ${new Date(m.since).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.` : ''} Built from delayed snapshots.`
      return CRYPTO.has(symbol.toUpperCase()) ? 'Binance exchange candles (BTC/USDT, ETH/USDT)' : 'Intraday candles built from Google Finance prices recorded every 5 minutes (delayed snapshots)'
    }
    return this.sheet.sourceOf(symbol)
  }
  private async daily(symbol: string) {
    let d = await this.sheet.getHistory(symbol, '1D')
    if (this.isLive(symbol)) { for (const k of liveTicks()) d = mergeDay(d, k.t, k.p); return d }
    const r = liveRow(symbol)
    return r ? mergeRow(d, r) : d
  }
  async getHistory(symbol: string, tf: Timeframe) {
    if (this.isLive(symbol) && tf !== '1D' && tf !== '1W') return tickCandles(TF_SECONDS[tf])
    if (isIntra(tf) && this.sheet.has(symbol)) return this.intraHistory(symbol, tf)
    if (!this.sheet.has(symbol)) return this.sheet.getHistory(symbol, tf)
    const d = await this.daily(symbol)
    return tf === '1W' ? toWeekly(d) : d
  }
  subscribeBars(symbol: string, tf: Timeframe, cb: (c: Candle) => void) {
    if (!this.sheet.has(symbol)) return () => {}
    if (this.isLive(symbol) && tf !== '1D' && tf !== '1W') return onTick(() => { const c = tickCandles(TF_SECONDS[tf]); if (c.length) cb({ ...c[c.length - 1] }) })
    if (isIntra(tf)) {  // refresh the newest candle: crypto every 20 s, recorded snapshots every minute
      const id = setInterval(() => { if (document.hidden) return; this.intraHistory(symbol, tf).then(c => { if (c.length) cb({ ...c[c.length - 1] }) }) }, CRYPTO.has(symbol.toUpperCase()) ? 20000 : 60000)
      return () => clearInterval(id)
    }
    const emit = () => this.daily(symbol).then(d => { const src = tf === '1W' ? toWeekly(d) : d; if (src.length) cb({ ...src[src.length - 1] }) })
    return onLiveRows(() => { emit() })
  }
  getQuote(symbol: string) {
    const q = this.sheet.getQuote(symbol)
    const r = this.sheet.has(symbol) ? liveRow(symbol) : undefined
    return r ? this.liveQuote(symbol, r) : q
  }
  private liveQuote(symbol: string, r: LiveRow): Quote {
    const rows = this.sheet.stock(symbol)!.rows
    const last = rows[rows.length - 1]
    // previous close: the sheet's own, else the last stored close before the live trade day
    const prev = r.prev ?? (last[0] >= r.day ? (rows[rows.length - 2] ?? last)[4] : last[4])
    return { symbol, price: r.price, prevClose: prev, change: (r.price / prev - 1) * 100, volume: r.volume ?? 0 }
  }
  subscribeQuotes(cb: (q: Quote[]) => void) {
    return onLiveRows(m => {
      const out: Quote[] = []
      for (const r of m.values()) if (this.sheet.has(r.symbol)) out.push(this.liveQuote(r.symbol, r))
      cb(out)
    })
  }
}

/** Puts a live row (today's open/high/low/price) into the daily candles. */
function mergeRow(d: Candle[], r: LiveRow): Candle[] {
  const t = Date.parse(r.day + 'T00:00:00Z') / 1000
  const last = d[d.length - 1]
  if (!last || !isFinite(t) || t < last.time) return d
  const base = t === last.time ? last : null
  const open = r.open ?? base?.open ?? last.close
  const bar: Candle = {
    time: t, open, close: r.price,
    high: Math.max(r.high ?? -Infinity, base?.high ?? -Infinity, open, r.price),
    low: Math.min(r.low ?? Infinity, base?.low ?? Infinity, open, r.price),
    volume: r.volume ?? base?.volume ?? 0
  }
  return base ? [...d.slice(0, -1), bar] : [...d, bar]
}

/** Puts a live price into the daily candles (updates today's bar or starts a new one). */
function mergeDay(d: Candle[], t: number, p: number): Candle[] {
  const day = Math.floor(t / 86400) * 86400
  const last = d[d.length - 1]
  if (!last || day < last.time) return d
  if (day === last.time) { const n = d.slice(); n[n.length - 1] = { ...last, high: Math.max(last.high, p), low: Math.min(last.low, p), close: p }; return n }
  return [...d, { time: day, open: last.close, high: Math.max(last.close, p), low: Math.min(last.close, p), close: p, volume: 0 }]
}

export const sheet = new SheetProvider('../data/stocks.json')
export const provider = new RealProvider(sheet)
