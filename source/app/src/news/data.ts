/**
 * News portal data. Sources, all free:
 *  - Google Sheet tabs (filled by Google Sheets formulas, refreshed by Google):
 *      News     8 RSS feeds (Google News US / Sweden / India, earnings, Federal Reserve,
 *               Riksbank, Reserve Bank of India, economy) via IMPORTFEED
 *      Earnings next report date for every stock in the site and the owner's watch lists
 *               (stockanalysis.com, via IMPORTXML)
 *      Macro    FOMC meeting dates for this year and next (federalreserve.gov)
 *  - On claude.ai the page reads the tabs through the viewer's Google Sheets connector.
 *  - Elsewhere: /api/news on the Cloudflare worker (fetches the feeds itself), then the
 *    public sheet (gviz), then the daily snapshot data/news.json.
 */
import { useEffect, useState } from 'react'

export const SHEET = '1hjo5mjIxOV5JFsRx2A0Vgww3Pao6o_mOswtXhDwpaqg'
const RANGES = { news: 'News!A1:AV18', earnings: 'Earnings!A1:E140', macro: 'Macro!A1:F22' }
const POLL_MS = 5 * 60_000

export type Region = 'us' | 'se' | 'in' | 'dk' | 'global'
export interface NewsItem {
  id: string; feed: string; feedLabel: string; region: Region; title: string; source: string
  url: string; time: number; summary: string
  score: number; mood: 'positive' | 'negative' | 'neutral'; topics: string[]; tickers: string[]
}
export interface CalEvent {
  id: string; date: string; kind: 'earnings' | 'fomc' | 'riksbank' | 'rbi'; region: Region
  title: string; symbol?: string; name?: string; note?: string; estimated?: boolean; past?: boolean
}
export interface Bundle { asof: string; source: string; news: NewsItem[]; events: CalEvent[]; missing: string[] }

const FEED_REGION: Record<string, Region> = { us: 'us', se: 'se', in: 'in', earn: 'us', fed: 'us', rb: 'se', rbi: 'in', macro: 'global' }
const MARKET_REGION: Record<string, Region> = { US: 'us', Sweden: 'se', India: 'in', Denmark: 'dk' }

/* ---------- interpretation ---------- */
const POS = ['surge', 'surges', 'soar', 'soars', 'soared', 'rose', 'jumped', 'record', 'rallied', 'beat', 'rally', 'rallies', 'record high', 'beats', 'beat estimates', 'gain', 'gains', 'rises', 'rise', 'jumps', 'climbs', 'upgrade', 'strong', 'boost', 'rebound', 'tops', 'outperform', 'higher', 'growth', 'optimism', 'buy rating', 'green',
  'stiger', 'steg', 'lyfte', 'lyfter', 'rekordnivå', 'julrally', 'grön', 'rekord', 'uppgång', 'ökar', 'starkt', 'höjer', 'rusar', 'klättrar']
const NEG = ['plunge', 'plunges', 'slump', 'fell', 'slipped', 'tumbles', 'skepticism', 'tariff', 'tariffs', 'tumble', 'falls', 'fall', 'drops', 'drop', 'sinks', 'slides', 'misses', 'miss', 'cut', 'cuts', 'warns', 'warning', 'downgrade', 'weak', 'loss', 'losses', 'fear', 'recession', 'selloff', 'sell-off', 'crash', 'lower', 'below', 'probe', 'lawsuit', 'layoffs', 'slowdown', 'concern', 'red',
  'faller', 'föll', 'sjönk', 'sjunker', 'röd', 'ras', 'rasar', 'minskar', 'svag', 'varnar', 'sänker', 'oro', 'förlust']
const TOPICS: [string, string[]][] = [
  ['Earnings', ['earnings', 'results', 'quarter', 'q1', 'q2', 'q3', 'q4', 'revenue', 'profit', 'guidance', 'eps', 'rapport', 'kvartal', 'resultat', 'vinst']],
  ['Rates', ['rate', 'rates', 'fed', 'fomc', 'powell', 'riksbank', 'rbi', 'repo', 'monetary', 'policy rate', 'hike', 'ränta', 'styrränta', 'yield', 'bond', 'treasury']],
  ['Inflation', ['inflation', 'cpi', 'pce', 'prices', 'inflationen', 'kpi']],
  ['Jobs', ['jobs', 'payroll', 'unemployment', 'labor', 'labour', 'arbetslöshet']],
  ['Oil & gold', ['oil', 'crude', 'brent', 'opec', 'gold', 'silver', 'copper', 'olja', 'guld']],
  ['Tech & AI', ['ai', 'chip', 'chips', 'semiconductor', 'nvidia', 'software', 'cloud', 'data center', 'tech']],
  ['Banks', ['bank', 'banks', 'lender', 'capital requirement', 'banken', 'bankerna']],
  ['Defence', ['defence', 'defense', 'saab', 'military', 'försvar']],
  ['Currency', ['dollar', 'rupee', 'krona', 'kronan', 'currency', 'fx', 'euro']],
  ['Index', ['s&p', 'nasdaq', 'dow', 'sensex', 'nifty', 'omx', 'stockholmsbörsen', 'börsen', 'index']],
]
const words = (t: string) => ' ' + t.toLowerCase().replace(/[^a-z0-9åäöéü&\- ]+/g, ' ').replace(/\s+/g, ' ') + ' '
const has = (w: string, k: string) => w.includes(' ' + k + ' ')

