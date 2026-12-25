import { useMemo, useState } from 'react'
import type { Candle } from '../types'
import MiniChart from '../academy/components/MiniChart'
import { Panel } from '../academy/components/Exercises'
import { useReal, toCandles, fmtDate } from '../academy/lib/real'
import { legs, patch } from '../academy/lib/scenarios'
import { BAR_PATTERNS, CANDLE_PATTERNS, CHART_PATTERNS, type Pat } from './pa-patterns'

const save = (k: string, v: unknown) => { try { localStorage.setItem('rig-pa:' + k, JSON.stringify(v)) } catch { /* ignore */ } }
const load = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem('rig-pa:' + k); return v ? JSON.parse(v) : d } catch { return d } }
const pill = (on: boolean) => `min-h-[40px] rounded-full px-4 text-[14px] font-semibold ${on ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'}`

// ---------------------------------------------------------------- one bar
/** Build a bar from open, high, low, close and read what it says. */
export function BarReader() {
  const [o, setO] = useState(100), [h, setH] = useState(104), [l, setL] = useState(96), [c, setC] = useState(103)
  const H = Math.max(h, o, c, l), L = Math.min(l, o, c, h), range = H - L || 1e-9
  const body = Math.abs(c - o), up = H - Math.max(o, c), lo = Math.min(o, c) - L
  const bp = body / range * 100, upp = up / range * 100, lop = lo / range * 100
  const dir = c > o ? 'bullish' : c < o ? 'bearish' : 'neutral'
  const read = [
    `Direction: ${dir}${dir !== 'neutral' ? ` (closed ${c > o ? 'above' : 'below'} its open)` : ' (closed at its open)'}.`,
    `Strength: the body is ${bp.toFixed(0)}% of the range: ${bp > 80 ? 'close to a marubozu, one side in full control' : bp > 50 ? 'a strong bar' : bp > 15 ? 'a moderate bar' : 'close to a doji, indecision'}.`,
    `Selling pressure (upper shadow): ${upp.toFixed(0)}% of the range${upp > 50 ? ', heavy: sellers rejected the highs' : ''}.`,
    `Buying pressure (lower shadow): ${lop.toFixed(0)}% of the range${lop > 50 ? ', heavy: buyers rejected the lows' : ''}.`
  ]
  const W = 160, SH = 220, y = (v: number) => 10 + (110 - v) / 20 * (SH - 20)
  const sl = (label: string, v: number, set: (n: number) => void) => (
    <label className="grid gap-1 text-[14px] font-semibold text-gray-700">{label}: {v.toFixed(1)}
      <input type="range" min={90} max={110} step={0.5} value={v} onChange={e => set(+e.target.value)} className="w-full" />
    </label>
  )
  return (
    <Panel title="Bar reader" note="Move the four prices. The reader describes the bar the way a price action trader would: range, body and shadows.">
      <div className="grid gap-4 md:grid-cols-[180px_minmax(0,1fr)]">
        <svg viewBox={`0 0 ${W} ${SH}`} className="mx-auto w-[160px]" role="img" aria-label={`A ${dir} candle`}>
          <line x1={W / 2} x2={W / 2} y1={y(H)} y2={y(L)} stroke="#374151" strokeWidth={2} />
          <rect x={W / 2 - 22} width={44} y={y(Math.max(o, c))} height={Math.max(2, y(Math.min(o, c)) - y(Math.max(o, c)))} fill={c >= o ? '#16a34a' : '#dc2626'} />
          <text x={W - 4} y={y(H) + 4} fontSize={11} textAnchor="end" fill="#6b7280">H {H.toFixed(1)}</text>
          <text x={W - 4} y={y(L) + 4} fontSize={11} textAnchor="end" fill="#6b7280">L {L.toFixed(1)}</text>
        </svg>
        <div>
          <div className="grid grid-cols-2 gap-3">{sl('Open', o, setO)}{sl('High', h, setH)}{sl('Low', l, setL)}{sl('Close', c, setC)}</div>
          <ul className="mt-3 grid gap-1 text-[15px] text-gray-800">{read.map(t => <li key={t}>{t}</li>)}</ul>
          <p className="mt-2 text-[14px] text-gray-500">Range {range.toFixed(1)}: compare it with the bars before it to judge volatility. One bar alone has no context.</p>
        </div>
      </div>
    </Panel>
  )
}

