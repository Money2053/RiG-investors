import { useMemo, useState, type ReactNode } from 'react'
import type { Candle } from '../../types'
import MiniChart, { UP, DOWN, BLUE, AMBER, MUTE, type Annotations, type Pin } from './MiniChart'
import { legs, randomMarket, multiTimeframe, type Leg } from '../lib/scenarios'
import { structureAnn, describe, pivots } from '../lib/annotate'
import { useReal, findWindows, toCandles, fmtDate } from '../lib/real'
import { analyse } from '../../lib/structure'
import { updateProgress } from './Learn'

const Seg = ({ value, set, opts }: { value: string; set: (v: string) => void; opts: [string, string][] }) => (
  <div className="inline-flex flex-wrap rounded-xl bg-gray-100 p-1" role="group">
    {opts.map(([v, l]) => <button key={v} aria-pressed={value === v} onClick={() => set(v)} className={`min-h-[40px] rounded-lg px-3 text-[14px] font-medium ${value === v ? 'bg-white shadow-sm text-gray-900' : 'text-gray-600 hover:text-gray-900'}`}>{l}</button>)}
  </div>
)
const Btn = ({ children, onClick, primary, disabled }: { children: ReactNode; onClick: () => void; primary?: boolean; disabled?: boolean }) => (
  <button disabled={disabled} onClick={onClick} className={`min-h-[44px] rounded-full px-5 text-[15px] font-semibold disabled:opacity-40 ${primary ? 'bg-blue-600 text-white hover:bg-blue-700' : 'border border-gray-300 text-gray-800 hover:border-gray-500'}`}>{children}</button>
)
export const Panel = ({ title, children, note }: { title: string; children: ReactNode; note?: ReactNode }) => (
  <div className="my-6 rounded-3xl border border-blue-200 bg-blue-50/40 p-5 sm:p-6">
    <div className="mb-1 text-[13px] font-bold uppercase tracking-wide text-blue-700">Interactive</div>
    <h3 className="mb-3 text-[21px] font-bold tracking-tight text-gray-900">{title}</h3>
    {note && <p className="mb-3 text-[15px] text-gray-600">{note}</p>}
    {children}
  </div>
)

// ---------- crafted examples ----------
export const EX = {
  up: (): Candle[] => legs(100, [[5, 110], [4, 104], [5, 117], [4, 110], [5, 124], [4, 117], [5, 131]], 3),
  down: (): Candle[] => legs(130, [[5, 120], [4, 126], [5, 113], [4, 119], [5, 106], [4, 112], [5, 99]], 4),
  range: (): Candle[] => legs(105, [[4, 110], [4, 100.5], [4, 109.5], [4, 100.8], [4, 110.2], [4, 100.2], [4, 109], [3, 104]], 9, 0.5),
  bosChoch: (): Candle[] => legs(100, [[5, 110], [4, 104], [5, 116], [4, 109], [5, 121], [6, 105], [4, 112], [5, 98]], 7),
  failedChoch: (): Candle[] => legs(100, [[5, 110], [4, 104], [5, 116], [4, 109], [5, 121], [5, 108], [6, 126]], 11),
  pullback: (): Candle[] => legs(100, [[6, 115], [4, 109], [6, 124], [4, 118], [6, 132]], 13, 0.25),
  exhaustion: (): Candle[] => legs(100, [[7, 120], [3, 115], [5, 127], [4, 120], [4, 129], [6, 118], [4, 123], [5, 112]], 15, 0.3),
  minorMajor: (): Candle[] => legs(100, [[3, 106], [2, 103], [3, 109], [2, 106], [3, 112], [6, 104], [3, 108], [2, 106], [3, 111], [2, 108.5], [3, 116], [7, 108], [3, 112], [2, 110], [4, 121]], 21, 0.3)
}

