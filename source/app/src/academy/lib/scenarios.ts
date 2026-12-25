import type { Candle } from '../../types'

export function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DAY = 86400
const START = Date.UTC(2025, 0, 6) / 1000 // a Monday

/** Business-day timestamps starting from a fixed Monday. */
export function dayTimes(n: number, start = START) {
  const out: number[] = []; let t = start
  while (out.length < n) { const dow = new Date(t * 1000).getUTCDay(); if (dow !== 0 && dow !== 6) out.push(t); t += DAY }
  return out
}

export type Leg = [steps: number, target: number]

/**
 * Builds candles that walk through a list of price legs: [bars, target price].
 * `noise` adds wiggle inside legs, `wick` controls wick length.
 */
export function legs(start: number, list: Leg[], seed = 1, noise = 0.35, wick = 0.35): Candle[] {
  const r = rng(seed); const closes: number[] = [start]
  for (const [n, tgt] of list) {
    const a = closes[closes.length - 1]
    for (let i = 1; i <= n; i++) {
      let v = a + (tgt - a) * (i / n)
      if (i < n) v += (r() - 0.5) * 2 * noise * Math.abs(tgt - a) / n
      closes.push(v)
    }
  }
  const span = Math.max(...closes) - Math.min(...closes) || 1
  const times = dayTimes(closes.length)
  return closes.map((c, i) => {
    const o = i ? closes[i - 1] : c - span * 0.01
    const w = span * 0.025 * (wick / 0.35)
    return { time: times[i], open: o, high: Math.max(o, c) + r() * w + w * 0.15, low: Math.min(o, c) - r() * w - w * 0.15, close: c, volume: 0 }
  })
}

/** Replace candles at given indexes (open, high, low, close). */
export function patch(d: Candle[], p: Record<number, [number, number, number, number]>) {
  const out = d.map(c => ({ ...c }))
  for (const [k, v] of Object.entries(p)) { const i = Number(k) < 0 ? out.length + Number(k) : Number(k); out[i] = { ...out[i], open: v[0], high: v[1], low: v[2], close: v[3] } }
  return out
}

/** Random-walk market with trend regimes, used to make fresh practice charts. */
export function randomMarket(seed: number, n = 120, style: 'up' | 'down' | 'range' | 'any' = 'any', vol = 0.012): Candle[] {
  const r = rng(seed); let p = 100; const out: Candle[] = []; const times = dayTimes(n)
  const g = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
  let drift = 0, left = 0
  for (let i = 0; i < n; i++) {
    if (left <= 0) {
      left = 18 + Math.floor(r() * 30)
      const k = r()
      drift = style === 'up' ? (k < 0.8 ? vol * 0.45 : -vol * 0.25) : style === 'down' ? (k < 0.8 ? -vol * 0.45 : vol * 0.25) : style === 'range' ? 0 : k < 0.4 ? vol * 0.4 : k < 0.8 ? -vol * 0.4 : 0
    }
    left--
    const mr = style === 'range' ? -0.08 * Math.log(p / 100) : 0
    const o = p, c = o * Math.exp(drift + mr + g() * vol)
    const h = Math.max(o, c) * (1 + Math.abs(g()) * vol * 0.5), l = Math.min(o, c) * (1 - Math.abs(g()) * vol * 0.5)
    out.push({ time: times[i], open: o, high: h, low: l, close: c, volume: 0 }); p = c
  }
  return out
}

/** Aggregates candles into groups of `n` (e.g. 4 one-hour bars into a four-hour bar). */
export function aggregate(d: Candle[], n: number): Candle[] {
  const out: Candle[] = []
  for (let i = 0; i < d.length; i += n) {
    const g = d.slice(i, i + n); if (!g.length) break
    out.push({ time: g[0].time, open: g[0].open, high: Math.max(...g.map(x => x.high)), low: Math.min(...g.map(x => x.low)), close: g[g.length - 1].close, volume: g.reduce((a, b) => a + b.volume, 0) })
  }
  return out
}

/**
 * One consistent market at five timeframes for the multi-timeframe lesson.
 * Built from 15-minute bars: 26 weeks x 5 days x 26 bars (a 6.5-hour stock session).
 */
export function multiTimeframe(seed = 7) {
  const r = rng(seed)
  const perDay = 26, days = 26 * 5, n = perDay * days
  const g = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
  const m15: Candle[] = []; let p = 100
  const daily = dayTimes(days)
  // about +30% over 26 weeks, daily swings of a few percent, a multi-day pullback near the end, then a turn up
  for (let i = 0; i < n; i++) {
    const day = Math.floor(i / perDay), k = i % perDay
    const phase = i / n
    let drift = 0.00009 + 0.00022 * Math.sin(day / 5.5)
    if (phase > 0.93) drift = -0.0003
    if (phase > 0.985) drift = 0.0006
    const o = p, c = o * Math.exp(drift + g() * 0.0017)
    m15.push({ time: daily[day] + 13.5 * 3600 + k * 900, open: o, high: Math.max(o, c) * (1 + Math.abs(g()) * 0.0008), low: Math.min(o, c) * (1 - Math.abs(g()) * 0.0008), close: c, volume: 0 }); p = c
  }
  const h1 = aggregate(m15, 4), h4 = aggregate(m15, 16)
  const d1: Candle[] = []
  for (let day = 0; day < days; day++) { const g2 = m15.slice(day * perDay, (day + 1) * perDay); d1.push({ time: daily[day], open: g2[0].open, high: Math.max(...g2.map(x => x.high)), low: Math.min(...g2.map(x => x.low)), close: g2[g2.length - 1].close, volume: 0 }) }
  const w1 = aggregate(d1, 5)
  return { W: w1, D: d1, '4H': h4.slice(-140), '1H': h1.slice(-140), '15M': m15.slice(-140) }
}
