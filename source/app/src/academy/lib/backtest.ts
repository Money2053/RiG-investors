import type { Candle } from '../../types'
import { atr as atrSeries } from '../../lib/indicators'

export interface Rules {
  direction: 'long' | 'short' | 'both'
  swingLen: number
  trend: 'structure' | 'hhhl' | 'none'
  pullback: boolean; pullbackAtr: number
  confirm: 'none' | 'engulfing' | 'rejection' | 'breakHigh'
  stop: 'swing' | 'atr' | 'percent'; stopBuffer: number; stopAtr: number; stopPct: number
  targetR: number
  maxBars: number
  exitOnChoch: boolean
  riskPct: number; capital: number; costPct: number; slipPct: number
}

export const DEFAULT_RULES: Rules = {
  direction: 'long', swingLen: 3, trend: 'structure', pullback: true, pullbackAtr: 1, confirm: 'breakHigh',
  stop: 'swing', stopBuffer: 0.25, stopAtr: 2, stopPct: 5, targetR: 2, maxBars: 30, exitOnChoch: true,
  riskPct: 1, capital: 100000, costPct: 0.05, slipPct: 0.05
}

export interface Trade {
  n: number; dir: 1 | -1; signal: number; entryI: number; exitI: number
  entry: number; stop: number; target: number; exit: number; reason: string
  units: number; risk: number; pnl: number; r: number; equity: number; bars: number
}

export interface Result {
  trades: Trade[]; equity: { i: number; v: number }[]
  stats: { total: number; wins: number; losses: number; winRate: number; net: number; netPct: number; pf: number; maxDD: number; avgRR: number; avgR: number; expectancy: number; avgBars: number; exposure: number }
}

/**
 * Bar-by-bar simulation. A signal on bar i uses only bars 0..i: swing points are only
 * known once confirmed (swingLen bars later). Orders fill at the next bar's open.
 * If a bar touches both stop and target, the stop is assumed first (conservative).
 */