export function interpret(title: string, summary = '') {
  const w = words(title + ' ' + summary.slice(0, 300))
  let score = 0
  for (const k of POS) if (has(w, k)) score++
  for (const k of NEG) if (has(w, k)) score--
  const topics = TOPICS.filter(([, ks]) => ks.some(k => has(w, k))).map(([t]) => t)
  return { score, mood: (score > 0 ? 'positive' : score < 0 ? 'negative' : 'neutral') as NewsItem['mood'], topics }
}

/** Company names to look for in headlines → symbol. */
let NAME_INDEX: [RegExp, string][] = []
export function setNameIndex(list: { symbol: string; name: string }[]) {
  const skip = new Set(['bank', 'group', 'holding', 'corp', 'inc', 'the', 'ltd', 'limited', 'india', 'power', 'v', 'ma', 'now', 'a', 'b', 'state', 'federal', 'national', 'general', 'united', 'first', 'american', 'charles', 'reserve', 'investor', 'skjern', 'lan', 'mons'])
  NAME_INDEX = []
  for (const { symbol, name } of list) {
    const base = name.replace(/\b(Corp(oration)?|Inc\.?|Ltd\.?|Limited|AB|ASA|plc|Class [AB]|[AB])$/i, '').replace(/\(.*?\)/g, '').trim()
    const first = base.split(/\s+/)[0]
    const keys = new Set<string>([base])
    if (first.length >= 4 && !skip.has(first.toLowerCase())) keys.add(first)
    const tick = symbol.split(/[.\-]/)[0]
    if (tick.length >= 3 && !skip.has(tick.toLowerCase())) keys.add(tick)
    for (const k of keys) if (k.length >= 3) NAME_INDEX.push([new RegExp('(^|[^A-Za-z])' + k.replace(/[.*+?^${}()|[\]\\&]/g, '\\$&') + '($|[^A-Za-z])', k === tick ? '' : 'i'), symbol])
  }
}
const tickersIn = (t: string) => [...new Set(NAME_INDEX.filter(([r]) => r.test(t)).map(([, s]) => s))].slice(0, 4)

/* ---------- parsing ---------- */
const serialToMs = (n: number) => Math.round((n - 25569) * 86400000)
function parseTime(v: string): number {
  if (!v) return 0
  const n = Number(v)
  if (isFinite(n) && n > 20000 && n < 80000) return serialToMs(n)
  const t = Date.parse(v)
  return isFinite(t) ? t : 0
}
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
function parseDay(v: string): string {
  if (!v) return ''
  const n = Number(v)
  if (isFinite(n) && n > 20000 && n < 80000) return iso(serialToMs(Math.floor(n)))
  const t = Date.parse(v.replace(/(\d)(st|nd|rd|th)/, '$1') + ' 12:00 UTC')
  return isFinite(t) ? iso(t) : ''
}