// ---------------------------------------------------------------- three bars
type B = [number, number, number, number]
const CASES: { bars: B[]; exp: 'Bullish' | 'Bearish'; third: B; result: string }[] = [
  { bars: [[104, 104.4, 101.8, 102.0], [102.0, 102.2, 99.6, 99.9]], exp: 'Bearish', third: [99.9, 100.5, 98.0, 98.4], result: 'Expectation met: the third bar tried to rise, was rejected below the second bar\'s high, and closed lower. Bearish strength continues.' },
  { bars: [[100, 102.2, 99.8, 102.0], [102.0, 104.4, 101.8, 104.1]], exp: 'Bullish', third: [104.2, 104.6, 101.6, 101.9], result: 'Expectation failed: the third bar was rejected at the second bar\'s high and closed weak. A failed bullish expectation is a bearish setup.' },
  { bars: [[103, 103.3, 101.0, 101.2], [101.2, 101.4, 99.0, 99.3]], exp: 'Bearish', third: [99.2, 101.9, 98.8, 101.7], result: 'Expectation failed: the third bar dipped below the second bar\'s low, then closed strongly higher. Failed bearishness points up.' },
  { bars: [[100, 101.8, 99.6, 101.5], [101.5, 103.4, 101.3, 103.2]], exp: 'Bullish', third: [103.1, 105.0, 102.9, 104.8], result: 'Expectation met: buyers held the second bar\'s range and pushed to a new high with a strong close.' }
]
/** Form an expectation from two bars, then see whether the third bar confirms or fails it. */
export function ThreeBars() {
  const [k, setK] = useState(0), [pick, setPick] = useState<string | null>(null), [score, setScore] = useState(0)
  const cs = CASES[k]
  const d = useMemo(() => {
    const base = legs(100, [[8, cs.bars[0][0]], [3, cs.third[3]]], 30 + k, 0.2, 0.2)
    const i = 9; return patch(base, { [i]: cs.bars[0], [i + 1]: cs.bars[1], [i + 2]: pick ? cs.third : [cs.bars[1][3], cs.bars[1][3], cs.bars[1][3], cs.bars[1][3]] }).slice(0, pick ? 12 : 11)
  }, [k, pick])
  const choose = (e: string) => { if (pick) return; setPick(e); if (e === cs.exp) setScore(s => s + 1) }
  return (
    <Panel title="Exercise: two bars, then the third" note={`Case ${k + 1} of ${CASES.length} · score ${score}. Markets have inertia: strength tends to follow strength. What do the last two bars lead you to expect?`}>
      <MiniChart candles={d} ann={{ shade: [{ from: 9, to: pick ? 11 : 10, color: '#f59e0b33', text: pick ? 'Bars 1–3' : 'Bars 1–2' }] }} height={260} ariaLabel="Two bars to read" />
      <div className="mt-3 flex flex-wrap gap-2">{['Bullish', 'Bearish'].map(e => <button key={e} disabled={!!pick} onClick={() => choose(e)} className={`min-h-[44px] rounded-full px-5 font-semibold ${pick ? (e === cs.exp ? 'bg-emerald-600 text-white' : e === pick ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-400') : 'bg-gray-100 hover:bg-gray-200'}`}>I expect: {e}</button>)}</div>
      {pick && <div className="mt-3"><p className="m-0 font-semibold">{pick === cs.exp ? 'That is the expectation the two bars support.' : `The two bars support a ${cs.exp.toLowerCase()} expectation.`}</p><p className="m-0 mt-1 text-gray-700">Third bar revealed. {cs.result}</p>
        {k < CASES.length - 1 ? <button className="mt-2 min-h-[44px] rounded-full bg-gray-900 px-6 font-semibold text-white" onClick={() => { setK(k + 1); setPick(null) }}>Next case</button> : <p className="m-0 mt-2 font-semibold">Finished: {score} of {CASES.length}.</p>}</div>}
    </Panel>
  )
}

