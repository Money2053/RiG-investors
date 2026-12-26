import type { Candle } from '../types'

/**
 * Fair value gaps (three-candle imbalance), done the standard way:
 *  - Bullish FVG at candle i: low[i] > high[i-2] and candle i-1 closed up. Gap = high[i-2] .. low[i].
 *  - Bearish FVG at candle i: high[i] < low[i-2] and candle i-1 closed down. Gap = high[i] .. low[i-2].
 *  - Only gaps at least `minAtr` x ATR(14) tall count (tiny gaps are noise).
 *  - Gaps of the same direction from back-to-back candles that overlap are merged into one zone
 *    (a strong move would otherwise draw 3-4 stacked boxes).
 *  - Filling: price trading back into a gap shrinks it to the part still unfilled
 *    (bullish: the top comes down to the lowest low since; bearish: the bottom goes up to the highest high).
 *    When nothing is left the gap is filled and ends at that candle.
 */
export interface FVG { kind: 'fvg-bull' | 'fvg-bear'; from: number; formed: number; top: number; bottom: number; origTop: number; origBottom: number; filledAt: number | null }

export function findFVGs(d: Candle[], atr: (number | null)[], minAtr = 0.3): FVG[] {
  const out: FVG[] = []
  for (let i = 2; i < d.length; i++) {
    const a = atr[i] ?? atr[i - 1]; if (a == null) continue   // no ATR yet (first 13 bars): no size check possible
    const min = a * minAtr, mid = d[i - 1]
    let g: FVG | null = null
    if (d[i].low > d[i - 2].high && mid.close > mid.open && d[i].low - d[i - 2].high >= min)
      g = { kind: 'fvg-bull', from: i - 1, formed: i, top: d[i].low, bottom: d[i - 2].high, origTop: d[i].low, origBottom: d[i - 2].high, filledAt: null }
    else if (d[i].high < d[i - 2].low && mid.close < mid.open && d[i - 2].low - d[i].high >= min)
      g = { kind: 'fvg-bear', from: i - 1, formed: i, top: d[i - 2].low, bottom: d[i].high, origTop: d[i - 2].low, origBottom: d[i].high, filledAt: null }
    if (!g) continue
    const prev = out[out.length - 1]
    if (prev && prev.kind === g.kind && prev.formed >= i - 2 && g.bottom <= prev.top && g.top >= prev.bottom) {
      prev.top = prev.origTop = Math.max(prev.top, g.top); prev.bottom = prev.origBottom = Math.min(prev.bottom, g.bottom); prev.formed = i
    } else out.push(g)
  }
  for (const g of out) {
    g.top = g.origTop; g.bottom = g.origBottom
    for (let k = g.formed + 1; k < d.length; k++) {
      if (g.kind === 'fvg-bull') { if (d[k].low < g.top) g.top = d[k].low; if (g.top <= g.bottom) { g.filledAt = k; g.top = g.bottom; break } }
      else { if (d[k].high > g.bottom) g.bottom = d[k].high; if (g.bottom >= g.top) { g.filledAt = k; g.bottom = g.top; break } }
    }
  }
  return out
}

/** The open (unfilled) gaps to draw: the `n` most recent of each kind formed in the last `maxAge` bars. */
export function openFVGs(all: FVG[], last: number, n = 4, maxAge = 300) {
  const open = all.filter(g => g.filledAt == null && last - g.formed <= maxAge)
  return [...open.filter(g => g.kind === 'fvg-bull').slice(-n), ...open.filter(g => g.kind === 'fvg-bear').slice(-n)]
}