export function backtest(d: Candle[], R: Rules, from = 0, to = d.length - 1): Result {
  const n = d.length, L = R.swingLen
  const atr = atrSeries(d, 14)
  // swing points, recorded with the bar on which they become known
  const isHigh = (i: number) => { for (let j = i - L; j <= i + L; j++) if (j !== i && (j < 0 || j >= n || d[j].high >= d[i].high)) return false; return true }
  const isLow = (i: number) => { for (let j = i - L; j <= i + L; j++) if (j !== i && (j < 0 || j >= n || d[j].low <= d[i].low)) return false; return true }

  const highs: number[] = [], lows: number[] = [] // confirmed swing indexes so far
  let trend: 0 | 1 | -1 = 0
  let brokeH = -1, brokeL = -1
  const trades: Trade[] = []
  let equity = R.capital
  const eq: { i: number; v: number }[] = [{ i: from, v: equity }]
  let pos: null | { dir: 1 | -1; signal: number; entryI: number; entry: number; stop: number; target: number; units: number; risk: number } = null
  let pending: null | { dir: 1 | -1; signal: number; stopRef: number } = null
  let inMarket = 0
  const slip = R.slipPct / 100, cost = R.costPct / 100

  for (let i = 0; i < n; i++) {
    const c = d[i]
    // newly confirmed swings (the swing at i-L is known once bar i has closed)
    const k = i - L
    if (k >= L) { if (isHigh(k)) highs.push(k); if (isLow(k)) lows.push(k) }

    // 1) fill a pending entry at this bar's open
    if (pending && !pos && i <= to) {
      const dir = pending.dir
      const entry = c.open * (1 + slip * dir)
      const a = atr[i - 1] ?? atr[i] ?? c.close * 0.02
      let stop = R.stop === 'swing' ? pending.stopRef - dir * R.stopBuffer * (a as number) : R.stop === 'atr' ? entry - dir * R.stopAtr * (a as number) : entry * (1 - dir * R.stopPct / 100)
      const dist = (entry - stop) * dir
      if (dist > 0 && dist < entry * 0.5) {
        const risk = equity * R.riskPct / 100
        const units = risk / dist
        pos = { dir, signal: pending.signal, entryI: i, entry, stop, target: entry + dir * dist * R.targetR, units, risk }
      }
      pending = null
    }

    // structure update with this bar's close (needed for CHoCH exits and trend)
    const lastH = highs[highs.length - 1], lastL = lows[lows.length - 1]
    let chochAgainst = false
    if (lastH != null && lastH !== brokeH && c.close > d[lastH].high) { if (trend === -1 && pos?.dir === -1) chochAgainst = true; trend = 1; brokeH = lastH }
    if (lastL != null && lastL !== brokeL && c.close < d[lastL].low) { if (trend === 1 && pos?.dir === 1) chochAgainst = true; trend = -1; brokeL = lastL }

    // 2) manage an open position
    if (pos && i >= pos.entryI) {
      inMarket++
      const { dir } = pos
      let exit: number | null = null, reason = ''
      const hitStop = dir === 1 ? c.low <= pos.stop : c.high >= pos.stop
      const hitTarget = dir === 1 ? c.high >= pos.target : c.low <= pos.target
      if (hitStop) { exit = dir === 1 ? Math.min(pos.stop, c.open) : Math.max(pos.stop, c.open); reason = 'Stop' }
      else if (hitTarget) { const gapped = dir === 1 ? c.open > pos.target : c.open < pos.target; exit = gapped ? c.open : pos.target; reason = 'Target' }
      else if (R.exitOnChoch && chochAgainst) { exit = c.close; reason = 'CHoCH against' }
      else if (i - pos.entryI + 1 >= R.maxBars) { exit = c.close; reason = 'Time limit' }
      else if (i >= to) { exit = c.close; reason = 'End of test' }
      if (exit != null) {
        const ex = exit * (1 - slip * dir)
        const gross = (ex - pos.entry) * dir * pos.units
        const fees = (pos.entry + ex) * pos.units * cost
        const pnl = gross - fees
        equity += pnl
        trades.push({ n: trades.length + 1, dir, signal: pos.signal, entryI: pos.entryI, exitI: i, entry: pos.entry, stop: pos.stop, target: pos.target, exit: ex, reason, units: pos.units, risk: pos.risk, pnl, r: pnl / pos.risk, equity, bars: i - pos.entryI + 1 })
        eq.push({ i, v: equity })
        pos = null
      }
    }

    // 3) look for a new signal at this bar's close (only inside the test period)
    if (!pos && !pending && i >= from && i < to && i >= 30) {
      const a = atr[i] as number | null; if (a == null) continue
      const hs = highs, ls = lows
      for (const dir of (R.direction === 'both' ? [1, -1] : R.direction === 'long' ? [1] : [-1]) as (1 | -1)[]) {
        // trend condition
        let ok = true
        if (R.trend === 'structure') ok = trend === dir
        if (R.trend === 'hhhl') {
          if (hs.length < 2 || ls.length < 2) ok = false
          else {
            const h1 = d[hs[hs.length - 1]].high, h0 = d[hs[hs.length - 2]].high, l1 = d[ls[ls.length - 1]].low, l0 = d[ls[ls.length - 2]].low
            ok = dir === 1 ? h1 > h0 && l1 > l0 : h1 < h0 && l1 < l0
          }
        }
        if (!ok) continue
        const refI = dir === 1 ? ls[ls.length - 1] : hs[hs.length - 1]
        if (refI == null) continue
        const ref = dir === 1 ? d[refI].low : d[refI].high
        // pullback: price came back to within N ATR of the last swing low (long) and still holds above it
        if (R.pullback) {
          const near = dir === 1 ? c.low <= ref + R.pullbackAtr * a && c.close > ref : c.high >= ref - R.pullbackAtr * a && c.close < ref
          if (!near) continue
        } else if ((dir === 1 && c.close <= ref) || (dir === -1 && c.close >= ref)) continue
        // confirmation candle
        const p = d[i - 1]
        const body = Math.abs(c.close - c.open), range = c.high - c.low || 1e-9
        if (R.confirm === 'engulfing') {
          const okE = dir === 1 ? c.close > c.open && p.close < p.open && c.close >= p.open && c.open <= p.close : c.close < c.open && p.close > p.open && c.close <= p.open && c.open >= p.close
          if (!okE) continue
        }
        if (R.confirm === 'rejection') {
          const wick = dir === 1 ? Math.min(c.open, c.close) - c.low : c.high - Math.max(c.open, c.close)
          const okR = wick >= 2 * body && (dir === 1 ? c.close >= c.low + range * 0.5 : c.close <= c.high - range * 0.5)
          if (!okR) continue
        }
        if (R.confirm === 'breakHigh' && !(dir === 1 ? c.close > p.high : c.close < p.low)) continue
        pending = { dir, signal: i, stopRef: ref }
        break
      }
    }
  }

  const wins = trades.filter(t => t.pnl > 0), losses = trades.filter(t => t.pnl <= 0)
  const gw = wins.reduce((a, t) => a + t.pnl, 0), gl = -losses.reduce((a, t) => a + t.pnl, 0)
  let peak = R.capital, maxDD = 0
  for (const p of eq) { peak = Math.max(peak, p.v); maxDD = Math.max(maxDD, (peak - p.v) / peak) }
  const total = trades.length
  const span = Math.max(1, to - from)
  return {
    trades, equity: eq,
    stats: {
      total, wins: wins.length, losses: losses.length, winRate: total ? wins.length / total : 0,
      net: equity - R.capital, netPct: (equity / R.capital - 1) * 100, pf: gl ? gw / gl : gw ? Infinity : 0, maxDD: maxDD * 100,
      avgRR: R.targetR, avgR: total ? trades.reduce((a, t) => a + t.r, 0) / total : 0,
      expectancy: total ? trades.reduce((a, t) => a + t.r, 0) / total : 0,
      avgBars: total ? trades.reduce((a, t) => a + t.bars, 0) / total : 0, exposure: inMarket / span * 100
    }
  }
}