// ---------------------------------------------------------------- scanner on real data
interface Hit { s: string; n: string; m: string; i: number; t: number; pat: string; bull: boolean }
function detect(d: Candle[], i: number): { pat: string; bull: boolean }[] {
  const c = d[i], p = d[i - 1], out: { pat: string; bull: boolean }[] = []
  if (!p) return out
  const rg = c.high - c.low; if (rg <= 0) return out
  const body = Math.abs(c.close - c.open), up = c.high - Math.max(c.open, c.close), lo = Math.min(c.open, c.close) - c.low
  if (c.high < p.high && c.low > p.low) out.push({ pat: 'Inside bar', bull: c.close >= c.open })
  if (c.high > p.high && c.low < p.low) out.push({ pat: 'Outside bar', bull: c.close >= c.open })
  if (i >= 6 && d.slice(i - 6, i).every(x => x.high - x.low > rg)) out.push({ pat: 'NR7', bull: c.close >= c.open })
  if (lo >= rg * 0.6 && body <= rg * 0.3) out.push({ pat: 'Pin bar (bullish)', bull: true })
  if (up >= rg * 0.6 && body <= rg * 0.3) out.push({ pat: 'Pin bar (bearish)', bull: false })
  if (p.close < p.open && c.close > c.open && c.open <= p.close && c.close >= p.open && body > Math.abs(p.close - p.open)) out.push({ pat: 'Bullish engulfing', bull: true })
  if (p.close > p.open && c.close < c.open && c.open >= p.close && c.close <= p.open && body > Math.abs(p.close - p.open)) out.push({ pat: 'Bearish engulfing', bull: false })
  if (body <= rg * 0.1) out.push({ pat: 'Doji', bull: true })
  if (c.low < p.low && c.close > p.close && c.close > c.open) out.push({ pat: 'Reversal bar (bullish)', bull: true })
  if (c.high > p.high && c.close < p.close && c.close < c.open) out.push({ pat: 'Reversal bar (bearish)', bull: false })
  return out
}
/** Finds price action patterns in the last sessions of the real stocks. */
export function Scanner() {
  const real = useReal()
  const [days, setDays] = useState(3), [mk, setMk] = useState('All'), [pat, setPat] = useState('All'), [sel, setSel] = useState<Hit | null>(null)
  const hits = useMemo(() => {
    if (!real) return []
    const out: Hit[] = []
    for (const st of real.stocks) {
      if (st.kind !== 'ohlcv') continue
      const d = toCandles(st)
      for (let i = d.length - days; i < d.length; i++) for (const h of detect(d, i)) out.push({ s: st.s, n: st.n, m: st.m, i, t: d[i].time as number, ...h })
    }
    return out.sort((a, b) => b.t - a.t)
  }, [real, days])
  const kinds = useMemo(() => ['All', ...Array.from(new Set(hits.map(h => h.pat))).sort()], [hits])
  const shown = hits.filter(h => (mk === 'All' || h.m === mk) && (pat === 'All' || h.pat === pat))
  const chart = useMemo(() => {
    if (!sel || !real) return null
    const st = real.stocks.find(x => x.s === sel.s)!; const d = toCandles(st); const from = Math.max(0, d.length - 60)
    return { d: d.slice(from), i: sel.i - from }
  }, [sel, real])
  if (!real) return <Panel title="Pattern scanner"><p className="text-gray-600">Loading real price data…</p></Panel>
  return (
    <Panel title="Pattern scanner: real stocks" note={`Scans the latest daily bars of every stock with full price data (to ${real.asof}). A pattern is only a candidate: check the trend and the level before treating it as a setup.`}>
      <div className="flex flex-wrap items-end gap-3 text-[14px]">
        <label className="grid gap-1 font-semibold text-gray-700">Last<select value={days} onChange={e => setDays(+e.target.value)} className="min-h-[44px] rounded-xl border border-gray-300 px-3">{[1, 3, 5, 10].map(n => <option key={n} value={n}>{n} session{n > 1 ? 's' : ''}</option>)}</select></label>
        <label className="grid gap-1 font-semibold text-gray-700">Market<select value={mk} onChange={e => setMk(e.target.value)} className="min-h-[44px] rounded-xl border border-gray-300 px-3">{['All', 'US', 'Sweden', 'India'].map(n => <option key={n}>{n}</option>)}</select></label>
        <label className="grid gap-1 font-semibold text-gray-700">Pattern<select value={pat} onChange={e => setPat(e.target.value)} className="min-h-[44px] rounded-xl border border-gray-300 px-3">{kinds.map(n => <option key={n}>{n}</option>)}</select></label>
        <span className="pb-3 text-gray-500">{shown.length} found</span>
      </div>
      {chart && sel && <div className="mt-3"><p className="m-0 mb-1 font-semibold">{sel.s} · {sel.n} · {sel.pat} on {fmtDate(sel.t)}</p><MiniChart candles={chart.d} ann={{ shade: [{ from: chart.i, to: chart.i, color: sel.bull ? '#16a34a40' : '#dc262640', text: sel.pat }] }} height={300} ariaLabel={`${sel.s} with ${sel.pat}`} /></div>}
      <div className="mt-3 max-h-[320px] overflow-y-auto">
        <table className="w-full text-left text-[14px]"><thead className="sticky top-0 bg-white text-gray-500"><tr><th className="py-1">Date</th><th>Stock</th><th>Market</th><th>Pattern</th></tr></thead>
          <tbody>{shown.slice(0, 200).map((h, k) => <tr key={k} onClick={() => setSel(h)} className={`cursor-pointer border-t border-gray-100 hover:bg-gray-50 ${sel === h ? 'bg-teal-50' : ''}`}><td className="py-1.5">{fmtDate(h.t)}</td><td className="font-semibold">{h.s.replace(/\.(ST|NS)$/, '')}</td><td>{h.m}</td><td className={h.bull ? 'text-emerald-700' : 'text-red-700'}>{h.pat}</td></tr>)}</tbody></table>
      </div>
      <p className="mt-2 text-[13px] text-gray-500">Click a row to see the chart. Rules used: inside and outside bar by range; NR7 = narrowest of 7; pin bar = a shadow of 60%+ of the range with a body under 30%; engulfing by bodies; doji = body under 10% of the range.</p>
    </Panel>
  )
}