/** Lesson 2: switch between bullish, bearish and sideways examples, crafted or real. */
export function ConditionExplorer() {
  const [kind, setKind] = useState<'up' | 'down' | 'range'>('up')
  const [src, setSrc] = useState<'example' | 'real'>('example')
  const [show, setShow] = useState(true)
  const [k, setK] = useState(0)
  const real = useReal()
  const wins = useMemo(() => (real ? { up: findWindows('up'), down: findWindows('down'), range: findWindows('range') } : null), [real])
  const w = wins?.[kind][k % Math.max(1, wins[kind].length)]
  const d = useMemo(() => (src === 'real' && w ? w.candles : EX[kind]()), [src, w, kind])
  const { ann, s } = useMemo(() => structureAnn(d, 3, { path: true }), [d])
  const text: Record<string, string> = {
    up: 'Buyers are in control: each rally makes a higher high (HH) and each pullback stops at a higher low (HL).',
    down: 'Sellers are in control: each bounce fails at a lower high (LH) and each drop makes a lower low (LL).',
    range: 'Neither side is in control: highs stall near the same resistance and lows hold near the same support.'
  }
  return (
    <Panel title="Market condition explorer" note="Switch between the three market conditions, then turn the labels off and find the swings yourself.">
      <div className="mb-3 flex flex-wrap gap-2">
        <Seg value={kind} set={v => { setKind(v as any); setK(0) }} opts={[['up', 'Uptrend'], ['down', 'Downtrend'], ['range', 'Sideways']]} />
        <Seg value={src} set={v => setSrc(v as any)} opts={[['example', 'Clean example'], ['real', 'Real stock']]} />
        <Seg value={show ? 'on' : 'off'} set={v => setShow(v === 'on')} opts={[['on', 'Labels on'], ['off', 'Labels off']]} />
        {src === 'real' && <Btn onClick={() => setK(k + 1)}>Another stock</Btn>}
      </div>
      <MiniChart candles={d} ann={show ? ann : {}} height={330} ariaLabel={`${kind} market example`} />
      <p className="mt-2 text-[15px] text-gray-700">{text[kind]} {src === 'real' && w ? <span className="text-gray-500">Real data: {w.stock.n} ({w.stock.s}), {fmtDate(w.candles[0].time)} to {fmtDate(w.candles[w.candles.length - 1].time)}, daily, {(w.change * 100).toFixed(1)}%.</span> : null}</p>
      {show && <p className="mt-1 text-[14px] text-gray-500">Labels use 3-bar swing points. Structure reading: {s.trend === 'up' ? 'bullish' : s.trend === 'down' ? 'bearish' : 'no confirmed direction'}.</p>}
    </Panel>
  )
}

