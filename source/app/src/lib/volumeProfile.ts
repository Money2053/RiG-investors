import type { Candle } from '../types'

export interface VPRow { lo: number; hi: number; vol: number; up: number; down: number; inValue: boolean }
export interface VolumeProfile { rows: VPRow[]; poc: number; vah: number; val: number; total: number; from: number; to: number }

/**
 * Volume profile (volume at price) for candles[from..to] (inclusive).
 * - The price range low..high of those bars is split into `rows` equal bins.
 * - Each bar's volume is spread over the bins its low-high range covers, in proportion to the overlap
 *   (a bar with high == low puts all its volume in the bin that holds its close).
 * - Up volume = bars that closed at or above their open, down volume = the rest.
 * - POC (point of control) = the middle of the bin with the most volume (the lower bin on a tie).
 * - Value area = 70 % of the volume: start at the POC bin and keep adding the neighbouring bin
 *   (above or below) with more volume, the upper one on a tie, until 70 % is covered.
 *   VAH / VAL are the top and bottom edges of that block of bins.
 */
export function volumeProfile(candles: Candle[], from: number, to: number, rows = 24, valuePct = 0.7): VolumeProfile | null {
  from = Math.max(0, Math.floor(from)); to = Math.min(candles.length - 1, Math.floor(to))
  const bars = candles.slice(from, to + 1).filter(c => c.volume > 0 && Number.isFinite(c.high) && Number.isFinite(c.low))
  if (!bars.length || rows < 1) return null
  let lo = Infinity, hi = -Infinity
  for (const c of bars) { if (c.low < lo) lo = c.low; if (c.high > hi) hi = c.high }
  if (hi <= lo) { hi = lo + Math.abs(lo) * 1e-6 + 1e-9 }
  const step = (hi - lo) / rows
  const R: VPRow[] = Array.from({ length: rows }, (_, k) => ({ lo: lo + k * step, hi: lo + (k + 1) * step, vol: 0, up: 0, down: 0, inValue: false }))
  const binOf = (p: number) => Math.min(rows - 1, Math.max(0, Math.floor((p - lo) / step)))
  let total = 0
  for (const c of bars) {
    const up = c.close >= c.open
    const add = (k: number, v: number) => { R[k].vol += v; if (up) R[k].up += v; else R[k].down += v }
    total += c.volume
    if (c.high <= c.low) { add(binOf(c.close), c.volume); continue }
    const a = binOf(c.low), b = binOf(c.high), span = c.high - c.low
    for (let k = a; k <= b; k++) {
      const ov = Math.min(c.high, R[k].hi) - Math.max(c.low, R[k].lo)
      if (ov > 0) add(k, c.volume * ov / span)
    }
  }
  let p = 0; for (let k = 1; k < rows; k++) if (R[k].vol > R[p].vol) p = k
  let a = p, b = p, acc = R[p].vol; const goal = total * valuePct
  while (acc < goal - 1e-9 && (a > 0 || b < rows - 1)) {
    const below = a > 0 ? R[a - 1].vol : -1, above = b < rows - 1 ? R[b + 1].vol : -1
    if (above >= below) acc += R[++b].vol; else acc += R[--a].vol
  }
  for (let k = a; k <= b; k++) R[k].inValue = true
  return { rows: R, poc: (R[p].lo + R[p].hi) / 2, vah: R[b].hi, val: R[a].lo, total, from, to }
}