// ---------------------------------------------------------------- strategy builder
const BIAS = ['Higher-timeframe trend', 'Market structure (swing highs and lows)', 'Trend line', 'Support and resistance holding', 'Volume', 'Moving average (e.g. 20 EMA)']
const SETUP = [...BAR_PATTERNS, ...CANDLE_PATTERNS, ...CHART_PATTERNS].map(p => p.name)
const EXIT = ['Nearest support/resistance', 'Measured move (100% of the last impulse)', 'Conservative measured move (61.8%)', 'Channel line', 'Chart pattern target']
export function StrategyBuilder() {
  const [s, setS] = useState(() => load('strategy', { market: 'Swedish large caps, daily chart', bias: [BIAS[1]], setup: 'Pin bar', where: 'At support in an uptrend', stop: 'Pattern stop: beyond the pattern\'s extreme', exit: EXIT[0], risk: 1 }))
  const up = (k: string, v: unknown) => setS((o: typeof s) => { const n = { ...o, [k]: v }; save('strategy', n); return n })
  const card = `Market: ${s.market}\nBias: ${s.bias.join(' + ') || '—'}\nSetup: ${s.setup}, ${s.where}\nStop: ${s.stop}\nTarget: ${s.exit}\nRisk per trade: ${s.risk}% of the account`
  const [msg, setMsg] = useState('')
  return (
    <Panel title="Build your price action strategy" note="Every strategy answers three questions: what is the market bias, what is the setup, how do you exit? Your choices are saved in this browser.">
      <div className="grid gap-3 md:grid-cols-2 text-[14px]">
        <label className="grid gap-1 font-semibold text-gray-700">Market and timeframe<input value={s.market} onChange={e => up('market', e.target.value)} className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-[16px] font-normal" /></label>
        <label className="grid gap-1 font-semibold text-gray-700">Risk per trade (%)<input type="number" step={0.25} value={s.risk} onChange={e => up('risk', +e.target.value)} className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-[16px] font-normal" /></label>
        <fieldset className="md:col-span-2"><legend className="font-semibold text-gray-700">1. Market bias: how do you decide the direction?</legend>
          <div className="mt-1 flex flex-wrap gap-2">{BIAS.map(b => <button key={b} type="button" aria-pressed={s.bias.includes(b)} onClick={() => up('bias', s.bias.includes(b) ? s.bias.filter((x: string) => x !== b) : [...s.bias, b])} className={pill(s.bias.includes(b))}>{b}</button>)}</div></fieldset>
        <label className="grid gap-1 font-semibold text-gray-700">2. Setup pattern<select value={s.setup} onChange={e => up('setup', e.target.value)} className="min-h-[44px] rounded-xl border border-gray-300 px-3 font-normal">{SETUP.map(x => <option key={x}>{x}</option>)}</select></label>
        <label className="grid gap-1 font-semibold text-gray-700">Where it must appear<input value={s.where} onChange={e => up('where', e.target.value)} className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-[16px] font-normal" /></label>
        <label className="grid gap-1 font-semibold text-gray-700">3a. Stop loss<input value={s.stop} onChange={e => up('stop', e.target.value)} className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-[16px] font-normal" /></label>
        <label className="grid gap-1 font-semibold text-gray-700">3b. Target<select value={s.exit} onChange={e => up('exit', e.target.value)} className="min-h-[44px] rounded-xl border border-gray-300 px-3 font-normal">{EXIT.map(x => <option key={x}>{x}</option>)}</select></label>
      </div>
      <pre className="mt-4 whitespace-pre-wrap rounded-2xl bg-gray-900 p-4 text-[14px] text-gray-100">{card}</pre>
      <button className="mt-2 min-h-[44px] rounded-full bg-gray-900 px-5 font-semibold text-white" onClick={async () => { try { await navigator.clipboard.writeText(card); setMsg('Copied.') } catch { setMsg('Copy was blocked here: select the text and copy it by hand.') } }}>Copy strategy card</button> <span className="text-[14px] text-gray-600">{msg}</span>
    </Panel>
  )
}

