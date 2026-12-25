import type { Candle } from '../types'
import { ema, rsi, macd, vwap, vwapRolling, atr, bollinger } from './indicators'
import type { Structure } from './structure'

export interface Signal { name: string; detail: string; bull: boolean | null }
export interface Analysis { score: number; bias: 'Bullish' | 'Bearish' | 'Neutral'; signals: Signal[]; atr: number | null; rsi: number | null }

const lastOf = (s: (number | null)[]) => { for (let i = s.length - 1; i >= 0; i--) if (s[i] != null) return s[i] as number; return null }

export function analyseMarket(d: Candle[], s: Structure, intraday: boolean): Analysis {
  const sig: Signal[] = []
  if (d.length < 30) return { score: 0, bias: 'Neutral', signals: sig, atr: null, rsi: null }
  const cl = d.map(c => c.close), px = cl[cl.length - 1]
  const e20 = lastOf(ema(cl, 20)), e50 = lastOf(ema(cl, 50)), e200 = lastOf(ema(cl, 200))
  if (e20 && e50 && e200) {
    const up = e20 > e50 && e50 > e200, dn = e20 < e50 && e50 < e200
    sig.push({ name: 'EMA alignment', detail: up ? '20 > 50 > 200' : dn ? '20 < 50 < 200' : 'Mixed', bull: up ? true : dn ? false : null })
  }
  if (e200) sig.push({ name: 'Price vs EMA 200', detail: px > e200 ? 'Above' : 'Below', bull: px > e200 })
  const r = lastOf(rsi(cl))
  if (r != null) sig.push({ name: 'RSI 14', detail: r.toFixed(1) + (r > 70 ? ' overbought' : r < 30 ? ' oversold' : ''), bull: r > 55 ? true : r < 45 ? false : null })
  const m = macd(cl); const h = lastOf(m.hist), h1 = m.hist[m.hist.length - 2]
  if (h != null) sig.push({ name: 'MACD histogram', detail: h >= 0 ? (h1 != null && h > h1 ? 'Positive, rising' : 'Positive') : (h1 != null && h < h1 ? 'Negative, falling' : 'Negative'), bull: h >= 0 })
  const vw = d.some(c => c.volume > 0) ? lastOf(intraday ? vwap(d, true) : vwapRolling(d, 20)) : null
  if (vw) sig.push({ name: intraday ? 'Price vs VWAP' : 'Price vs VWAP 20', detail: px > vw ? 'Above' : 'Below', bull: px > vw })
  const bb = bollinger(cl); const bu = lastOf(bb.up), bl = lastOf(bb.lo)
  if (bu && bl) sig.push({ name: 'Bollinger position', detail: px > bu ? 'Above upper band' : px < bl ? 'Below lower band' : `${(((px - bl) / (bu - bl)) * 100).toFixed(0)}% of band`, bull: null })
  if (s.lastEvent) sig.push({ name: 'Market structure', detail: `${s.lastEvent.kind} ${s.lastEvent.bull ? 'up' : 'down'}`, bull: s.lastEvent.bull })
  const sw = s.sweeps[s.sweeps.length - 1]
  if (sw && sw.i >= d.length - 10) sig.push({ name: 'Recent liquidity sweep', detail: sw.bull ? 'Sell-side swept' : 'Buy-side swept', bull: sw.bull })
  const inZone = s.zones.find(z => (z.kind === 'demand' || z.kind === 'supply') && px <= z.top && px >= z.bottom)
  if (inZone) sig.push({ name: 'Price in zone', detail: inZone.kind === 'demand' ? 'Demand zone' : 'Supply zone', bull: inZone.kind === 'demand' })
  const votes = sig.filter(x => x.bull !== null)
  const score = votes.length ? Math.round((votes.filter(x => x.bull).length / votes.length) * 100) : 50
  return { score, bias: score >= 60 ? 'Bullish' : score <= 40 ? 'Bearish' : 'Neutral', signals: sig, atr: lastOf(atr(d)), rsi: r }
}
