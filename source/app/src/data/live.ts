/**
 * Live prices. The artifact page can't call outside websites, so prices come through the
 * viewer's Google Sheets connector: the sheet's Live tab holds GOOGLEFINANCE price, previous
 * close, open, high, low, volume and trade time for every instrument (row 82 is spot gold from
 * api.gold-api.com), and this module reads Live!A1:K97 every 30 seconds.
 * Viewers without that connector get no live feed and keep the daily data.
 */
export const LIVE_SYMBOL = 'XAUUSD'
const SHEET = '1hjo5mjIxOV5JFsRx2A0Vgww3Pao6o_mOswtXhDwpaqg'
const RANGE = 'Live!A1:K97'

/** One row of the Live tab. day/time are the exchange's local trade date and time. */
export interface LiveRow { symbol: string; price: number; prev?: number; open?: number; high?: number; low?: number; volume?: number; day: string; time: string }
let rows = new Map<string, LiveRow>()
const rowL = new Set<(r: Map<string, LiveRow>) => void>()
export const liveRow = (sym: string) => rows.get(sym.toUpperCase())
export const liveRows = () => rows
export function onLiveRows(f: (r: Map<string, LiveRow>) => void) { startLive(); rowL.add(f); return () => { rowL.delete(f) } }
const POLL_MS = 30_000
const KEY = 'chartogram-v2:gold-ticks'
const KEEP_S = 3 * 86400

export interface Tick { t: number; p: number }          // t = seconds (UTC)
export type LiveStatus = 'off' | 'connecting' | 'live' | 'unavailable' | 'error'

let ticks: Tick[] = (() => {
  try { const a = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(a) ? a.filter(x => x && x.t > 0 && x.p > 0) : [] } catch { return [] }
})()
let status: LiveStatus = 'off'
let lastError = ''
let lastAt = 0                                            // price time from the source
let started = false
const tickL = new Set<(t: Tick) => void>()
const statL = new Set<() => void>()

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ticks)) } catch { /* storage full or blocked */ } }
const setStatus = (s: LiveStatus, err = '') => { status = s; lastError = err; statL.forEach(f => f()) }

export const liveTicks = () => ticks
export const liveStatus = () => ({ status, error: lastError, at: lastAt, last: ticks[ticks.length - 1], count: rows.size })
export function onLiveStatus(f: () => void) { statL.add(f); return () => { statL.delete(f) } }
export function onTick(f: (t: Tick) => void) { startLive(); tickL.add(f); return () => { tickL.delete(f) } }

function push(p: number, at: number) {
  if (!(p > 0)) return
  const now = Math.floor(Date.now() / 1000)
  lastAt = at
  const t = { t: now, p }
  ticks.push(t)
  ticks = ticks.filter(x => x.t > now - KEEP_S)
  save()
  setStatus('live')
  tickL.forEach(f => f(t))
}

function parse(result: any) {
  const pl = result?.payload ?? result
  let values = pl?.values
  if (!values && Array.isArray(result?.content)) {
    for (const b of result.content) { try { const j = JSON.parse(b.text); if (j?.values) { values = j.values; break } } catch { /* not JSON */ } }
  }
  if (!Array.isArray(values) || values.length < 2) throw new Error('no prices in the sheet')
  const n = (x: any) => { const v = parseFloat(String(x ?? '').replace(/,/g, '')); return isFinite(v) && v > 0 ? v : undefined }
  const m = new Map<string, LiveRow>()
  for (const r of values.slice(1)) {
    const price = n(r[2]); if (!r[0] || !price) continue
    const time = String(r[9] ?? '')
    m.set(String(r[0]).toUpperCase(), { symbol: String(r[0]), price, prev: n(r[3]), open: n(r[5]), high: n(r[6]), low: n(r[7]), volume: n(r[8]), day: time.slice(0, 10), time })
  }
  if (!m.size) throw new Error('no prices in the sheet')
  return m
}

