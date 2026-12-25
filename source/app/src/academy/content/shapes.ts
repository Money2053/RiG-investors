import type { Candle } from '../../types'
import { legs, patch } from '../lib/scenarios'
import type { Annotations } from '../components/MiniChart'
import { UP, DOWN, BLUE, AMBER } from '../components/MiniChart'

// Small crafted charts for the candlestick and support/resistance lessons.
// Each returns candles plus the annotations that explain them.

export function anatomy(): { candles: Candle[]; ann: Annotations } {
  const d = legs(100, [[3, 104], [2, 101], [3, 106]], 2, 0.2)
  const c = patch(d, { [d.length - 3]: [102, 107.5, 100.5, 106.5], [d.length - 2]: [106.5, 107, 101, 101.8], [d.length - 1]: [101.8, 104, 97.5, 103.4] })
  const n = c.length
  return {
    candles: c,
    ann: {
      pins: [{ i: n - 3, price: 107.9, color: UP, shape: 'dot', text: 'Bullish: close above open' }, { i: n - 2, price: 99.2, color: DOWN, shape: 'dot', text: 'Bearish' }, { i: n - 1, price: 96.6, color: BLUE, shape: 'ring', text: 'Long lower wick' }]
    }
  }
}

/** Rejection at support inside an uptrend (context works) vs the same candle mid-range in a downtrend (context fails). */
export function rejectionContext() {
  const good = legs(100, [[5, 110], [4, 104], [5, 116], [4, 108.5]], 31, 0.25)
  const gi = good.length - 1
  const goodP = patch(good, { [gi]: [108.6, 109.6, 104.2, 109.3] })
  const goodNext = legs(109.3, [[4, 115]], 32, 0.2).slice(1).map((c, k) => ({ ...c, time: goodP[gi].time + (k + 1) * 86400 }))
  const g = [...goodP, ...goodNext]
  const bad = legs(130, [[5, 120], [4, 125], [5, 114], [2, 117]], 33, 0.25)
  const bi = bad.length - 1
  const badP = patch(bad, { [bi]: [115.5, 116.4, 111.8, 116.1] })
  const badNext = legs(116.1, [[2, 118], [4, 108]], 34, 0.2).slice(1).map((c, k) => ({ ...c, time: badP[bi].time + (k + 1) * 86400 }))
  const b = [...badP, ...badNext]
  return {
    good: { candles: g, ann: { zones: [{ from: 8, top: 105, bottom: 103.6, color: UP, text: 'Support: previous HL' }], pins: [{ i: gi, price: 102.6, color: BLUE, shape: 'ring' as const }] } as Annotations },
    bad: { candles: b, ann: { pins: [{ i: bi, price: 111, color: BLUE, shape: 'ring' as const, text: 'Same shape' }], lines: [{ price: 125, text: 'Last lower high', color: DOWN }] } as Annotations }
  }
}

export function engulfing() {
  const d = legs(100, [[5, 110], [4, 104.5], [5, 116], [3, 110.5]], 41, 0.2)
  const n = d.length
  const c = patch(d, { [n - 1]: [111.6, 112, 110.2, 110.6] })
  const e = { time: c[n - 1].time + 86400, open: 110.4, high: 113.6, low: 109.9, close: 113.2, volume: 0 }
  const after = legs(113.2, [[4, 118]], 42, 0.2).slice(1).map((x, k) => ({ ...x, time: e.time + (k + 1) * 86400 }))
  const all = [...c, e, ...after]
  return { candles: all, ann: { zones: [{ from: n - 2, to: n + 1, top: 113.8, bottom: 109.7, color: UP, text: 'Bullish engulfing' }] } as Annotations }
}

export function insideBar() {
  const d = legs(100, [[5, 109], [3, 106], [4, 112]], 51, 0.2)
  const n = d.length
  const mother = { time: d[n - 1].time + 86400, open: 112, high: 114.5, low: 109.5, close: 113.8, volume: 0 }
  const inside = { time: mother.time + 86400, open: 113.4, high: 114, low: 111.2, close: 112, volume: 0 }
  const brk = { time: inside.time + 86400, open: 112.2, high: 116, low: 111.8, close: 115.7, volume: 0 }
  const after = legs(115.7, [[3, 118]], 52, 0.2).slice(1).map((x, k) => ({ ...x, time: brk.time + (k + 1) * 86400 }))
  const all = [...d, mother, inside, brk, ...after]
  return { candles: all, ann: { zones: [{ from: n, to: n + 1, top: 114.5, bottom: 109.5, color: AMBER, text: 'Mother bar range' }], pins: [{ i: n + 1, price: 115.2, color: BLUE, shape: 'ring' as const, text: 'Inside bar' }] } as Annotations }
}

