import { useMemo, useState, type ReactNode } from 'react'
import MiniChart from '../academy/components/MiniChart'
import { Panel } from '../academy/components/Exercises'
import { updateProgress } from '../academy/components/Learn'
import { t1Scenario, t1Annotations, t1Zones, checkMarks, COND_INFO, type Cond, type T1 } from './lib'

const btn = (on: boolean) => `min-h-[44px] rounded-full px-4 text-[15px] font-semibold ${on ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'}`
const f2 = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })

/** A teaching chart from the instructor's own notes and assignments. */
export function Shot({ src, caption, wide }: { src: string; caption: ReactNode; wide?: boolean }) {
  return (
    <figure className={`m-0 rounded-2xl border border-gray-200 bg-white p-3 ${wide ? 'md:col-span-2' : ''}`}>
      <img src={`tri/${src}`} alt="" loading="lazy" className="block w-full rounded-xl bg-[#131722]" />
      <figcaption className="mt-2 text-[14px] leading-snug text-gray-600">{caption}</figcaption>
    </figure>
  )
}
export function Gallery({ children }: { children: ReactNode }) { return <div className="my-5 grid gap-4 md:grid-cols-2">{children}</div> }

/** Shows the same triangle with each of the three outcomes, zones, entry, stop and target. */
export function ConditionExplorer({ start = 0 as Cond | 0 }) {
  const [c, setC] = useState<Cond | 0>(start)
  const sc = useMemo(() => t1Scenario(c, 3), [c])
  const ann = useMemo(() => t1Annotations(sc, c), [sc, c])
  const { z, p } = sc
  const zz = c === 1 ? z.c1 : c === 2 ? z.c2 : c === 3 ? z.c3 : null
  return (
    <Panel title="Triangle 1 explorer" note="One triangle, three possible outcomes after point E. Only one of them happens in real time. Prices are an illustration.">
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Outcome">
        <button className={btn(c === 0)} aria-pressed={c === 0} onClick={() => setC(0)}>Structure only</button>
        {([1, 2, 3] as Cond[]).map(k => <button key={k} className={btn(c === k)} aria-pressed={c === k} onClick={() => setC(k)}>C{k} · {COND_INFO[k].dir}</button>)}
      </div>
      <MiniChart candles={sc.d} ann={ann} height={380} ariaLabel="Triangle 1 with the selected outcome" />
      <div className="mt-3 grid gap-3 text-[15px] md:grid-cols-2">
        <div className="rounded-2xl bg-gray-50 p-4">
          <b>Points (body to body)</b>
          <p className="m-0 mt-1 text-gray-700">A {f2(p.A)} · B {f2(p.B)} · C {f2(p.C)} · D {f2(p.D)} · E {f2(p.E)}</p>
          <p className="m-0 mt-1 text-gray-700">Supply B–C = {f2(z.bc)} · Demand A–B = {f2(z.ab)} · Demand C–D = {f2(z.cd)} · Supply D–E = {f2(z.de)}</p>
        </div>
        {zz ? (
          <div className="rounded-2xl p-4" style={{ background: COND_INFO[c as Cond].color + '14' }}>
            <b style={{ color: COND_INFO[c as Cond].color }}>{COND_INFO[c as Cond].name} · {COND_INFO[c as Cond].dir}</b>
            <p className="m-0 mt-1 text-gray-800">
              {c === 1 && <>Zone boundary = D − (B−C) = {f2(p.D)} − {f2(z.bc)} = <b>{f2(z.c1.boundary)}</b>.</>}
              {c === 2 && <>Zone top = E + (B−A) + (D−C) = {f2(p.E)} + {f2(z.ab)} + {f2(z.cd)} = <b>{f2(z.c2.boundary)}</b>.</>}
              {c === 3 && <>Price crossed D and turned at F = {f2(z.c3.F)}. Zone boundary = F − [(B−C) + (D−E)] = {f2(z.c3.F)} − {f2(z.bc + z.de)} = <b>{f2(z.c3.boundary)}</b>.</>}
            </p>
            <p className="m-0 mt-1 text-gray-800">Entry {f2(zz.entry)} on a reversal signal · target {f2(zz.target)} (the B–C height) · stop {f2(zz.stop)} · risk-to-reward 1 : 3.</p>
          </div>
        ) : <div className="rounded-2xl bg-gray-50 p-4 text-gray-700">Pick an outcome to see how its reversal zone is projected.</div>}
      </div>
    </Panel>
  )
}

