import type { Candle } from '../../types'
import { analyse, pivots, type Structure } from '../../lib/structure'
import type { Annotations } from '../components/MiniChart'
import { UP, DOWN, MUTE } from '../components/MiniChart'

/** Annotations for swing labels, BOS/CHoCH and the swing path, from the same rules the course teaches. */
export function structureAnn(d: Candle[], len = 3, o: { labels?: boolean; breaks?: boolean; path?: boolean; lastN?: number } = {}): { ann: Annotations; s: Structure } {
  const s = analyse(d, len)
  const ann: Annotations = { labels: [], segments: [], paths: [] }
  const sw = o.lastN ? s.swings.slice(-o.lastN) : s.swings
  if (o.labels !== false) ann.labels = sw.map(w => ({ i: w.i, text: w.label, above: w.high }))
  if (o.path) ann.paths = [{ points: sw.map(w => ({ i: w.i, price: w.price })), color: MUTE }]
  if (o.breaks !== false) ann.segments = s.events.map(e => ({ from: e.from, to: e.to, price: e.price, text: e.kind, color: e.bull ? UP : DOWN, dashed: e.kind === 'BOS', below: !e.bull }))
  return { ann, s }
}

/** Plain-language reading of a chart's structure. */
export function describe(d: Candle[], s: Structure, fmtDate = (t: number) => new Date(t * 1000).toISOString().slice(0, 10)) {
  const highs = s.swings.filter(w => w.high).slice(-2), lows = s.swings.filter(w => !w.high).slice(-2)
  const parts: string[] = []
  const trend = s.trend === 'up' ? 'up' : s.trend === 'down' ? 'down' : 'unclear'
  if (highs.length === 2 && lows.length === 2) {
    parts.push(`The last two swing highs are ${highs[0].price.toFixed(2)} then ${highs[1].price.toFixed(2)} (${highs[1].label}); the last two swing lows are ${lows[0].price.toFixed(2)} then ${lows[1].price.toFixed(2)} (${lows[1].label}).`)
  }
  if (s.lastEvent) parts.push(`The most recent structural event is a ${s.lastEvent.kind} ${s.lastEvent.bull ? 'up' : 'down'} on ${fmtDate(d[s.lastEvent.to].time)}, when price closed ${s.lastEvent.bull ? 'above' : 'below'} ${s.lastEvent.price.toFixed(2)}.`)
  else parts.push('No swing point has been broken on a closing basis yet, so there is no structural event.')
  const lastLow = lows[lows.length - 1], lastHigh = highs[highs.length - 1]
  if (trend === 'up' && lastLow) parts.push(`Structure is bullish. The bias stays bullish while price holds above the last swing low at ${lastLow.price.toFixed(2)}; a close below it would be a change of character.`)
  if (trend === 'down' && lastHigh) parts.push(`Structure is bearish. The bias stays bearish while price holds below the last swing high at ${lastHigh.price.toFixed(2)}; a close above it would be a change of character.`)
  if (trend === 'unclear') parts.push('Without a confirmed break, treat direction as neutral.')
  return { trend, text: parts.join(' ') }
}

export { pivots }