export function parseNews(values: string[][]): NewsItem[] {
  const head = values[0] || []
  const out: NewsItem[] = []
  for (let c = 0; c < head.length; c += 6) {
    const [key, label] = String(head[c] || '').split('|')
    if (!key) continue
    for (const r of values.slice(2)) {
      const title0 = String(r[c] ?? '').trim(); const url = String(r[c + 1] ?? '').trim()
      if (!title0 || !url.startsWith('http')) continue
      const m = title0.match(/^(.*\S)\s+-\s+([^-]{2,60})$/)
      const title = m ? m[1] : title0
      const source = m ? m[2] : (key === 'fed' ? 'Federal Reserve' : key === 'rb' ? 'Riksbank' : key === 'rbi' ? 'Reserve Bank of India' : '')
      let summary = String(r[c + 3] ?? '').replace(/\s+/g, ' ').trim()
      if (summary.startsWith(title.slice(0, 40))) summary = ''
      const time = parseTime(String(r[c + 2] ?? ''))
      out.push({ id: key + ':' + url, feed: key, feedLabel: label || key, region: FEED_REGION[key] ?? 'global', title, source, url, time, summary: summary.slice(0, 280), ...interpret(title, summary), tickers: tickersIn(title) })
    }
  }
  const seen = new Set<string>()
  return out.filter(n => { const k = n.title.toLowerCase().slice(0, 70); if (seen.has(k)) return false; seen.add(k); return true }).sort((a, b) => b.time - a.time)
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
export function parseMacro(values: string[][]): CalEvent[] {
  const out: CalEvent[] = []
  const head = values[0] || []
  for (const col of [0, 3]) {
    const year = parseInt(head[col]); if (!year) continue
    for (const r of values.slice(1)) {
      const mon = String(r[col + 1] ?? '').trim(); const ds = String(r[col + 2] ?? '').trim()
      if (!mon || !ds) continue
      const months = mon.toLowerCase().split('/').map(m => MONTHS.indexOf(m.trim())).filter(m => m >= 0)
      const nums = ds.replace(/[^0-9\-]/g, '').split('-').map(Number).filter(Boolean)
      if (!months.length || !nums.length) continue
      const day = nums[nums.length - 1]
      const month = months.length > 1 && nums.length > 1 && nums[1] < nums[0] ? months[1] : months[0]
      const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const proj = ds.includes('*')
      out.push({ id: 'fomc:' + date, date, kind: 'fomc', region: 'us', title: 'Fed rate decision (FOMC)', note: `Meeting ${mon} ${ds.replace('*', '')}. Statement 2:00 pm ET (20:00 Stockholm, 00:30 IST next day), press conference 30 min later.${proj ? ' Includes new economic projections and the "dot plot", usually a bigger market mover.' : ''}` })
    }
  }
  // Riksbank: "Publication of monetary policy decision" dates from riksbank.se/calendar
  for (const r of values) {
    if (!String(r[0] ?? '').startsWith('riksbank')) continue
    for (const d of String(r[1] ?? '').split(',').map(x => x.trim()).filter(Boolean)) {
      const date = parseDay(d); if (!date || out.some(e => e.id === 'rb:' + date)) continue
      out.push({ id: 'rb:' + date, date, kind: 'riksbank', region: 'se', title: 'Riksbank policy rate decision', note: 'Decision and Monetary Policy Report published 09:30 Stockholm time, press conference at 11:00. Moves the krona (SEK) and Swedish bank stocks.' })
    }
  }
  return out
}

export function parseEarnings(values: string[][], today: string): { events: CalEvent[]; names: { symbol: string; name: string }[]; missing: string[] } {
  const events: CalEvent[] = []; const names: { symbol: string; name: string }[] = []; const missing: string[] = []
  for (const r of values.slice(1)) {
    const [symbol, name, market] = r.map(x => String(x ?? '').trim())
    if (!symbol) continue
    names.push({ symbol, name })
    let date = parseDay(String(r[4] ?? ''))
    if (!date) { missing.push(symbol); continue }
    let estimated = false
    // a date in the past is the last report: the next one is about one quarter later
    while (date < today) { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 91); date = iso(+d); estimated = true }
    events.push({ id: 'earn:' + symbol, date, kind: 'earnings', region: MARKET_REGION[market] ?? 'global', title: `${name} quarterly report`, symbol, name, estimated })
  }
  return { events, names, missing }
}

/* ---------- loading ---------- */
function claudeApi(): any {
  const w = window as any
  if (w.claude?.use) return w.claude
  try { if (w.parent !== w && w.parent.claude?.use) return w.parent.claude } catch { /* cross-origin */ }
  try { if (w.top !== w && w.top.claude?.use) return w.top.claude } catch { /* cross-origin */ }
  return null
}
function valuesOf(result: any): string[][] {
  let v = result?.payload?.values ?? result?.structuredContent?.values ?? result?.values
  if (!v && Array.isArray(result?.content)) for (const b of result.content) { try { const j = JSON.parse(b.text); if (j?.values) { v = j.values; break } } catch { /* */ } }
  return Array.isArray(v) ? v : []
}
function csvRows(t: string): string[][] {
  const out: string[][] = []; let row: string[] = [], cur = '', q = false
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += ch }
    else if (ch === '"') q = true
    else if (ch === ',') { row.push(cur); cur = '' }
    else if (ch === '\n') { row.push(cur); out.push(row); row = []; cur = '' }
    else if (ch !== '\r') cur += ch
  }
  if (cur || row.length) { row.push(cur); out.push(row) }
  return out
}

export function build(raw: { news: string[][]; earnings: string[][]; macro: string[][] }, source: string, asof = new Date().toISOString()): Bundle {
  const today = iso(Date.now())
  const e = parseEarnings(raw.earnings, today)
  setNameIndex(e.names)
  const events = [...e.events, ...parseMacro(raw.macro)].map(x => ({ ...x, past: x.date < today })).sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
  return { asof, source, news: parseNews(raw.news), events, missing: e.missing }
}