export function impulseCorrection() {
  const d = legs(100, [[4, 112], [7, 106.5], [4, 119], [7, 113.5], [4, 126]], 61, 0.55)
  return {
    candles: d,
    ann: { shade: [{ from: 0, to: 4, color: 'rgba(22,163,74,0.08)', text: 'Impulse' }, { from: 5, to: 11, color: 'rgba(217,119,6,0.09)', text: 'Correction' }, { from: 12, to: 15, color: 'rgba(22,163,74,0.08)', text: 'Impulse' }, { from: 16, to: 22, color: 'rgba(217,119,6,0.09)', text: 'Correction' }, { from: 23, to: 26, color: 'rgba(22,163,74,0.08)', text: 'Impulse' }] } as Annotations
  }
}

export function wicks() {
  const d = legs(100, [[5, 110], [4, 105], [5, 117]], 71, 0.2)
  const n = d.length
  const c = patch(d, { [n - 1]: [116, 121.5, 115.6, 116.6] })
  const after = legs(116.6, [[5, 110]], 72, 0.2).slice(1).map((x, k) => ({ ...x, time: c[n - 1].time + (k + 1) * 86400 }))
  return { candles: [...c, ...after], ann: { lines: [{ price: 121.5, text: 'Long upper wick: sellers rejected the high', color: DOWN }] } as Annotations }
}

export function roleReversal() {
  const d = legs(100, [[4, 110], [3, 104], [3, 109.8], [3, 104.5], [4, 115], [4, 110.4], [5, 120]], 81, 0.25)
  return { candles: d, ann: { lines: [{ price: 110, text: 'Resistance, then support', color: BLUE }], pins: [{ i: 21, price: 109.2, color: UP, shape: 'ring' as const, text: 'Retest holds' }] } as Annotations }
}

export function falseBreakout() {
  const d = legs(105, [[4, 110], [4, 101], [4, 109.6], [4, 101.5], [3, 109.5]], 91, 0.3)
  const n = d.length
  const fake = { time: d[n - 1].time + 86400, open: 109.6, high: 112.4, low: 109.2, close: 110.8, volume: 0 }
  const back = { time: fake.time + 86400, open: 110.8, high: 111.2, low: 106.8, close: 107.2, volume: 0 }
  const after = legs(107.2, [[5, 101.5]], 92, 0.2).slice(1).map((x, k) => ({ ...x, time: back.time + (k + 1) * 86400 }))
  const all = [...d, fake, back, ...after]
  return { candles: all, ann: { lines: [{ price: 110.2, text: 'Range high', color: DOWN }, { price: 100.8, text: 'Range low', color: UP }], pins: [{ i: n, price: 113.2, color: DOWN, shape: 'x' as const, text: 'Breakout fails' }] } as Annotations }
}

export function sweep() {
  const d = legs(108, [[4, 101], [3, 105], [3, 101.1], [3, 104.5]], 101, 0.25)
  const n = d.length
  const sw = { time: d[n - 1].time + 86400, open: 104.2, high: 104.6, low: 98.6, close: 102.6, volume: 0 }
  const after = legs(102.6, [[6, 110]], 102, 0.2).slice(1).map((x, k) => ({ ...x, time: sw.time + (k + 1) * 86400 }))
  return { candles: [...d, sw, ...after], ann: { lines: [{ price: 101, text: 'Equal lows: stop orders sit below', color: UP }], pins: [{ i: n, price: 97.8, color: AMBER, shape: 'ring' as const, text: 'Sweep' }] } as Annotations }
}

export function trendline() {
  const d = legs(100, [[4, 108], [3, 104], [4, 112], [3, 108], [4, 116], [3, 112], [4, 120]], 111, 0.2)
  const lows = [0, 7, 14, 21].map(i => ({ i, price: Math.min(...d.slice(Math.max(0, i - 1), i + 2).map(c => c.low)) }))
  return { candles: d, ann: { paths: [{ points: [lows[1], lows[2], lows[3]].concat([{ i: d.length - 1, price: lows[3].price + (lows[3].price - lows[1].price) / (lows[3].i - lows[1].i) * (d.length - 1 - lows[3].i) }]), color: BLUE }] } as Annotations }
}

export function supplyDemand() {
  const d = legs(100, [[3, 103], [2, 101.5], [3, 110], [5, 106], [3, 104], [5, 112]], 121, 0.2)
  return { candles: d, ann: { zones: [{ from: 4, top: 103.2, bottom: 100.9, color: UP, text: 'Demand: base before the impulse' }] } as Annotations }
}

export function strongWeakPullback() {
  const strong = legs(100, [[5, 112], [2, 109.5], [5, 121], [2, 118.5], [4, 127]], 131, 0.2)
  const weak = legs(100, [[5, 112], [6, 103.5], [5, 113], [6, 104.5], [4, 110]], 132, 0.3)
  return { strong, weak }
}