/** The student marks A, B, C and D on the chart, then checks against the rules. */
export function StructureBuilder() {
  const [seed, setSeed] = useState(5)
  const sc = useMemo(() => t1Scenario(0, seed), [seed])
  const [marks, setMarks] = useState<{ A?: number; B?: number; C?: number; D?: number }>({})
  const [done, setDone] = useState(false)
  const order = ['A', 'B', 'C', 'D'] as const
  const next = order.find(k => marks[k] == null)
  const res = done ? checkMarks(sc.d, marks, sc.idx) : null
  const ann = useMemo(() => {
    if (done) return t1Annotations(sc, 0)
    return { labels: order.filter(k => marks[k] != null).map(k => ({ i: marks[k]!, text: k, above: k === 'B' || k === 'D', color: '#2563eb' })) }
  }, [marks, done, sc])
  const click = (i: number) => { if (done || !next) return; setMarks(m => ({ ...m, [next]: i })) }
  return (
    <Panel title="Exercise: build the triangle" note="Click the candles for A, B, C and D in order. Then check your marks against the rules.">
      <p className="mb-2 text-[15px] font-semibold text-blue-700">{done ? 'Checked: the correct structure is drawn on the chart.' : next ? `Click point ${next}` : 'All four points marked. Check them.'}</p>
      <MiniChart candles={sc.d} ann={ann} height={330} onBarClick={click} ariaLabel="Chart to mark the triangle points on" />
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="min-h-[44px] rounded-full bg-blue-600 px-6 font-semibold text-white disabled:opacity-40" disabled={!!next || done} onClick={() => { setDone(true); updateProgress(p => ({ ...p, done: { ...p.done, 'tri-builder': true } })) }}>Check my triangle</button>
        <button className={btn(false)} onClick={() => setMarks({})}>Clear marks</button>
        <button className={btn(false)} onClick={() => { setSeed(s => s + 1); setMarks({}); setDone(false) }}>New chart</button>
      </div>
      {res && (
        <ul className="mt-3 grid gap-1 text-[15px]">
          {[...res.points, ...res.rules].map(r => <li key={r.text} className={r.ok ? 'text-emerald-700' : 'text-red-700'}>{r.ok ? '✓' : '✗'} {r.text}</li>)}
        </ul>
      )}
    </Panel>
  )
}

/** Interactive version of the validation checklist from the notes. */
export function Checklist() {
  const items = ['The overall market trend is bullish.', 'Point D is lower than point B.', 'Points A, C and E are on the same horizontal support line.', 'The upper trendline joins points B and D.']
  const [t, setT] = useState<boolean[]>(items.map(() => false))
  const n = t.filter(Boolean).length
  return (
    <Panel title="Validation checklist" note="Confirm every condition before you look for a trade.">
      <ul className="m-0 grid list-none gap-1 p-0">
        {items.map((x, i) => (
          <li key={x}><label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" className="h-5 w-5" checked={t[i]} onChange={e => setT(v => v.map((y, j) => j === i ? e.target.checked : y))} />{x}</label></li>
        ))}
      </ul>
      <p className={`mt-2 font-semibold ${n === items.length ? 'text-emerald-700' : 'text-gray-600'}`}>{n === items.length ? 'Structure valid: watch which condition develops.' : `${n} of ${items.length} confirmed: not a valid Triangle 1 yet.`}</p>
    </Panel>
  )
}

/** Calculator for all three conditions from the student's own chart readings. */
export function Calculator() {
  const [v, setV] = useState<Record<string, string>>({ A: '41', B: '73', C: '41', D: '60', E: '41', F: '70' })
  const n = (k: string) => parseFloat(v[k])
  const p: T1 = { A: n('A'), B: n('B'), C: n('C'), D: n('D'), E: Number.isFinite(n('E')) ? n('E') : n('A') }
  const ok = [p.A, p.B, p.C, p.D, p.E].every(Number.isFinite) && p.B > p.C && p.D > p.C
  const z = ok ? t1Zones(p, Number.isFinite(n('F')) ? n('F') : undefined) : null
  const warn = ok && !(p.D < p.B) ? 'D must be lower than B for a valid Triangle 1.' : ''
  const F = (k: string, label: string) => (
    <label className="grid gap-1 text-[14px] font-semibold text-gray-700">{label}
      <input inputMode="decimal" value={v[k]} onChange={e => setV(o => ({ ...o, [k]: e.target.value }))} className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-[16px] font-normal" placeholder={k === 'F' ? 'for Condition 3' : ''} />
    </label>
  )
  const row = (c: Cond, x: { boundary: number; entry: number; target: number; stop: number }, how: string) => (
    <tr className="border-t border-gray-200" key={c}>
      <td className="py-2 pr-3 font-semibold" style={{ color: COND_INFO[c].color }}>C{c} · {COND_INFO[c].dir}</td>
      <td className="py-2 pr-3 text-gray-600">{how}</td>
      <td className="py-2 pr-3 text-right tabular-nums">{f2(x.boundary)}</td>
      <td className="py-2 pr-3 text-right tabular-nums">{f2(x.stop)}</td>
      <td className="py-2 text-right tabular-nums">{f2(x.target)}</td>
    </tr>
  )
  return (
    <Panel title="Triangle 1 calculator" note="Enter body-to-body prices read from your own chart. The example values are the illustration used in this course.">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">{F('A', 'A')}{F('B', 'B')}{F('C', 'C')}{F('D', 'D')}{F('E', 'E (= A–C line)')}{F('F', 'F (C3 turn)')}</div>
      {warn && <p className="mt-3 font-semibold text-red-700">{warn}</p>}
      {z && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[15px]">
            <thead className="text-gray-500"><tr><th className="py-1 pr-3">Condition</th><th className="py-1 pr-3">Zone boundary</th><th className="py-1 pr-3 text-right">Entry zone</th><th className="py-1 pr-3 text-right">Stop (1 : 3)</th><th className="py-1 text-right">Target</th></tr></thead>
            <tbody>
              {row(1, z.c1, `D − (B−C) = ${f2(p.D)} − ${f2(z.bc)}`)}
              {row(2, z.c2, `E + (B−A) + (D−C)`)}
              {row(3, z.c3, `F − [(B−C) + (D−E)]${Number.isFinite(n('F')) ? '' : ' (enter F)'}`)}
            </tbody>
          </table>
          <p className="mt-2 text-[13px] text-gray-500">Every target is the B–C supply height ({f2(z.bc)}) from the entry. The stop is placed so the trade is 1 : 3 (one third of the B–C height beyond the entry). In practice the notes place it just beyond the reversal zone: check the two agree on your chart.</p>
        </div>
      )}
    </Panel>
  )
}