async function viaConnector(c: any) {
  const mcp = await c.use('mcp')
  const get = async (range: string) => valuesOf(await mcp.callTool('Google Sheets', 'get_values', { spreadsheetId: SHEET, range }))
  const [news, earnings, macro] = await Promise.all([get(RANGES.news), get(RANGES.earnings), get(RANGES.macro)])
  if (news.length < 3) throw new Error('empty')
  return build({ news, earnings, macro }, 'Google Sheet (live)')
}
async function viaGviz() {
  const get = async (r: string) => {
    const [sheet, range] = r.split('!')
    const res = await fetch(`https://docs.google.com/spreadsheets/d/${SHEET}/gviz/tq?tqx=out:csv&headers=0&sheet=${sheet}&range=${range}&t=${Date.now()}`)
    if (!res.ok) throw new Error('HTTP ' + res.status)
    return csvRows(await res.text())
  }
  const [news, earnings, macro] = await Promise.all([get(RANGES.news), get(RANGES.earnings), get(RANGES.macro)])
  if (news.length < 3) throw new Error('empty')
  return build({ news, earnings, macro }, 'Google Sheet (public)')
}
async function viaJson(url: string, label: string) {
  const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status)
  const j = await r.json()
  if (j.raw) return build(j.raw, label, j.asof)
  throw new Error('bad json')
}
async function viaWorker() {
  const r = await fetch('/api/news', { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status)
  const j = await r.json()
  // the worker returns live feeds; calendar comes from the snapshot
  let snap: Bundle | null = null
  try { snap = await viaJson('../data/news.json', 'snapshot') } catch { /* none */ }
  setNameIndex((snap?.events ?? []).filter(e => e.symbol).map(e => ({ symbol: e.symbol!, name: e.name! })))
  const news = parseNews(j.values)
  return { asof: j.asof, source: 'Live feeds (site server)', news, events: snap?.events ?? [], missing: snap?.missing ?? [] } as Bundle
}

export function useNews() {
  const [state, setState] = useState<{ data: Bundle | null; status: string; loading: boolean }>({ data: null, status: 'Loading news…', loading: true })
  useEffect(() => {
    let alive = true
    const load = async () => {
      let c = claudeApi()
      for (let i = 0; !c && i < 12; i++) { await new Promise(r => setTimeout(r, 250)); c = claudeApi() }
      const tries: [string, () => Promise<Bundle>][] = c
        ? [['connector', () => viaConnector(c)], ['snapshot', () => viaJson('../data/news.json', 'Daily snapshot')]]
        : [['worker', viaWorker], ['gviz', viaGviz], ['snapshot', () => viaJson('../data/news.json', 'Daily snapshot')]]
      for (const [, f] of tries) {
        try { const d = await f(); if (alive) setState({ data: d, status: '', loading: false }); return } catch { /* next */ }
      }
      if (alive) setState(s => ({ ...s, loading: false, status: 'News could not be loaded right now. Try again in a minute.' }))
    }
    load()
    const t = setInterval(() => { if (!document.hidden) load() }, POLL_MS)
    return () => { alive = false; clearInterval(t) }
  }, [])
  return state
}

/* ---------- stock context from the site's price history ---------- */
export interface Tech { last: number; chg1: number; chg20: number; rsi: number; trend: 'up' | 'down' | 'sideways'; cur: string }
let techCache: Promise<Map<string, Tech>> | null = null
export function loadTech(): Promise<Map<string, Tech>> {
  if (techCache) return techCache
  techCache = fetch('../data/stocks.json').then(r => r.json()).then(j => {
    const m = new Map<string, Tech>()
    for (const s of j.stocks ?? []) {
      const closes: number[] = (s.rows ?? []).map((r: any[]) => +r[4]).filter((x: number) => x > 0)
      if (closes.length < 60) continue
      const n = closes.length, last = closes[n - 1]
      const sma = (k: number) => closes.slice(-k).reduce((a, b) => a + b, 0) / k
      let g = 0, l = 0
      for (let i = n - 14; i < n; i++) { const d = closes[i] - closes[i - 1]; if (d > 0) g += d; else l -= d }
      const rsi = l === 0 ? 100 : 100 - 100 / (1 + g / l)
      const s20 = sma(20), s50 = sma(50)
      const trend = last > s20 && s20 > s50 ? 'up' : last < s20 && s20 < s50 ? 'down' : 'sideways'
      m.set(String(s.s).toUpperCase(), { last, chg1: (last / closes[n - 2] - 1) * 100, chg20: (last / closes[n - 21] - 1) * 100, rsi, trend, cur: s.cur ?? '' })
    }
    return m
  }).catch(() => new Map())
  return techCache
}