// ---------------------------------------------------------------- journal
function CloseRow({ onClose }: { onClose: (r: 'Win' | 'Loss' | 'Scratch', v: number) => void }) {
  const [r, setR] = useState(2)
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-[14px]">
      <label className="flex items-center gap-1">Result in R<input type="number" step={0.1} value={r} onChange={e => setR(+e.target.value)} className="min-h-[36px] w-[80px] rounded-lg border border-gray-300 px-2" /></label>
      <button className="min-h-[36px] rounded-full bg-gray-100 px-3 font-semibold hover:bg-gray-200" onClick={() => onClose(r > 0 ? 'Win' : r < 0 ? 'Loss' : 'Scratch', r)}>Close trade</button>
    </div>
  )
}
interface Entry { id: number; at: string; market: string; read: string; expect: string; kind: 'Mechanical' | 'Discretionary'; result?: 'Win' | 'Loss' | 'Scratch'; r?: number }
export function Journal() {
  const [list, setList] = useState<Entry[]>(() => load('journal', []))
  const [f, setF] = useState({ market: '', read: '', expect: '', kind: 'Mechanical' as Entry['kind'] })
  const put = (l: Entry[]) => { setList(l); save('journal', l) }
  const add = () => { if (!f.read.trim()) return; const now = new Date(); put([{ id: now.getTime(), at: now.toLocaleString('sv-SE'), ...f }, ...list]); setF({ ...f, read: '', expect: '' }) }
  const close = (id: number, result: Entry['result'], r: number) => put(list.map(e => e.id === id ? { ...e, result, r } : e))
  const stats = (k: Entry['kind']) => { const c = list.filter(e => e.kind === k && e.result); const w = c.filter(e => e.result === 'Win').length; const R = c.reduce((s, e) => s + (e.r ?? 0), 0); return { n: c.length, w, R } }
  const m = stats('Mechanical'), dsc = stats('Discretionary')
  return (
    <Panel title="Ex-ante trading journal" note="Write your read and expectation before you know the outcome, and label the trade mechanical (fully by your rules) or discretionary (you bent a rule). Close it afterwards. Saved in this browser only.">
      <div className="grid gap-3 md:grid-cols-2 text-[14px]">
        <label className="grid gap-1 font-semibold text-gray-700">Market<input value={f.market} onChange={e => setF({ ...f, market: e.target.value })} className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-[16px] font-normal" placeholder="e.g. VOLV-B daily" /></label>
        <label className="grid gap-1 font-semibold text-gray-700">Trade type<select value={f.kind} onChange={e => setF({ ...f, kind: e.target.value as Entry['kind'] })} className="min-h-[44px] rounded-xl border border-gray-300 px-3 font-normal"><option>Mechanical</option><option>Discretionary</option></select></label>
        <label className="grid gap-1 font-semibold text-gray-700 md:col-span-2">What price is doing now<textarea value={f.read} onChange={e => setF({ ...f, read: e.target.value })} className="min-h-[80px] rounded-xl border border-gray-300 p-3 text-[16px] font-normal" placeholder="e.g. Gapped down, rejected at yesterday's low, bearish pin bar with a short upper tail." /></label>
        <label className="grid gap-1 font-semibold text-gray-700 md:col-span-2">What you expect next<input value={f.expect} onChange={e => setF({ ...f, expect: e.target.value })} className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-[16px] font-normal" placeholder="e.g. Expect a fall toward 310 support." /></label>
      </div>
      <button className="mt-3 min-h-[44px] rounded-full bg-teal-700 px-6 font-semibold text-white" onClick={add}>Save before the outcome</button>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{([['Mechanical', m], ['Discretionary', dsc]] as const).map(([k, x]) => <div key={k} className="rounded-2xl bg-gray-50 p-4"><b>{k} trades</b><p className="m-0 mt-1 text-[15px] text-gray-700">{x.n ? `${x.n} closed · ${Math.round(x.w / x.n * 100)}% wins · ${x.R >= 0 ? '+' : ''}${x.R.toFixed(1)}R total, ${(x.R / x.n).toFixed(2)}R per trade` : 'No closed trades yet'}</p></div>)}</div>
      <p className="mt-2 text-[14px] text-gray-600">After a decent sample, compare the two. If discretionary trades do worse, your discretion isn't adding value yet: stick to the rules.</p>
      <ul className="mt-3 grid gap-2">{list.map(e => (
        <li key={e.id} className="rounded-2xl border border-gray-200 p-3 text-[15px]">
          <div className="text-[13px] text-gray-500">{e.at} · {e.market || 'No market'} · {e.kind}</div>
          <div className="mt-1"><b>Read:</b> {e.read}</div>{e.expect && <div><b>Expected:</b> {e.expect}</div>}
          {e.result ? <div className="mt-1 font-semibold">{e.result} · {e.r! >= 0 ? '+' : ''}{e.r}R</div> : (
            <CloseRow onClose={(r, v) => close(e.id, r, v)} />
          )}
          <button className="mt-1 text-[13px] text-gray-500 underline" onClick={() => put(list.filter(x => x.id !== e.id))}>Delete</button>
        </li>))}</ul>
    </Panel>
  )
}

