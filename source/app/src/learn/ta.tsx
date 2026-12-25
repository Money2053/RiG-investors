import { useMemo, useState } from 'react'
import type { Candle } from '../types'
import MiniChart, { UP, DOWN, BLUE, AMBER, MUTE, type Annotations } from '../academy/components/MiniChart'
import { Panel } from '../academy/components/Exercises'
import { LessonHeader, Block, Callout, Section, Quiz } from '../academy/components/Learn'
import { legs, patch } from '../academy/lib/scenarios'
import { structureAnn, describe } from '../academy/lib/annotate'
import { useReal, toCandles, fmtDate } from '../academy/lib/real'
import { sma, rsi } from '../lib/indicators'

const btn = (on: boolean) => `min-h-[40px] rounded-full px-4 text-[14px] font-semibold ${on ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'}`
const T = ({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) => (
  <div className="my-3 overflow-x-auto"><table className="w-full min-w-[600px] text-left text-[15px]">
    <thead className="text-gray-500"><tr>{head.map(h => <th key={h} className="py-2 pr-3">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-gray-200">{r.map((c, j) => <td key={j} className={`py-2 pr-3 align-top ${j === 0 ? 'font-semibold' : ''}`}>{c}</td>)}</tr>)}</tbody>
  </table></div>
)
const cum = (l: [number, number][]) => { const out: number[] = []; let s = 0; for (const [n] of l) { s += n; out.push(s) } return out }

// ---------------------------------------------------------------- chart patterns
type PatKey = 'hs' | 'ihs' | 'dt' | 'db' | 'flag' | 'asc'
interface Pattern { name: string; bias: 'Bearish reversal' | 'Bullish reversal' | 'Bullish continuation'; build: (seed: number) => { d: Candle[]; ann: Annotations }; how: string; target: string }

function mk(start: number, l: [number, number][], seed: number) { return { d: legs(start, l, seed, 0.25, 0.3), at: cum(l) } }

export const PATTERNS: Record<PatKey, Pattern> = {
  hs: { name: 'Head and shoulders', bias: 'Bearish reversal', how: 'Three peaks after an uptrend, the middle one highest. Confirmed when price closes below the neckline joining the two lows.', target: 'Height from head to neckline, projected down from the break.',
    build: seed => { const l: [number, number][] = [[8, 100], [6, 120], [4, 112], [6, 130], [5, 112], [5, 121], [5, 108], [6, 96]]; const { d, at } = mk(88, l, seed)
      return { d, ann: { labels: [{ i: at[1], text: 'Left shoulder', above: true }, { i: at[3], text: 'Head', above: true }, { i: at[5], text: 'Right shoulder', above: true }],
        segments: [{ from: at[2] - 6, to: d.length - 1, price: 112, text: 'Neckline', color: BLUE }], lines: [{ price: 94, text: 'Target 94 = 112 − (130 − 112)', color: DOWN, dashed: true }] } } } },
  ihs: { name: 'Inverse head and shoulders', bias: 'Bullish reversal', how: 'Three troughs after a downtrend, the middle one lowest. Confirmed when price closes above the neckline.', target: 'Depth from head to neckline, projected up from the break.',
    build: seed => { const l: [number, number][] = [[8, 130], [6, 110], [4, 118], [6, 100], [5, 118], [5, 109], [5, 122], [6, 134]]; const { d, at } = mk(142, l, seed)
      return { d, ann: { labels: [{ i: at[1], text: 'Left shoulder', above: false }, { i: at[3], text: 'Head', above: false }, { i: at[5], text: 'Right shoulder', above: false }],
        segments: [{ from: at[2] - 6, to: d.length - 1, price: 118, text: 'Neckline', color: BLUE }], lines: [{ price: 136, text: 'Target 136 = 118 + (118 − 100)', color: UP, dashed: true }] } } } },
  dt: { name: 'Double top', bias: 'Bearish reversal', how: 'Two peaks at about the same level with a low between them. Confirmed by a close below that low.', target: 'Height of the peaks above the middle low, projected down.',
    build: seed => { const l: [number, number][] = [[10, 125], [5, 112], [5, 125], [6, 108], [5, 100]]; const { d, at } = mk(102, l, seed)
      return { d, ann: { labels: [{ i: at[0], text: 'Top 1', above: true }, { i: at[2], text: 'Top 2', above: true }], segments: [{ from: at[0], to: d.length - 1, price: 112, text: 'Neckline (middle low)', color: BLUE }, { from: at[0] - 2, to: at[2] + 2, price: 125, color: DOWN, dashed: true, text: 'Resistance' }],
        lines: [{ price: 99, text: 'Target 99 = 112 − 13', color: DOWN, dashed: true }] } } } },
  db: { name: 'Double bottom', bias: 'Bullish reversal', how: 'Two troughs at about the same level with a high between them. Confirmed by a close above that high.', target: 'Depth of the troughs below the middle high, projected up.',
    build: seed => { const l: [number, number][] = [[10, 105], [5, 118], [5, 105], [6, 122], [5, 131]]; const { d, at } = mk(128, l, seed)
      return { d, ann: { labels: [{ i: at[0], text: 'Bottom 1', above: false }, { i: at[2], text: 'Bottom 2', above: false }], segments: [{ from: at[0], to: d.length - 1, price: 118, text: 'Neckline (middle high)', color: BLUE }, { from: at[0] - 2, to: at[2] + 2, price: 105, color: UP, dashed: true, text: 'Support', below: true }],
        lines: [{ price: 131, text: 'Target 131 = 118 + 13', color: UP, dashed: true }] } } } },
  flag: { name: 'Bull flag', bias: 'Bullish continuation', how: 'A sharp rise (the pole), then a short, shallow pullback in a small falling channel. Confirmed when price breaks above the flag.', target: 'Height of the pole, projected up from the breakout.',
    build: seed => { const l: [number, number][] = [[6, 102], [5, 125], [3, 121], [2, 123], [3, 119], [2, 121], [7, 145]]; const { d, at } = mk(98, l, seed)
      return { d, ann: { shade: [{ from: at[0], to: at[1], color: '#16a34a22', text: 'Pole' }, { from: at[1], to: at[5], color: '#2563eb1a', text: 'Flag' }],
        paths: [{ points: [{ i: at[1], price: 126 }, { i: at[5], price: 122 }], color: BLUE, dashed: true }, { points: [{ i: at[1], price: 120 }, { i: at[5], price: 117.5 }], color: BLUE, dashed: true }],
        lines: [{ price: 144, text: 'Target ≈ breakout 121 + pole 23', color: UP, dashed: true }] } } } },
  asc: { name: 'Ascending triangle', bias: 'Bullish continuation', how: 'A flat ceiling with rising lows: buyers keep paying more while sellers hold one price. Confirmed by a close above the ceiling.', target: 'Height of the triangle at its widest, projected up from the breakout.',
    build: seed => { const l: [number, number][] = [[6, 120], [4, 108], [4, 120], [3, 112], [3, 120], [2, 116], [2, 120], [6, 133]]; const { d, at } = mk(110, l, seed)
      return { d, ann: { segments: [{ from: at[0] - 1, to: at[6] + 2, price: 120, text: 'Flat ceiling', color: DOWN }], paths: [{ points: [{ i: at[1], price: 108 }, { i: at[5], price: 116 }], color: UP, dashed: true }],
        lines: [{ price: 132, text: 'Target 132 = 120 + (120 − 108)', color: UP, dashed: true }] } } } }
}

export function PatternExplorer() {
  const [k, setK] = useState<PatKey>('hs'); const [lab, setLab] = useState(true)
  const p = PATTERNS[k]; const b = useMemo(() => p.build(4), [k])
  return (
    <Panel title="Chart pattern explorer" note="Illustrative charts. Switch the labels off and try to see the pattern yourself.">
      <div className="mb-3 flex flex-wrap gap-2">{(Object.keys(PATTERNS) as PatKey[]).map(x => <button key={x} className={btn(k === x)} aria-pressed={k === x} onClick={() => setK(x)}>{PATTERNS[x].name}</button>)}</div>
      <MiniChart candles={b.d} ann={lab ? b.ann : undefined} height={330} ariaLabel={p.name} />
      <label className="mt-2 flex min-h-[44px] items-center gap-2 text-[15px]"><input type="checkbox" className="h-5 w-5" checked={lab} onChange={e => setLab(e.target.checked)} /> Show labels</label>
      <div className="grid gap-3 sm:grid-cols-3 text-[15px]">
        <div className="rounded-2xl bg-gray-50 p-4"><b>{p.bias}</b><p className="m-0 mt-1 text-gray-700">{p.how}</p></div>
        <div className="rounded-2xl bg-gray-50 p-4"><b>Measured target</b><p className="m-0 mt-1 text-gray-700">{p.target}</p></div>
        <div className="rounded-2xl bg-gray-50 p-4"><b>Invalidation</b><p className="m-0 mt-1 text-gray-700">Price closes back through the neckline or ceiling after the break, or the pattern's last swing is broken.</p></div>
      </div>
    </Panel>
  )
}

// ---------------------------------------------------------------- candlestick patterns
type CKey = 'hammer' | 'bullEng' | 'morning' | 'star' | 'bearEng' | 'doji'
interface CPat { name: string; bias: string; build: () => { d: Candle[]; i: number[] }; read: string }
export const CANDLES: Record<CKey, CPat> = {
  hammer: { name: 'Hammer', bias: 'Bullish, at the end of a fall', read: 'A small body near the top and a lower wick at least twice the body. Sellers pushed price down, buyers pushed it all the way back.',
    build: () => { const d = patch(legs(130, [[14, 108], [6, 117]], 2, 0.2, 0.2), { 14: [108.2, 108.8, 102.6, 108.6] }); return { d, i: [14] } } },
  bullEng: { name: 'Bullish engulfing', bias: 'Bullish, at the end of a fall', read: 'A green body that completely covers the previous red body. Buyers took control within one session.',
    build: () => { const d = patch(legs(130, [[14, 108], [6, 118]], 3, 0.2, 0.2), { 13: [110.4, 110.8, 108.6, 109], 14: [108.4, 111.6, 108, 111.3] }); return { d, i: [13, 14] } } },
  morning: { name: 'Morning star', bias: 'Bullish, three candles', read: 'A long red candle, a small-bodied candle that pauses, then a long green candle closing well into the first one.',
    build: () => { const d = patch(legs(130, [[14, 107], [6, 117]], 5, 0.2, 0.2), { 12: [112, 112.3, 107.8, 108], 13: [107.6, 108.2, 106.4, 107.4], 14: [107.8, 111.4, 107.6, 111.1] }); return { d, i: [12, 13, 14] } } },
  star: { name: 'Shooting star', bias: 'Bearish, after a rise', read: 'A small body near the low and an upper wick at least twice the body. Buyers pushed up, sellers pushed it all the way back.',
    build: () => { const d = patch(legs(100, [[14, 122], [6, 113]], 6, 0.2, 0.2), { 14: [121.8, 127.4, 121.4, 121.6] }); return { d, i: [14] } } },
  bearEng: { name: 'Bearish engulfing', bias: 'Bearish, after a rise', read: 'A red body that completely covers the previous green body. Sellers took control within one session.',
    build: () => { const d = patch(legs(100, [[14, 122], [6, 112]], 7, 0.2, 0.2), { 13: [120, 122, 119.6, 121.6], 14: [122, 122.6, 118.4, 118.8] }); return { d, i: [13, 14] } } },
  doji: { name: 'Doji', bias: 'Indecision', read: 'Open and close almost equal, with wicks on both sides. Neither side won. It matters most after a long move, and needs the next candle to confirm.',
    build: () => { const d = patch(legs(100, [[14, 122], [6, 116]], 8, 0.2, 0.2), { 14: [121.9, 124.4, 119.6, 122] }); return { d, i: [14] } } }
}

export function CandleExplorer() {
  const [k, setK] = useState<CKey>('hammer')
  const p = CANDLES[k]; const b = useMemo(() => p.build(), [k])
  const ann: Annotations = { shade: [{ from: b.i[0], to: b.i[b.i.length - 1], color: '#f59e0b33', text: p.name }] }
  return (
    <Panel title="Candlestick pattern explorer" note="Each pattern is shown where it carries meaning: reversal patterns at the end of a move.">
      <div className="mb-3 flex flex-wrap gap-2">{(Object.keys(CANDLES) as CKey[]).map(x => <button key={x} className={btn(k === x)} aria-pressed={k === x} onClick={() => setK(x)}>{CANDLES[x].name}</button>)}</div>
      <MiniChart candles={b.d} ann={ann} height={300} ariaLabel={p.name} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2 text-[15px]">
        <div className="rounded-2xl bg-gray-50 p-4"><b>{p.bias}</b><p className="m-0 mt-1 text-gray-700">{p.read}</p></div>
        <div className="rounded-2xl bg-gray-50 p-4"><b>Use it like this</b><p className="m-0 mt-1 text-gray-700">Only at a level that matters (support, resistance, a trendline), and only with the next candle's confirmation. In the middle of nowhere it is noise.</p></div>
      </div>
    </Panel>
  )
}

// ---------------------------------------------------------------- support and resistance
export function SRDemo() {
  const l: [number, number][] = [[5, 100], [4, 110], [4, 101], [4, 110], [4, 102], [4, 110.4], [4, 104], [5, 118], [4, 110.6], [6, 124]]
  const d = useMemo(() => legs(96, l, 9, 0.2, 0.25), []); const at = cum(l)
  const ann: Annotations = {
    zones: [{ from: at[0] - 1, to: at[6] + 1, top: 111, bottom: 109.2, color: '#dc2626', text: 'Resistance: three rejections' }, { from: at[7] - 1, to: d.length - 1, top: 111, bottom: 109.2, color: '#16a34a', text: 'Same zone becomes support' }, { from: at[0] - 1, to: at[6], top: 101.8, bottom: 100, color: '#16a34a', text: 'Support' }],
    labels: [{ i: at[6] + 2, text: 'Breakout', above: true, color: BLUE }, { i: at[8], text: 'Retest', above: false, color: BLUE }]
  }
  return (
    <Panel title="Support, resistance and role reversal" note="An illustrative range, a breakout and a retest.">
      <MiniChart candles={d} ann={ann} height={320} ariaLabel="Range breakout and retest" />
    </Panel>
  )
}

// ---------------------------------------------------------------- trend on real charts
export function RealTrend() {
  const real = useReal()
  const list = real?.stocks ?? []
  const [sym, setSym] = useState('VOLV-B.ST')
  const st = list.find(s => s.s === sym) ?? list[0]
  const view = useMemo(() => {
    if (!st) return null
    const all = toCandles(st), c = all.map(x => x.close), s50 = sma(c, 50), s200 = sma(c, 200), r = rsi(c)
    const from = Math.max(0, all.length - 160), d = all.slice(from)
    const { ann, s } = structureAnn(d, 3)
    ann.paths = [...(ann.paths ?? []),
      { points: d.map((_, i) => s50[from + i] == null ? null : { i, price: s50[from + i] as number }).filter(Boolean) as { i: number; price: number }[], color: AMBER },
      { points: d.map((_, i) => s200[from + i] == null ? null : { i, price: s200[from + i] as number }).filter(Boolean) as { i: number; price: number }[], color: MUTE }]
    const last = c[c.length - 1], a50 = s50[s50.length - 1] as number, a200 = s200[s200.length - 1] as number
    return { d, ann, txt: describe(d, s, fmtDate), last, a50, a200, r: r[r.length - 1] as number }
  }, [st])
  if (!real) return <Panel title="Trend on a real chart"><p className="text-gray-600">Loading real price data…</p></Panel>
  if (!st || !view) return null
  return (
    <Panel title="Read the trend on a real chart" note="Real daily prices. Swings are marked with the 3-bar rule; orange is the 50-day average, grey the 200-day.">
      <select value={st.s} onChange={e => setSym(e.target.value)} className="mb-3 min-h-[44px] rounded-xl border border-gray-300 px-3 text-[15px]">{list.map(s => <option key={s.s} value={s.s}>{s.s} · {s.n}</option>)}</select>
      <MiniChart candles={view.d} ann={view.ann} height={340} ariaLabel={`${st.n} daily chart with swing labels and moving averages`} />
      <div className="mt-3 grid gap-3 sm:grid-cols-3 text-[15px]">
        <div className="rounded-2xl bg-gray-50 p-4"><b>Structure</b><p className="m-0 mt-1 text-gray-700"><b className="capitalize">{view.txt.trend}.</b> {view.txt.text}</p></div>
        <div className="rounded-2xl bg-gray-50 p-4"><b>Moving averages</b><p className="m-0 mt-1 text-gray-700">Close {view.last.toFixed(2)} is {view.last > view.a50 ? 'above' : 'below'} the 50-day ({view.a50.toFixed(2)}) and {view.last > view.a200 ? 'above' : 'below'} the 200-day ({view.a200.toFixed(2)}).</p></div>
        <div className="rounded-2xl bg-gray-50 p-4"><b>Momentum</b><p className="m-0 mt-1 text-gray-700">Daily RSI 14 is {view.r.toFixed(1)}: {view.r > 70 ? 'overbought territory, strong momentum' : view.r < 30 ? 'oversold territory, weak momentum' : view.r >= 50 ? 'above 50, momentum leans up' : 'below 50, momentum leans down'}.</p></div>
      </div>
    </Panel>
  )
}

// ---------------------------------------------------------------- spot the pattern
export function SpotIt() {
  const all = useMemo(() => [...(Object.keys(PATTERNS) as PatKey[]).map(k => ({ kind: 'p' as const, k, name: PATTERNS[k].name })), ...(Object.keys(CANDLES) as CKey[]).map(k => ({ kind: 'c' as const, k, name: CANDLES[k].name }))], [])
  const order = useMemo(() => [3, 7, 0, 10, 5, 8, 1, 11, 2, 6, 4, 9], [])
  const [n, setN] = useState(0); const [pick, setPick] = useState<string | null>(null); const [score, setScore] = useState(0)
  const cur = all[order[n % order.length]]
  const chart = useMemo(() => cur.kind === 'p' ? PATTERNS[cur.k as PatKey].build(20 + n) : (() => { const b = CANDLES[cur.k as CKey].build(); return { d: b.d, ann: {} as Annotations, i: b.i } })(), [cur, n])
  const opts = useMemo(() => { const same = all.filter(x => x.kind === cur.kind && x.name !== cur.name).map(x => x.name); const r = [...same].sort((a, b) => ((a.length * 7 + n) % 5) - ((b.length * 7 + n) % 5)).slice(0, 3); return [...r, cur.name].sort() }, [cur, n])
  const choose = (o: string) => { if (pick) return; setPick(o); if (o === cur.name) setScore(s => s + 1) }
  return (
    <Panel title="Practice: spot the pattern" note={`Question ${n + 1} of ${order.length} · score ${score}. ${cur.kind === 'c' ? 'Look at the last few candles before the move turns.' : 'Look at the whole shape.'}`}>
      <MiniChart candles={chart.d} ann={pick ? (cur.kind === 'p' ? chart.ann : { shade: [{ from: (chart as any).i[0], to: (chart as any).i.at(-1), color: '#f59e0b33', text: cur.name }] }) : undefined} height={300} ariaLabel="Chart with a pattern to identify" />
      <div className="mt-3 flex flex-wrap gap-2">
        {opts.map(o => <button key={o} disabled={!!pick} onClick={() => choose(o)} className={`min-h-[44px] rounded-full px-4 text-[15px] font-semibold ${pick ? (o === cur.name ? 'bg-emerald-600 text-white' : o === pick ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-400') : 'bg-gray-100 text-gray-800 hover:bg-gray-200'}`}>{o}</button>)}
      </div>
      {pick && (
        <div className="mt-3">
          <p className={`m-0 font-semibold ${pick === cur.name ? 'text-emerald-700' : 'text-red-700'}`}>{pick === cur.name ? 'Correct.' : `It's a ${cur.name.toLowerCase()}.`}</p>
          <p className="m-0 mt-1 text-gray-700">{cur.kind === 'p' ? PATTERNS[cur.k as PatKey].how : CANDLES[cur.k as CKey].read}</p>
          {n < order.length - 1 ? <button className="mt-2 min-h-[44px] rounded-full bg-gray-900 px-6 font-semibold text-white" onClick={() => { setN(n + 1); setPick(null) }}>Next</button> : <p className="m-0 mt-2 font-semibold">Finished: {score} of {order.length}.</p>}
        </div>
      )}
    </Panel>
  )
}

// ================================================================ lessons
export function TA1() {
  return (<>
    <LessonHeader n="Technical Analysis · Concept 1" title="Trend and market structure" level="Beginner"
      intro={<>The first question on any chart: which way is price going? Trends move in swings, and the pattern of highs and lows tells you the direction before any indicator does.</>}
      objectives={['Define uptrend, downtrend and range by their swings', 'Spot a break of structure', 'Read trend on a real chart with moving averages']} />
    <T head={['Trend', 'Swings', 'What to do']} rows={[
      ['Uptrend', 'Higher highs (HH) and higher lows (HL)', 'Look for buys at higher lows; the trend is intact until the last higher low breaks'],
      ['Downtrend', 'Lower highs (LH) and lower lows (LL)', 'Look for sells at lower highs, or stay out if you only buy'],
      ['Range', 'Highs and lows at roughly the same levels', 'Buy near support, sell near resistance, or wait for a breakout']
    ]} />
    <Block label="Dow Theory, around 1900" tone="blue"><p>Charles Dow described trends as series of rising or falling peaks and troughs, and said a trend stays in force until it gives a clear signal that it has reversed. Every modern trend tool builds on that idea.</p></Block>
    <RealTrend />
    <Callout title="Go deeper">Course 6, Read, Test, Trade, covers this in Module 1: structure, break of structure (BOS) and change of character (CHoCH) in eight lessons with exercises.</Callout>
    <Quiz id="q-ta-1" questions={[
      { q: 'Higher highs and higher lows describe…', options: ['A downtrend', 'An uptrend', 'A range', 'Nothing'], answer: 1, why: 'Rising peaks and troughs.' },
      { q: 'When is an uptrend in doubt?', options: ['After any red candle', 'When the last higher low is broken', 'When RSI is 60', 'On Mondays'], answer: 1, why: 'Breaking the last higher low breaks the structure.' },
      { q: 'Price is above a rising 200-day average with higher lows. The long-term trend is…', options: ['Up', 'Down', 'Unknown', 'Sideways'], answer: 0, why: 'Structure and the average agree.' },
      { q: 'Who first described trends as series of peaks and troughs?', options: ['Charles Dow', 'Warren Buffett', 'John Bollinger', 'Steve Nison'], answer: 0, why: 'Dow, in Wall Street Journal editorials around 1900.' }
    ]} />
  </>)
}
export function TA2() {
  return (<>
    <LessonHeader n="Technical Analysis · Concept 2" title="Support and resistance" level="Beginner"
      intro={<>Prices remember. Levels where buyers or sellers acted before tend to matter again, because the same people, orders and memories are still there.</>}
      objectives={['Draw support and resistance as zones', 'Explain why broken resistance often becomes support', 'Judge the strength of a level']} />
    <SRDemo />
    <T head={['What makes a level stronger', 'Why']} rows={[
      ['More touches and clear rejections', 'More traders noticed it and acted there'],
      ['Higher timeframe', 'A weekly level is watched by far more money than a 5-minute one'],
      ['Big volume at the level', 'A lot of positions were opened there'],
      ['Round numbers (100, 500, 1,000)', 'Orders cluster at them'],
      ['Recent', 'Old levels lose relevance as the market changes']
    ]} />
    <Block label="Role reversal" tone="green"><p>Once resistance breaks, traders who sold there are wrong and many buy back near the old level, while traders who missed the breakout buy the retest. So old resistance often becomes new support, and the reverse.</p></Block>
    <Quiz id="q-ta-2" questions={[
      { q: 'Should support be drawn as an exact line?', options: ['Yes, to the cent', 'No: as a zone', 'Only on weekly charts', 'Only with RSI'], answer: 1, why: 'Price reacts around levels, not exactly at them.' },
      { q: 'Price breaks above resistance and comes back to it. Often the old resistance…', options: ['Becomes support', 'Disappears', 'Becomes a target', 'Turns into a gap'], answer: 0, why: 'Role reversal.' },
      { q: 'Which level is usually stronger?', options: ['One touch on a 5-minute chart', 'Several touches on a weekly chart', 'A random price', 'Yesterday\'s close only'], answer: 1, why: 'More touches, higher timeframe.' },
      { q: 'Why do round numbers act as levels?', options: ['Exchanges require it', 'Orders cluster at them', 'They never do', 'Taxes'], answer: 1, why: 'People place orders at round prices.' }
    ]} />
  </>)
}
export function TA3() {
  return (<>
    <LessonHeader n="Technical Analysis · Concept 3" title="Chart patterns" level="Intermediate"
      intro={<>Chart patterns are recurring shapes made by the fight between buyers and sellers. Each has a confirmation point, a measured target and a point where it is wrong.</>}
      objectives={['Recognise six classic patterns', 'Know the confirmation point for each', 'Calculate a measured target and an invalidation level']} />
    <PatternExplorer />
    <T head={['Pattern', 'Type', 'Confirmation', 'Measured target']} rows={[
      ['Head and shoulders', 'Bearish reversal', 'Close below the neckline', 'Head to neckline, projected down'],
      ['Inverse head and shoulders', 'Bullish reversal', 'Close above the neckline', 'Head to neckline, projected up'],
      ['Double top / bottom', 'Reversal', 'Close through the middle low / high', 'Pattern height, projected'],
      ['Bull flag', 'Continuation', 'Break above the flag', 'Pole height from the breakout'],
      ['Ascending triangle', 'Continuation (usually)', 'Close above the flat ceiling', 'Widest height, projected up'],
      ['Descending triangle', 'Continuation down (usually)', 'Close below the flat floor', 'Widest height, projected down']
    ]} />
    <Callout title="Patterns are probabilities">Thomas Bulkowski's large studies of chart patterns (Encyclopedia of Chart Patterns) found that many patterns fail or fall short of their targets. Wait for confirmation, use the invalidation level as your stop, and test a pattern on your own markets before trusting it.</Callout>
    <Quiz id="q-ta-3" questions={[
      { q: 'Head 130, neckline 112. Head-and-shoulders target after the break?', options: ['94', '112', '130', '76'], answer: 0, why: '112 − (130 − 112) = 94.' },
      { q: 'When is a double bottom confirmed?', options: ['At the second bottom', 'When price closes above the middle high', 'Immediately', 'Never'], answer: 1, why: 'Before that it is only a possible pattern.' },
      { q: 'A bull flag is…', options: ['A reversal pattern', 'A continuation pattern after a sharp rise', 'A candlestick', 'An indicator'], answer: 1, why: 'A pause before the trend continues.' },
      { q: 'An ascending triangle has…', options: ['A flat ceiling and rising lows', 'A flat floor and falling highs', 'Two equal tops', 'Three peaks'], answer: 0, why: 'Buyers keep paying more under a fixed sell level.' },
      { q: 'What should you do before the confirmation point?', options: ['Trade at full size', 'Wait: the pattern may not complete', 'Double the position', 'Ignore stops'], answer: 1, why: 'Unconfirmed patterns fail often.' }
    ]} />
  </>)
}
export function TA4() {
  return (<>
    <LessonHeader n="Technical Analysis · Concept 4" title="Candlestick patterns" level="Beginner"
      intro={<>One to three candles can show a shift in control between buyers and sellers. Their meaning depends entirely on where they appear.</>}
      objectives={['Recognise six key candlestick patterns', 'Read what each says about buyers and sellers', 'Use location and confirmation to filter them']} />
    <CandleExplorer />
    <T head={['Pattern', 'Candles', 'Where it matters', 'Signal']} rows={[
      ['Hammer', '1', 'After a fall, at support', 'Bullish'],
      ['Bullish engulfing', '2', 'After a fall, at support', 'Bullish'],
      ['Morning star', '3', 'After a fall', 'Bullish'],
      ['Shooting star', '1', 'After a rise, at resistance', 'Bearish'],
      ['Bearish engulfing', '2', 'After a rise, at resistance', 'Bearish'],
      ['Doji', '1', 'After a long move', 'Indecision; wait for the next candle']
    ]} />
    <Block label="History" tone="blue"><p>Candlestick charts trace back to 18th-century Japanese rice trading, traditionally credited to Munehisa Homma. Steve Nison's <i>Japanese Candlestick Charting Techniques</i> (1991) introduced them to Western traders.</p></Block>
    <Quiz id="q-ta-4" questions={[
      { q: 'A hammer has…', options: ['A long upper wick', 'A long lower wick and a small body near the top', 'No wicks', 'Two bodies'], answer: 1, why: 'Sellers pushed down, buyers recovered.' },
      { q: 'A bullish engulfing in the middle of a range, far from any level, is…', options: ['A strong buy', 'Weak evidence', 'A sell', 'Always ignored by everyone'], answer: 1, why: 'Location gives a pattern its meaning.' },
      { q: 'A shooting star appears after a rise at resistance. It suggests…', options: ['Buyers lost control in that session', 'A guaranteed crash', 'More buying', 'Nothing'], answer: 0, why: 'The long upper wick shows rejected buying.' },
      { q: 'What should follow a doji before acting?', options: ['Nothing', 'A confirming next candle', 'Ten more dojis', 'A dividend'], answer: 1, why: 'A doji alone is indecision.' }
    ]} />
  </>)
}
export function TA5() {
  return (<>
    <LessonHeader n="Technical Analysis · Concept 5" title="Indicators and volume" level="Intermediate"
      intro={<>Indicators turn price and volume into numbers that are easier to compare. Use them to confirm what trend and levels already show, not to replace them.</>}
      objectives={['Choose one indicator for trend, one for momentum and one for volatility', 'Use volume to confirm breakouts', 'Combine all five concepts in one checklist']} />
    <T head={['Job', 'Indicator', 'Common reading']} rows={[
      ['Trend', 'Moving averages (SMA/EMA 20, 50, 200)', 'Price above a rising average = uptrend; 50 crossing 200 = golden or death cross'],
      ['Momentum', 'RSI 14, MACD', 'RSI above 70 overbought, below 30 oversold; divergence warns of a slowing move'],
      ['Volatility', 'ATR, Bollinger Bands', 'Sets stop distance; narrow bands warn of a bigger move coming'],
      ['Participation', 'Volume, VWAP', 'Breakouts on heavy volume are more reliable']
    ]} />
    <RealTrend />
    <Section title="Putting the five concepts together">
      <ol className="grid list-none gap-2 p-0">{[
        ['Trend', 'What is the structure on the higher and the trading timeframe?'],
        ['Level', 'Is price at support, resistance or a pattern boundary?'],
        ['Pattern', 'Is there a confirmed chart pattern, with a target and an invalidation level?'],
        ['Candle', 'Did a candlestick pattern appear at that level, and was it confirmed?'],
        ['Indicators and volume', 'Do momentum and volume agree, or warn?']
      ].map(([a, b], i) => <li key={a} className="flex gap-3 rounded-2xl border border-gray-200 p-3 text-[16px]"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teal-600 font-bold text-white">{i + 1}</span><div><b>{a}.</b> {b}</div></li>)}</ol>
      <Callout title="Then test it">The checklist is a hypothesis. Course 6, Read, Test, Trade, shows in Module 3 how to turn it into rules and test them on real stocks before you risk money.</Callout>
    </Section>
    <SpotIt />
    <Quiz id="q-ta-5" questions={[
      { q: 'Which indicator is mainly about trend?', options: ['RSI', '200-day moving average', 'ATR', 'Volume'], answer: 1, why: 'Moving averages smooth price to show direction.' },
      { q: 'A breakout on very low volume is…', options: ['More reliable', 'Less reliable', 'Always fake', 'Irrelevant'], answer: 1, why: 'Few participants backed it.' },
      { q: 'Price makes a higher high while RSI makes a lower high. This is…', options: ['Bullish divergence', 'Bearish divergence', 'A golden cross', 'A hammer'], answer: 1, why: 'Momentum is fading.' },
      { q: 'What is the right order of the checklist?', options: ['Indicators first', 'Trend, level, pattern, candle, indicators', 'Candle only', 'Volume, then nothing'], answer: 1, why: 'Price structure comes first; indicators confirm.' }
    ]} />
  </>)
}
