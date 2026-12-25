import type { Candle } from '../types'

export type Series = (number | null)[]

export function sma(v: number[], n: number): Series {
  const out: Series = []; let s = 0
  for (let i = 0; i < v.length; i++) { s += v[i]; if (i >= n) s -= v[i - n]; out.push(i >= n - 1 ? s / n : null) }
  return out
}

export function ema(v: number[], n: number): Series {
  const out: Series = []; const k = 2 / (n + 1); let e: number | null = null
  for (let i = 0; i < v.length; i++) {
    if (i < n - 1) { out.push(null); continue }
    if (e === null) { let s = 0; for (let j = i - n + 1; j <= i; j++) s += v[j]; e = s / n } else e = v[i] * k + e * (1 - k)
    out.push(e)
  }
  return out
}

function emaOfSeries(v: Series, n: number): Series {
  const out: Series = []; const k = 2 / (n + 1); let e: number | null = null; let buf: number[] = []
  for (const x of v) {
    if (x == null) { out.push(null); continue }
    if (e === null) { buf.push(x); if (buf.length === n) { e = buf.reduce((a, b) => a + b, 0) / n; out.push(e) } else out.push(null) }
    else { e = x * k + e * (1 - k); out.push(e) }
  }
  return out
}

/** Wilder RSI */
export function rsi(c: number[], n = 14): Series {
  const out: Series = new Array(c.length).fill(null)
  if (c.length <= n) return out
  let g = 0, l = 0
  for (let i = 1; i <= n; i++) { const d = c[i] - c[i - 1]; g += Math.max(d, 0); l += Math.max(-d, 0) }
  let ag = g / n, al = l / n
  out[n] = al === 0 ? 100 : 100 - 100 / (1 + ag / al)
  for (let i = n + 1; i < c.length; i++) {
    const d = c[i] - c[i - 1]
    ag = (ag * (n - 1) + Math.max(d, 0)) / n; al = (al * (n - 1) + Math.max(-d, 0)) / n
    out[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al)
  }
  return out
}

export function macd(c: number[], f = 12, s = 26, sig = 9) {
  const ef = ema(c, f), es = ema(c, s)
  const line: Series = c.map((_, i) => (ef[i] != null && es[i] != null ? (ef[i] as number) - (es[i] as number) : null))
  const signal = emaOfSeries(line, sig)
  const hist: Series = line.map((x, i) => (x != null && signal[i] != null ? x - (signal[i] as number) : null))
  return { line, signal, hist }
}

export function bollinger(c: number[], n = 20, k = 2) {
  const mid = sma(c, n)
  const up: Series = [], lo: Series = []
  for (let i = 0; i < c.length; i++) {
    if (mid[i] == null) { up.push(null); lo.push(null); continue }
    let s = 0; for (let j = i - n + 1; j <= i; j++) s += (c[j] - (mid[i] as number)) ** 2
    const sd = Math.sqrt(s / n)
    up.push((mid[i] as number) + k * sd); lo.push((mid[i] as number) - k * sd)
  }
  return { mid, up, lo }
}

/** Wilder ATR */
export function atr(d: Candle[], n = 14): Series {
  const out: Series = []; let a: number | null = null
  for (let i = 0; i < d.length; i++) {
    const tr = i === 0 ? d[i].high - d[i].low : Math.max(d[i].high - d[i].low, Math.abs(d[i].high - d[i - 1].close), Math.abs(d[i].low - d[i - 1].close))
    if (i < n - 1) { out.push(null); continue }
    if (a === null) { let s = 0; for (let j = i - n + 1; j <= i; j++) s += j === 0 ? d[j].high - d[j].low : Math.max(d[j].high - d[j].low, Math.abs(d[j].high - d[j - 1].close), Math.abs(d[j].low - d[j - 1].close)); a = s / n }
    else a = (a * (n - 1) + tr) / n
    out.push(a)
  }
  return out
}

/** Rolling VWAP over the last n bars: the volume-weighted average price paid over that window.
 *  Used on daily and weekly charts, where a per-session VWAP would just equal each bar's own price. */
export function vwapRolling(d: Candle[], n = 20): Series {
  const out: Series = []
  for (let i = 0; i < d.length; i++) {
    if (i < n - 1) { out.push(null); continue }
    let pv = 0, vv = 0
    for (let j = i - n + 1; j <= i; j++) { const c = d[j]; pv += ((c.high + c.low + c.close) / 3) * c.volume; vv += c.volume }
    out.push(vv > 0 ? pv / vv : null)
  }
  return out
}

/** VWAP anchored to each UTC day (intraday) or to the whole visible history (daily and weekly). */
export function vwap(d: Candle[], intraday: boolean): Series {
  const out: Series = []; let pv = 0, vv = 0, day = -1
  for (const c of d) {
    const dd = Math.floor(c.time / 86400)
    if (intraday && dd !== day) { pv = 0; vv = 0; day = dd }
    const tp = (c.high + c.low + c.close) / 3
    pv += tp * c.volume; vv += c.volume
    out.push(vv ? pv / vv : null)
  }
  return out
}