function accept(m: Map<string, LiveRow>) {
  rows = m
  const g = m.get(LIVE_SYMBOL)
  if (g) push(g.price, Date.parse(g.time.replace(' ', 'T') + 'Z') / 1000 || Date.now() / 1000)
  else setStatus('live')
  rowL.forEach(f => f(rows))
}

function claudeApi(): any {
  const w = window as any
  if (w.claude?.use) return w.claude
  try { if (w.parent !== w && w.parent.claude?.use) return w.parent.claude } catch { /* cross-origin */ }
  try { if (w.top !== w && w.top.claude?.use) return w.top.claude } catch { /* cross-origin */ }
  return null
}

export async function startLive() {
  if (started) return
  started = true
  setStatus('connecting')
  // window.claude may appear a moment after load
  let c = claudeApi()
  for (let i = 0; !c && i < 20; i++) { await new Promise(r => setTimeout(r, 250)); c = claudeApi() }
  if (!c) { publicFeed(); return }
  let mcp: any = null
  try { mcp = await c.use('mcp') } catch { mcp = null }
  if (!mcp) { setStatus('unavailable', 'Live prices need the Google Sheets connector, which this viewer has not allowed.'); return }
  const input = { spreadsheetId: SHEET, range: RANGE }
  if (typeof mcp.watchTool === 'function') {
    try {
      mcp.watchTool('Google Sheets', 'get_values', input, (ev: any) => {
        if (ev?.type === 'data') { try { accept(parse(ev.result)) } catch (e: any) { setStatus('error', String(e?.message ?? e)) } }
        else if (ev?.type === 'error') setStatus('error', String(ev.error?.code ?? ev.error?.message ?? ev.code ?? 'error'))
      }, { refetchInterval: POLL_MS })
      return
    } catch { /* fall back to polling */ }
  }
  const poll = async () => {
    if (document.hidden) return
    try { const r = await mcp.callTool('Google Sheets', 'get_values', input); accept(parse(r)) }
    catch (e: any) { setStatus('error', String(e?.code ?? e?.message ?? e)) }
  }
  await poll()
  setInterval(poll, POLL_MS)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll() })
}

/**
 * Outside claude.ai (for example the site on Netlify or GitHub Pages) the page can read the
 * Live tab straight from Google, if the sheet is shared as "Anyone with the link: Viewer".
 */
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
function publicFeed() {
  const url = () => `https://docs.google.com/spreadsheets/d/${SHEET}/gviz/tq?tqx=out:csv&headers=1&sheet=Live&range=A1:K97&t=${Date.now()}`
  const poll = async () => {
    if (document.hidden) return
    try {
      const r = await fetch(url()); if (!r.ok) throw new Error('HTTP ' + r.status)
      accept(parse({ payload: { values: csvRows(await r.text()) } }))
    } catch (e) {
      const m = String((e as Error)?.message || '')
      setStatus('unavailable', !navigator.onLine ? 'you are offline; showing the latest close.' : /HTTP (401|403|404)/.test(m) ? 'the price sheet is not shared publicly.' : 'live prices could not be reached right now (connection blocked or failed); showing the latest close.')
    }
  }
  poll(); setInterval(poll, POLL_MS)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll() })
}

/** Ticks grouped into candles of `sec` seconds. */
export function tickCandles(sec: number) {
  const out: { time: number; open: number; high: number; low: number; close: number; volume: number }[] = []
  for (const k of ticks) {
    const b = Math.floor(k.t / sec) * sec
    const last = out[out.length - 1]
    if (last && last.time === b) { last.high = Math.max(last.high, k.p); last.low = Math.min(last.low, k.p); last.close = k.p }
    else out.push({ time: b, open: last ? last.close : k.p, high: Math.max(k.p, last ? last.close : k.p), low: Math.min(k.p, last ? last.close : k.p), close: k.p, volume: 0 })
  }
  return out
}