/** Practice: identify which condition played out, then reveal. */
export function WhichCondition() {
  const cases = useMemo(() => [
    { c: 2 as Cond, seed: 11, scale: 1.4, shift: 20 }, { c: 1 as Cond, seed: 12, scale: 0.8, shift: 50 }, { c: 3 as Cond, seed: 13, scale: 1.1, shift: 5 },
    { c: 1 as Cond, seed: 14, scale: 2, shift: 100 }, { c: 3 as Cond, seed: 15, scale: 0.6, shift: 10 }, { c: 2 as Cond, seed: 16, scale: 1, shift: 0 }
  ], [])
  const [k, setK] = useState(0); const [pick, setPick] = useState<Cond | null>(null); const [score, setScore] = useState(0)
  const cs = cases[k]
  const sc = useMemo(() => t1Scenario(cs.c, cs.seed, cs.scale, cs.shift), [cs])
  const ann = useMemo(() => t1Annotations(sc, cs.c, pick != null), [sc, cs, pick])
  const choose = (c: Cond) => { if (pick) return; setPick(c); if (c === cs.c) setScore(s => s + 1); if (k === cases.length - 1) updateProgress(p => ({ ...p, done: { ...p.done, 'tri-which': true } })) }
  const why: Record<Cond, string> = {
    1: 'Price broke below E, fell into the zone projected from D by the B–C supply and reversed up: Condition 1, a buy.',
    2: 'Price held at E, broke the B–D trendline and rallied into the zone projected from E by A–B plus C–D demand: Condition 2, a sell at the top.',
    3: 'Price crossed level D but stalled at F before the Condition 2 zone, then fell into the zone projected from F by B–C plus D–E supply: Condition 3, a buy.'
  }
  return (
    <Panel title="Practice: which condition is this?" note={`Case ${k + 1} of ${cases.length} · score ${score}. Look at what price did after E, then choose.`}>
      <MiniChart candles={sc.d} ann={ann} height={340} ariaLabel="Triangle with an unknown outcome" />
      <div className="mt-3 flex flex-wrap gap-2">
        {([1, 2, 3] as Cond[]).map(c => (
          <button key={c} onClick={() => choose(c)} disabled={!!pick}
            className={`min-h-[44px] rounded-full px-4 text-[15px] font-semibold ${pick ? (c === cs.c ? 'bg-emerald-600 text-white' : c === pick ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-400') : 'bg-gray-100 text-gray-800 hover:bg-gray-200'}`}>
            Condition {c} · {COND_INFO[c].dir}
          </button>
        ))}
      </div>
      {pick && (
        <div className="mt-3">
          <p className={`m-0 font-semibold ${pick === cs.c ? 'text-emerald-700' : 'text-red-700'}`}>{pick === cs.c ? 'Correct.' : `Not quite: this is Condition ${cs.c}.`}</p>
          <p className="m-0 mt-1 text-gray-700">{why[cs.c]}</p>
          {k < cases.length - 1 ? <button className="mt-2 min-h-[44px] rounded-full bg-blue-600 px-6 font-semibold text-white" onClick={() => { setK(k + 1); setPick(null) }}>Next case</button>
            : <p className="m-0 mt-2 font-semibold">Finished: {score} of {cases.length}.</p>}
        </div>
      )}
    </Panel>
  )
}

/** Free-text answer box for an assignment, saved in this browser. */
export function Answer({ id, prompt }: { id: string; prompt: string }) {
  const key = 'rig-tri-answer:' + id
  const [t, setT] = useState(() => { try { return localStorage.getItem(key) ?? '' } catch { return '' } })
  return (
    <label className="mt-2 grid gap-1 text-[14px] font-semibold text-gray-700">{prompt}
      <textarea id={'ans-' + id} value={t} onChange={e => { setT(e.target.value); try { localStorage.setItem(key, e.target.value) } catch { /* ignore */ } }} className="min-h-[90px] rounded-xl border border-gray-300 p-3 text-[16px] font-normal" placeholder="Write your answer: which triangle, which condition, and why. Mark the zone you would use." />
    </label>
  )
}
