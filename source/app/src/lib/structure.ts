import type { Candle } from '../types'
import { atr } from './indicators'

export interface Swing { i: number; price: number; high: boolean; label: 'HH' | 'HL' | 'LH' | 'LL' }
export interface StructEvent { from: number; to: number; price: number; kind: 'BOS' | 'CHoCH'; bull: boolean }
export interface Zone { from: number; to: number | null; top: number; bottom: number; kind: 'supply' | 'demand' | 'fvg-bull' | 'fvg-bear' }
export interface Sweep { i: number; price: number; bull: boolean }
export interface Level { price: number; touches: number }

export interface Structure {
  swings: Swing[]; events: StructEvent[]; zones: Zone[]; sweeps: Sweep[]; levels: Level[]
  trend: 'up' | 'down' | 'none'; lastEvent: StructEvent | null
}

/** Pivot highs and lows confirmed by `len` bars on each side. */
export function pivots(d: Candle[], len: number) {
  const hs: number[] = [], ls: number[] = []
  for (let i = len; i < d.length - len; i++) {
    let h = true, l = true
    for (let j = i - len; j <= i + len; j++) {
      if (j === i) continue
      if (d[j].high >= d[i].high) h = false
      if (d[j].low <= d[i].low) l = false
    }
    if (h) hs.push(i)
    if (l) ls.push(i)
  }
  return { hs, ls }
}

export function analyse(d: Candle[], len = 5): Structure {
  const res: Structure = { swings: [], events: [], zones: [], sweeps: [], levels: [], trend: 'none', lastEvent: null }
  if (d.length < len * 3) return res
  const { hs, ls } = pivots(d, len)
  const a = atr(d, 14)

  // swing labels
  let prevH: number | null = null, prevL: number | null = null
  const all = [...hs.map(i => ({ i, high: true })), ...ls.map(i => ({ i, high: false }))].sort((x, y) => x.i - y.i)
  for (const p of all) {
    if (p.high) { const v = d[p.i].high; res.swings.push({ i: p.i, price: v, high: true, label: prevH == null || v > prevH ? 'HH' : 'LH' }); prevH = v }
    else { const v = d[p.i].low; res.swings.push({ i: p.i, price: v, high: false, label: prevL == null || v > prevL ? 'HL' : 'LL' }); prevL = v }
  }

  // BOS / CHoCH and liquidity sweeps, walking forward with only confirmed pivots
  let trend: 'up' | 'down' | 'none' = 'none'
  let lastH: { i: number; p: number; used: boolean; swept?: boolean } | null = null
  let lastL: { i: number; p: number; used: boolean; swept?: boolean } | null = null
  let hi = 0, li = 0
  for (let i = 0; i < d.length; i++) {
    while (hi < hs.length && hs[hi] + len <= i) { lastH = { i: hs[hi], p: d[hs[hi]].high, used: false }; hi++ }
    while (li < ls.length && ls[li] + len <= i) { lastL = { i: ls[li], p: d[ls[li]].low, used: false }; li++ }
    const c = d[i]
    if (lastH && !lastH.used) {
      if (c.close > lastH.p) {
        const ev: StructEvent = { from: lastH.i, to: i, price: lastH.p, kind: trend === 'down' ? 'CHoCH' : 'BOS', bull: true }
        res.events.push(ev); trend = 'up'; lastH.used = true
      } else if (!lastH.swept && c.high > lastH.p && c.close < lastH.p) { res.sweeps.push({ i, price: c.high, bull: false }); lastH.swept = true }
    }
    if (lastL && !lastL.used) {
      if (c.close < lastL.p) {
        const ev: StructEvent = { from: lastL.i, to: i, price: lastL.p, kind: trend === 'up' ? 'CHoCH' : 'BOS', bull: false }
        res.events.push(ev); trend = 'down'; lastL.used = true
      } else if (!lastL.swept && c.low < lastL.p && c.close > lastL.p) { res.sweeps.push({ i, price: c.low, bull: true }); lastL.swept = true }
    }
  }
  res.trend = trend
  res.lastEvent = res.events[res.events.length - 1] ?? null

  // supply and demand: last opposite candle before an impulse bigger than 1.8 ATR
  const sd: Zone[] = []
  for (let i = 15; i < d.length - 1; i++) {
    const at = a[i]; if (at == null) continue
    const body = d[i].close - d[i].open
    if (Math.abs(body) < 1.8 * at) continue
    for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
      const b = d[j]
      if (body > 0 && b.close < b.open) { sd.push({ from: j, to: null, top: b.high, bottom: b.low, kind: 'demand' }); break }
      if (body < 0 && b.close > b.open) { sd.push({ from: j, to: null, top: b.high, bottom: b.low, kind: 'supply' }); break }
    }
  }
  // fair value gaps
  const fvg: Zone[] = []
  for (let i = 2; i < d.length; i++) {
    const minGap = ((a[i] as number) || 0) * 0.25
    if (d[i].low - d[i - 2].high > minGap) fvg.push({ from: i - 1, to: null, top: d[i].low, bottom: d[i - 2].high, kind: 'fvg-bull' })
    if (d[i - 2].low - d[i].high > minGap) fvg.push({ from: i - 1, to: null, top: d[i - 2].low, bottom: d[i].high, kind: 'fvg-bear' })
  }
  // mitigation: a zone ends when price closes through it (S/D) or fills it (FVG)
  for (const z of [...sd, ...fvg]) {
    for (let k = z.from + 2; k < d.length; k++) {
      const c = d[k]
      if (z.kind === 'demand' && c.close < z.bottom) { z.to = k; break }
      if (z.kind === 'supply' && c.close > z.top) { z.to = k; break }
      if (z.kind === 'fvg-bull' && c.low <= z.bottom) { z.to = k; break }
      if (z.kind === 'fvg-bear' && c.high >= z.top) { z.to = k; break }
    }
  }
  const live = (zs: Zone[], kind: Zone['kind'], n: number) => zs.filter(z => z.kind === kind && z.to == null).slice(-n)
  res.zones = [...live(sd, 'demand', 3), ...live(sd, 'supply', 3), ...live(fvg, 'fvg-bull', 3), ...live(fvg, 'fvg-bear', 3)]

  // support and resistance: cluster swing prices that were touched at least twice
  const lastAtr = (a[a.length - 1] as number) || (d[d.length - 1].close * 0.01)
  const tol = lastAtr * 0.5
  const prices = res.swings.slice(-60).map(s => s.price).sort((x, y) => x - y)
  const clusters: Level[] = []
  for (const p of prices) {
    const c = clusters.find(c => Math.abs(c.price - p) <= tol)
    if (c) { c.price = (c.price * c.touches + p) / (c.touches + 1); c.touches++ } else clusters.push({ price: p, touches: 1 })
  }
  const last = d[d.length - 1].close
  res.levels = clusters.filter(c => c.touches >= 2).sort((x, y) => Math.abs(x.price - last) - Math.abs(y.price - last)).slice(0, 6)
  return res
}
