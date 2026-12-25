import { useEffect, useState } from 'react'
import type { Candle } from '../../types'
import { sheet, type RealStock } from '../../data/provider'
import { analyse } from '../../lib/structure'

export function toCandles(s: RealStock): Candle[] {
  return s.rows.map(r => ({ time: Date.UTC(+r[0].slice(0, 4), +r[0].slice(5, 7) - 1, +r[0].slice(8, 10)) / 1000, open: r[1], high: r[2], low: r[3], close: r[4], volume: r[5] }))
}

let loaded: Promise<void> | null = null
export function useReal() {
  const [ok, setOk] = useState(!!sheet.data?.stocks.length)
  useEffect(() => { if (!loaded) loaded = sheet.init(); loaded.then(() => setOk(!!sheet.data?.stocks.length)) }, [])
  return ok ? sheet.data! : null
}

export interface Window { stock: RealStock; from: number; to: number; candles: Candle[]; change: number }

/** Finds real chart windows that show a clear uptrend, downtrend or range, for examples. */
export function findWindows(kind: 'up' | 'down' | 'range', n = 90, count = 6): Window[] {
  const out: (Window & { score: number })[] = []
  for (const st of sheet.data?.stocks ?? []) {
    const all = toCandles(st)
    for (let end = all.length; end >= n; end -= 25) {
      const w = all.slice(end - n, end)
      const s = analyse(w, 3)
      const ch = w[w.length - 1].close / w[0].close - 1
      const hi = Math.max(...w.map(c => c.high)), lo = Math.min(...w.map(c => c.low))
      const hh = s.swings.filter(x => x.label === 'HH').length, hl = s.swings.filter(x => x.label === 'HL').length
      const lh = s.swings.filter(x => x.label === 'LH').length, ll = s.swings.filter(x => x.label === 'LL').length
      let score = -1
      if (kind === 'up' && s.trend === 'up' && ch > 0.12) score = (hh + hl) - (lh + ll) * 1.5 + ch * 10
      if (kind === 'down' && s.trend === 'down' && ch < -0.12) score = (lh + ll) - (hh + hl) * 1.5 - ch * 10
      if (kind === 'range' && Math.abs(ch) < 0.03 && (hi - lo) / lo < 0.16) score = 10 - Math.abs(ch) * 100 + Math.min(hh + hl, lh + ll)
      if (score > 0) out.push({ stock: st, from: end - n, to: end, candles: w, change: ch, score })
    }
  }
  out.sort((a, b) => b.score - a.score)
  const seen = new Set<string>(); const res: Window[] = []
  for (const w of out) { if (seen.has(w.stock.s)) continue; seen.add(w.stock.s); res.push(w); if (res.length >= count) break }
  return res
}

export const fmtDate = (t: number) => new Date(t * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