// ---------------------------------------------------------------- spot the pattern
export function SpotAll({ pool }: { pool: Pat[] }) {
  const order = useMemo(() => pool.map((_, i) => i).sort((a, b) => ((a * 7 + 3) % pool.length) - ((b * 7 + 3) % pool.length)), [pool])
  const [n, setN] = useState(0), [pick, setPick] = useState<string | null>(null), [score, setScore] = useState(0)
  const cur = pool[order[n]]
  const b = useMemo(() => cur.build(), [cur])
  const opts = useMemo(() => { const others = pool.filter(p => p.id !== cur.id).map(p => p.name); const r = [0, 1, 2].map(j => others[(n * 5 + j * 3) % others.length]); return Array.from(new Set([...r, cur.name])).sort() }, [cur, n, pool])
  return (
    <Panel title="Final practice: name the pattern" note={`${n + 1} of ${pool.length} · score ${score}. Bar, candlestick and chart patterns mixed.`}>
      <MiniChart candles={b.d} ann={pick ? b.ann : undefined} height={300} ariaLabel="Unnamed pattern" />
      <div className="mt-3 flex flex-wrap gap-2">{opts.map(o => <button key={o} disabled={!!pick} onClick={() => { setPick(o); if (o === cur.name) setScore(s => s + 1) }} className={`min-h-[44px] rounded-full px-4 text-[14px] font-semibold ${pick ? (o === cur.name ? 'bg-emerald-600 text-white' : o === pick ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-400') : 'bg-gray-100 hover:bg-gray-200'}`}>{o}</button>)}</div>
      {pick && <div className="mt-3"><p className="m-0 font-semibold">{pick === cur.name ? 'Correct.' : `It's: ${cur.name}.`}</p><p className="m-0 mt-1 text-gray-700">{cur.look}</p>
        {n < pool.length - 1 ? <button className="mt-2 min-h-[44px] rounded-full bg-gray-900 px-6 font-semibold text-white" onClick={() => { setN(n + 1); setPick(null) }}>Next</button> : <p className="m-0 mt-2 font-semibold">Finished: {score} of {pool.length}.</p>}</div>}
    </Panel>
  )
}