/** Lesson 3: mark swing highs and lows yourself, then compare with the rule. */
export function SwingSpotter({ id = 'swing-spotter' }: { id?: string }) {
  const [level, setLevel] = useState<'easy' | 'medium' | 'real'>('easy')
  const [seed, setSeed] = useState(1)
  const [marks, setMarks] = useState<{ i: number; high: boolean }[]>([])
  const [done, setDone] = useState(false)
  const real = useReal()
  const len = 3
  const d = useMemo<Candle[]>(() => {
    if (level === 'real' && real) { const st = real.stocks[(seed * 7) % real.stocks.length]; const all = toCandles(st); const end = all.length - ((seed * 13) % 120); return all.slice(Math.max(0, end - 70), end) }
    return level === 'easy' ? randomMarket(seed * 31, 60, seed % 2 ? 'up' : 'down', 0.012) : randomMarket(seed * 17 + 5, 70, 'any', 0.016)
  }, [level, seed, real])
  const truth = useMemo(() => { const p = pivots(d, len); return [...p.hs.map(i => ({ i, high: true })), ...p.ls.map(i => ({ i, high: false }))] }, [d])
  const toggle = (i: number, high: boolean) => {
    if (done) return
    setMarks(m => (m.some(x => x.i === i && x.high === high) ? m.filter(x => !(x.i === i && x.high === high)) : [...m, { i, high }]))
  }
  const match = (a: { i: number; high: boolean }, b: { i: number; high: boolean }) => a.high === b.high && Math.abs(a.i - b.i) <= 1
  const hits = marks.filter(m => truth.some(t => match(m, t)))
  const wrong = marks.filter(m => !truth.some(t => match(m, t)))
  const missed = truth.filter(t => !marks.some(m => match(m, t)))
  const score = truth.length ? Math.round(Math.max(0, hits.length - wrong.length * 0.5) / truth.length * 100) : 0
  const pins: Pin[] = done
    ? [...hits.map(m => ({ i: m.i, price: m.high ? d[m.i].high * 1.004 : d[m.i].low * 0.996, color: UP, shape: 'dot' as const })),
       ...wrong.map(m => ({ i: m.i, price: m.high ? d[m.i].high * 1.004 : d[m.i].low * 0.996, color: DOWN, shape: 'x' as const })),
       ...missed.map(t => ({ i: t.i, price: t.high ? d[t.i].high * 1.004 : d[t.i].low * 0.996, color: AMBER, shape: 'ring' as const }))]
    : marks.map(m => ({ i: m.i, price: m.high ? d[m.i].high * 1.004 : d[m.i].low * 0.996, color: BLUE, shape: 'dot' as const }))
  const submit = () => { setDone(true); updateProgress(s => ({ ...s, quiz: { ...s.quiz, [id]: Math.max(s.quiz[id] ?? 0, score) } })) }
  const reset = (n = seed + 1) => { setSeed(n); setMarks([]); setDone(false) }
  return (
    <Panel title="Find the swing points" note={<>Click near the <b>top</b> of a candle to mark a swing high, near the <b>bottom</b> to mark a swing low. Click again to remove. The rule: a swing high is a candle whose high is above the highs of the {len} candles on each side (a swing low mirrors it). The last {len} candles can't be confirmed yet.</>}>
      <div className="mb-3 flex flex-wrap gap-2">
        <Seg value={level} set={v => { setLevel(v as any); reset(1) }} opts={[['easy', 'Beginner'], ['medium', 'Intermediate'], ['real', 'Advanced: real stock']]} />
      </div>
      <MiniChart candles={d} ann={{ pins }} height={330} onBarClick={toggle} ariaLabel="Chart for marking swing points" />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {!done ? <Btn primary onClick={submit} disabled={!marks.length}>Check my swings ({marks.length} marked)</Btn> : <Btn primary onClick={() => reset()}>New chart</Btn>}
        {!done && <Btn onClick={() => setMarks([])}>Clear</Btn>}
        {done && <span className="text-[16px] text-gray-800"><b>{score}%</b> · {hits.length} correct, {wrong.length} not swing points, {missed.length} missed (orange rings). Green dots are right; red crosses are not swing points by the rule.</span>}
      </div>
    </Panel>
  )
}

/** Lesson 3: swing length decides whether you see minor (internal) or major (external) structure. */
export function PivotLengthExplorer() {
  const [len, setLen] = useState(2)
  const d = useMemo(() => EX.minorMajor(), [])
  const { ann, s } = useMemo(() => structureAnn(d, len, { path: true, breaks: false }), [d, len])
  return (
    <Panel title="Minor versus major structure" note="Move the slider. A short swing length shows every small wiggle (minor, internal structure). A long one keeps only the swings that matter on this timeframe (major, external structure).">
      <label className="mb-3 flex max-w-[420px] items-center gap-3 text-[15px] text-gray-700">Swing length: <b>{len}</b>
        <input type="range" min={1} max={7} value={len} onChange={e => setLen(+e.target.value)} className="flex-1 accent-blue-600" aria-label="Swing length" />
      </label>
      <MiniChart candles={d} ann={ann} height={320} />
      <p className="mt-2 text-[15px] text-gray-700">{s.swings.length} swing points at length {len}. {len <= 2 ? 'Every pullback shows up as a swing: this is the minor (internal) structure.' : len >= 5 ? 'Only the big turns remain: this is the major (external) structure that defines the trend.' : 'In between: some internal pullbacks are filtered out.'}</p>
    </Panel>
  )
}

/** Unannotated chart, questions, then the reveal. */
export function StructureExercise({ id, items }: { id: string; items: { name: string; candles: () => Candle[]; len?: number }[] }) {
  const [k, setK] = useState(0)
  const [ans, setAns] = useState<Record<string, string>>({})
  const [shown, setShown] = useState(false)
  const real = useReal()
  const list = useMemo(() => {
    const extra = real ? findWindows('up', 80, 2).concat(findWindows('down', 80, 2)).map(w => ({ name: `Real chart: ${w.stock.n} (${w.stock.s}), daily`, candles: () => w.candles, len: 3 })) : []
    return [...items, ...extra]
  }, [items, real])
  const it = list[k % list.length]
  const d = useMemo(() => it.candles(), [it])
  const { ann, s } = useMemo(() => structureAnn(d, it.len ?? 3, { path: true }), [d, it])
  const lows = s.swings.filter(w => !w.high), highs = s.swings.filter(w => w.high)
  const truth = {
    dir: s.trend === 'up' ? 'up' : s.trend === 'down' ? 'down' : 'none',
    ev: s.lastEvent ? `${s.lastEvent.kind}-${s.lastEvent.bull ? 'up' : 'down'}` : 'none',
    inv: s.trend === 'up' ? 'low' : s.trend === 'down' ? 'high' : 'none'
  }
  const qs: { key: keyof typeof truth; q: string; opts: [string, string][] }[] = [
    { key: 'dir', q: '1. What is the market direction by structure?', opts: [['up', 'Bullish (HH and HL)'], ['down', 'Bearish (LH and LL)'], ['none', 'No clear direction']] },
    { key: 'ev', q: '2. What was the most recent structural event?', opts: [['BOS-up', 'BOS up'], ['BOS-down', 'BOS down'], ['CHoCH-up', 'CHoCH up'], ['CHoCH-down', 'CHoCH down'], ['none', 'None yet']] },
    { key: 'inv', q: '3. Where is the current bias invalidated (the potential reversal area)?', opts: [['low', `Below the last swing low (${lows[lows.length - 1]?.price.toFixed(2) ?? '–'})`], ['high', `Above the last swing high (${highs[highs.length - 1]?.price.toFixed(2) ?? '–'})`], ['none', 'There is no bias to invalidate']] }
  ]
  const score = qs.filter(q => ans[q.key] === truth[q.key]).length
  const reveal = () => { setShown(true); updateProgress(p => ({ ...p, quiz: { ...p.quiz, [id]: Math.max(p.quiz[id] ?? 0, Math.round(score / 3 * 100)) } })) }
  const extraAnn: Annotations = shown ? { ...ann, lines: truth.inv === 'low' && lows.length ? [{ price: lows[lows.length - 1].price, text: 'Invalidation: last swing low', color: DOWN }] : truth.inv === 'high' && highs.length ? [{ price: highs[highs.length - 1].price, text: 'Invalidation: last swing high', color: UP }] : [] } : {}
  return (
    <Panel title="Market structure exercise" note="Read the chart with no help, answer, then reveal the marked-up chart and the explanation.">
      <div className="mb-2 text-[14px] font-semibold text-gray-600">Chart {k % list.length + 1} of {list.length}: {it.name}</div>
      <MiniChart candles={d} ann={extraAnn} height={320} />
      <div className="mt-4 grid gap-4">
        {qs.map(q => (
          <div key={q.key}>
            <p className="mb-2 font-semibold text-gray-900">{q.q}</p>
            <div className="flex flex-wrap gap-2">
              {q.opts.map(([v, l]) => {
                const sel = ans[q.key] === v, ok = shown && v === truth[q.key], bad = shown && sel && v !== truth[q.key]
                return <button key={v} disabled={shown} onClick={() => setAns(a => ({ ...a, [q.key]: v }))} aria-pressed={sel} className={`min-h-[44px] rounded-xl border px-3 text-[14px] ${ok ? 'border-emerald-500 bg-emerald-50' : bad ? 'border-red-500 bg-red-50' : sel ? 'border-blue-600 bg-blue-50' : 'border-gray-300 bg-white hover:border-gray-500'}`}>{l}</button>
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!shown ? <Btn primary onClick={reveal} disabled={Object.keys(ans).length < 3}>Submit and reveal</Btn> : <Btn primary onClick={() => { setK(k + 1); setAns({}); setShown(false) }}>Next chart</Btn>}
        {shown && <b className="text-[16px]">{score} / 3 correct</b>}
      </div>
      {shown && <p className="mt-3 rounded-2xl bg-white p-4 text-[15px] leading-relaxed text-gray-800">{describe(d, s, fmtDate).text}</p>}
    </Panel>
  )
}

/** Lesson 7: one market, five timeframes. */
export function MTFViewer() {
  const data = useMemo(() => multiTimeframe(1), [])
  const [tf, setTf] = useState<'W' | 'D' | '4H' | '1H' | '15M'>('W')
  const reads = useMemo(() => Object.fromEntries((Object.keys(data) as (keyof typeof data)[]).map(k => [k, analyse(data[k], k === 'W' ? 2 : 3).trend])), [data])
  const { ann } = useMemo(() => structureAnn(data[tf], tf === 'W' ? 2 : 3, { path: true }), [data, tf])
  const role: Record<string, string> = { W: 'Overall direction', D: 'Primary trend and major structure', '4H': 'Intermediate structure', '1H': 'Trading opportunities', '15M': 'Entry refinement' }
  return (
    <Panel title="Top-down analysis: one market, five timeframes" note="All five charts come from the same simulated price series. Start at the weekly chart and work down.">
      <div className="mb-3 grid grid-cols-5 gap-1.5">
        {(['W', 'D', '4H', '1H', '15M'] as const).map(k => (
          <button key={k} onClick={() => setTf(k)} aria-pressed={tf === k} className={`min-h-[64px] rounded-xl border p-2 text-left ${tf === k ? 'border-blue-600 bg-white shadow-sm' : 'border-gray-200 bg-white/60 hover:border-gray-400'}`}>
            <div className="text-[15px] font-bold text-gray-900">{k === 'W' ? 'Weekly' : k === 'D' ? 'Daily' : k}</div>
            <div className={`text-[13px] font-semibold ${reads[k] === 'up' ? 'text-emerald-700' : reads[k] === 'down' ? 'text-red-700' : 'text-gray-500'}`}>{reads[k] === 'up' ? 'Bullish' : reads[k] === 'down' ? 'Bearish' : 'Unclear'}</div>
          </button>
        ))}
      </div>
      <div className="mb-1 text-[14px] text-gray-600"><b>{tf === 'W' ? 'Weekly' : tf === 'D' ? 'Daily' : tf}:</b> {role[tf]}</div>
      <MiniChart candles={data[tf]} ann={ann} height={320} showTime={!['W', 'D'].includes(tf)} />
      <p className="mt-2 text-[15px] text-gray-700">Read: weekly {reads.W === 'up' ? 'up' : reads.W === 'down' ? 'down' : 'unclear'}, daily {reads.D === 'up' ? 'up' : reads.D === 'down' ? 'down' : 'unclear'}, 4-hour {reads['4H'] === 'up' ? 'up' : reads['4H'] === 'down' ? 'down' : 'unclear'}, 1-hour {reads['1H'] === 'up' ? 'up' : reads['1H'] === 'down' ? 'down' : 'unclear'}, 15-minute {reads['15M'] === 'up' ? 'up' : reads['15M'] === 'down' ? 'down' : 'unclear'}. The 4-hour and 1-hour charts are pulling back against the weekly and daily trend; the 15-minute chart has turned up first. That is the classic picture of a pullback ending inside a bigger uptrend: the direction comes from the top, the timing from the bottom. If the daily structure itself broke, the picture would change.</p>
    </Panel>
  )
}

/** Lesson 8 and Chapter 2: real historical cases. Decide, then see what followed. */
export function PracticeCases({ id = 'practice-cases' }: { id?: string }) {
  const real = useReal()
  const cases = useMemo(() => {
    if (!real) return []
    const picks = ['NVDA', 'AAPL', 'MU', 'LMT', 'SAAB-B.ST', 'HDFCBANK.NS', 'ABB.ST', 'META', 'BOL.ST', 'PLTR']
    return picks.map((sym, k) => {
      const st = real.stocks.find(s => s.s === sym) ?? real.stocks[k]
      const all = toCandles(st); const cut = all.length - 40 - (k % 4) * 35
      return { st, past: all.slice(Math.max(0, cut - 110), cut), future: all.slice(cut, cut + 30) }
    }).filter(c => c.future.length >= 20)
  }, [real])
  const [k, setK] = useState(0); const [bias, setBias] = useState(''); const [inv, setInv] = useState(''); const [shown, setShown] = useState(false)
  if (!real) return <Panel title="Practice on real charts">Loading real price history…</Panel>
  const c = cases[k % cases.length]
  const { ann, s } = structureAnn(c.past, 3, { path: true })
  const read = describe(c.past, s, fmtDate)
  const both = [...c.past, ...c.future]
  const move = (c.future[c.future.length - 1].close / c.past[c.past.length - 1].close - 1) * 100
  const algo = read.trend === 'up' ? 'bullish' : read.trend === 'down' ? 'bearish' : 'neutral'
  const submit = () => { setShown(true); updateProgress(p => ({ ...p, done: { ...p.done, [`${id}-${k % cases.length}`]: true } })) }
  return (
    <Panel title="Practice on real charts" note={<>Each case is real daily history. Decide the bias using only the chart, write the price that would prove you wrong, then reveal the rule-based reading and the next {c.future.length} sessions.</>}>
      <div className="mb-2 text-[14px] font-semibold text-gray-600">Case {k % cases.length + 1} of {cases.length}: {c.st.n} ({c.st.s}) · {fmtDate(c.past[0].time)} to {fmtDate(c.past[c.past.length - 1].time)}</div>
      <MiniChart candles={shown ? both : c.past} ann={shown ? { ...ann, shade: [{ from: c.past.length, to: both.length - 1, color: 'rgba(37,99,235,0.07)', text: 'What happened next' }] } : {}} height={340} />
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div><div className="mb-1 text-[14px] font-semibold">Your bias</div><Seg value={bias} set={setBias} opts={[['bullish', 'Bullish'], ['bearish', 'Bearish'], ['neutral', 'Neutral']]} /></div>
        <label className="grid gap-1 text-[14px] font-semibold">Invalidation price<input value={inv} onChange={e => setInv(e.target.value)} inputMode="decimal" className="min-h-[44px] w-[160px] rounded-xl border border-gray-300 px-3 text-[16px] font-normal" /></label>
        {!shown ? <Btn primary disabled={!bias} onClick={submit}>Reveal</Btn> : <Btn primary onClick={() => { setK(k + 1); setBias(''); setInv(''); setShown(false) }}>Next case</Btn>}
      </div>
      {shown && (
        <div className="mt-3 space-y-2 rounded-2xl bg-white p-4 text-[15px] leading-relaxed text-gray-800">
          <p><b>Rule-based reading at the cut-off: {algo}.</b> {read.text}</p>
          <p>You said <b>{bias}</b>{bias === algo ? ', which matches the structure.' : `; the structure reads ${algo}. Check which swing you weighted differently.`}</p>
          <p>Over the next {c.future.length} sessions the close moved <b className={move >= 0 ? 'text-emerald-700' : 'text-red-700'}>{move >= 0 ? '+' : ''}{move.toFixed(1)}%</b>. One outcome doesn't prove a reading right or wrong: judge the reasoning and the invalidation level, not the result.</p>
        </div>
      )}
    </Panel>
  )
}

/** Lesson 8: the eight-question direction checklist. */
export function DirectionChecklist() {
  const Q: { k: string; q: string; o: [string, string][] }[] = [
    { k: 'state', q: '1. Is the market trending or ranging?', o: [['trend', 'Trending'], ['range', 'Ranging']] },
    { k: 'swings', q: '2. Are we making HH/HL or LH/LL?', o: [['up', 'HH and HL'], ['down', 'LH and LL'], ['mixed', 'Mixed']] },
    { k: 'major', q: '3. Have you marked the major swing high and low?', o: [['yes', 'Yes'], ['no', 'Not yet']] },
    { k: 'event', q: '4. Has a BOS or CHoCH occurred?', o: [['bosup', 'BOS up'], ['bosdn', 'BOS down'], ['chup', 'CHoCH up'], ['chdn', 'CHoCH down'], ['none', 'Neither']] },
    { k: 'level', q: '5. Is price approaching support or resistance?', o: [['sup', 'Near support'], ['res', 'Near resistance'], ['mid', 'In between']] },
    { k: 'move', q: '6. Is the current move impulsive or corrective?', o: [['imp', 'Impulsive'], ['corr', 'Corrective']] },
    { k: 'htf', q: '7. What is the higher-timeframe direction?', o: [['up', 'Up'], ['down', 'Down'], ['unclear', 'Unclear']] },
    { k: 'inv', q: '8. Have you written the price that would invalidate your bias?', o: [['yes', 'Yes'], ['no', 'No']] }
  ]
  const [a, setA] = useState<Record<string, string>>({})
  const all = Q.every(q => a[q.k])
  let verdict = 'Neutral / no clear direction', why = ''
  if (all) {
    const bull = a.swings === 'up' && ['bosup', 'chup', 'none'].includes(a.event) && a.htf !== 'down'
    const bear = a.swings === 'down' && ['bosdn', 'chdn', 'none'].includes(a.event) && a.htf !== 'up'
    if (a.state === 'range') { verdict = 'Neutral / no clear direction'; why = 'A range has no directional dominance: wait for a break and a close outside it.' }
    else if (a.major === 'no' || a.inv === 'no') { verdict = 'Not ready'; why = 'Mark the major swings and write your invalidation price before deciding.' }
    else if (bull) { verdict = 'Bullish bias'; why = `Structure is HH/HL${a.htf === 'up' ? ' and agrees with the higher timeframe' : ''}. ${a.move === 'corr' && a.level === 'sup' ? 'A corrective pullback into support is where a continuation would usually be looked for.' : a.level === 'res' ? 'Price is near resistance, so expect a reaction there.' : ''}` }
    else if (bear) { verdict = 'Bearish bias'; why = `Structure is LH/LL${a.htf === 'down' ? ' and agrees with the higher timeframe' : ''}. ${a.move === 'corr' && a.level === 'res' ? 'A corrective rally into resistance is where a continuation lower would usually be looked for.' : a.level === 'sup' ? 'Price is near support, so expect a reaction there.' : ''}` }
    else { verdict = 'Neutral / no clear direction'; why = 'The answers conflict (for example HH/HL against a falling higher timeframe, or a CHoCH against the swings). Conflicting evidence means wait.' }
  }
  return (
    <Panel title="Direction checklist" note="Answer for any chart you're looking at, for example a stock in Chartogram. The checklist ends in one of three assessments.">
      <div className="grid gap-4 md:grid-cols-2">
        {Q.map(q => (
          <div key={q.k}>
            <p className="mb-1.5 text-[15px] font-semibold text-gray-900">{q.q}</p>
            <div className="flex flex-wrap gap-1.5">{q.o.map(([v, l]) => <button key={v} aria-pressed={a[q.k] === v} onClick={() => setA(x => ({ ...x, [q.k]: v }))} className={`min-h-[40px] rounded-lg border px-3 text-[14px] ${a[q.k] === v ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-300 bg-white hover:border-gray-500'}`}>{l}</button>)}</div>
          </div>
        ))}
      </div>
      <div className={`mt-5 rounded-2xl p-4 ${!all ? 'bg-gray-100 text-gray-600' : verdict.startsWith('Bull') ? 'bg-emerald-600 text-white' : verdict.startsWith('Bear') ? 'bg-red-600 text-white' : 'bg-gray-800 text-white'}`}>
        <div className="text-[20px] font-bold">{all ? verdict : `Answer all eight questions (${Object.keys(a).length}/8)`}</div>
        {all && <p className="mt-1 text-[15px] opacity-90">{why}</p>}
      </div>
    </Panel>
  )
}

/** Shows a real stock with its structure marked, with a stock picker. */
export function RealStructure({ kind = 'up', title }: { kind?: 'up' | 'down' | 'range'; title: string }) {
  const real = useReal(); const [k, setK] = useState(0)
  const wins = useMemo(() => (real ? findWindows(kind, 90, 6) : []), [real, kind])
  if (!wins.length) return null
  const w = wins[k % wins.length]
  const { ann } = structureAnn(w.candles, 3, { path: true })
  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[13px] font-semibold text-gray-700"><span>{title}: {w.stock.n} ({w.stock.s}), daily, {fmtDate(w.candles[0].time)} to {fmtDate(w.candles[w.candles.length - 1].time)}</span><button className="min-h-[36px] rounded-full border border-gray-300 px-3 text-[13px]" onClick={() => setK(k + 1)}>Another real example</button></div>
      <MiniChart candles={w.candles} ann={ann} height={300} />
    </div>
  )
}

export function Shapes({ items }: { items: { title: string; candles: Candle[]; ann?: Annotations; note: string }[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {items.map(it => <div key={it.title}><MiniChart candles={it.candles} ann={it.ann} height={240} title={it.title} /><p className="mt-1 text-[14px] text-gray-600">{it.note}</p></div>)}
    </div>
  )
}

export { legs, MUTE, BLUE, AMBER, UP, DOWN }
export type { Leg }
