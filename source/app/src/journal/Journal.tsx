import { useEffect, useMemo, useState, type ReactNode } from 'react'
import BackToSite from '../academy/components/BackToSite'
import { useStore, put, remove, storeInfo, newId, localCopy, all, type Doc } from './store'
import { calc, stats, groupBy, today, weekday, isoWeek, fmtR, fmtN, toCSV, DEFAULT_SETTINGS, CHECKS, EMOTIONS, MISTAKES, TFS, type Trade, type Settings } from './calc'

type Tab = 'overview' | 'log' | 'days' | 'weeks' | 'plan' | 'book'
const TABS: [Tab, string][] = [['overview', 'Overview'], ['log', 'Trade log'], ['days', 'Daily pages'], ['weeks', 'Weekly review'], ['plan', 'My plan'], ['book', 'Book & backup']]
const num = (v: string) => { const x = parseFloat(v.replace(',', '.')); return isFinite(x) ? x : undefined }
const cls = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(' ')

// ---------- small UI ----------
const Card = ({ title, children, right }: { title?: string; children: ReactNode; right?: ReactNode }) => (
  <section className="rounded-xl border border-[#e6dfcf] bg-white p-5 shadow-sm print:break-inside-avoid print:shadow-none">
    {(title || right) && <div className="mb-3 flex flex-wrap items-center justify-between gap-2">{title && <h2 className="font-serif text-[20px] font-bold text-[#2b2418]">{title}</h2>}{right}</div>}
    {children}
  </section>
)
const Field = ({ label, children, wide, hint }: { label: string; children: ReactNode; wide?: boolean; hint?: string }) => (
  <label className={cls('flex flex-col gap-1 text-[13px] font-semibold text-[#5b5140]', wide && 'sm:col-span-2 lg:col-span-4')}>{label}{children}{hint && <span className="text-[12px] font-normal text-[#8a7f6a]">{hint}</span>}</label>
)
const inp = 'min-h-[40px] rounded-lg border border-[#d9d0bd] bg-white px-3 text-[15px] font-normal text-[#2b2418] focus:border-[#0056d2] focus:outline-none'
const Btn = ({ children, onClick, kind = 'primary', disabled }: { children: ReactNode; onClick: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean }) => (
  <button disabled={disabled} onClick={onClick} className={cls('min-h-[40px] rounded-lg px-4 text-[14px] font-semibold disabled:opacity-40', kind === 'primary' && 'bg-[#0056d2] text-white hover:bg-[#0047ad]', kind === 'ghost' && 'border border-[#d9d0bd] bg-white text-[#2b2418] hover:bg-[#faf6ec]', kind === 'danger' && 'text-red-700 hover:bg-red-50')}>{children}</button>
)
const Stat = ({ k, v, tone }: { k: string; v: ReactNode; tone?: 'up' | 'down' }) => (
  <div className="rounded-lg bg-[#faf6ec] px-4 py-3"><div className="text-[12px] font-semibold uppercase tracking-wide text-[#8a7f6a]">{k}</div><div className={cls('mt-0.5 text-[22px] font-bold tabular-nums', tone === 'up' && 'text-emerald-700', tone === 'down' && 'text-red-700', !tone && 'text-[#2b2418]')}>{v}</div></div>
)
const rTone = (x: number) => !isFinite(x) || x === 0 ? undefined : x > 0 ? 'up' as const : 'down' as const

function Curve({ pts }: { pts: number[] }) {
  if (pts.length < 2) return <p className="text-[14px] text-[#8a7f6a]">Close at least two trades to see your equity curve.</p>
  const W = 720, H = 200, all = [0, ...pts], lo = Math.min(...all), hi = Math.max(...all), sp = hi - lo || 1
  const x = (i: number) => (i / (all.length - 1)) * (W - 40) + 30, y = (v: number) => H - 20 - ((v - lo) / sp) * (H - 40)
  const d = all.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Equity curve in R over ${pts.length} trades, ending at ${fmtR(pts[pts.length - 1])}`}>
      <line x1={30} x2={W - 10} y1={y(0)} y2={y(0)} stroke="#d9d0bd" strokeDasharray="4 4" />
      <text x={4} y={y(0) + 4} fontSize={11} fill="#8a7f6a">0R</text>
      <text x={4} y={y(hi) + 4} fontSize={11} fill="#8a7f6a">{hi.toFixed(1)}</text>
      {lo < 0 && <text x={4} y={y(lo) + 4} fontSize={11} fill="#8a7f6a">{lo.toFixed(1)}</text>}
      <path d={d} fill="none" stroke="#0056d2" strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={x(all.length - 1)} cy={y(all[all.length - 1])} r={4} fill="#0056d2" />
    </svg>
  )
}

function Breakdown({ title, rows }: { title: string; rows: ReturnType<typeof groupBy> }) {
  return (
    <Card title={title}>
      {!rows.length ? <p className="text-[14px] text-[#8a7f6a]">No closed trades yet.</p> : (
        <table className="w-full text-left text-[14px] tabular-nums">
          <thead><tr className="text-[12px] uppercase tracking-wide text-[#8a7f6a]"><th className="py-1">Group</th><th className="py-1 text-right">Trades</th><th className="py-1 text-right">Win %</th><th className="py-1 text-right">Avg R</th><th className="py-1 text-right">Total R</th></tr></thead>
          <tbody>{rows.slice(0, 8).map(r => <tr key={r.k} className="border-t border-[#efe9db]"><td className="py-1.5 pr-2">{r.k}</td><td className="py-1.5 text-right">{r.n}</td><td className="py-1.5 text-right">{r.winRate.toFixed(0)}%</td><td className={cls('py-1.5 text-right', r.expectancy > 0 ? 'text-emerald-700' : r.expectancy < 0 && 'text-red-700')}>{fmtR(r.expectancy)}</td><td className="py-1.5 text-right">{fmtR(r.totalR)}</td></tr>)}</tbody>
        </table>
      )}
    </Card>
  )
}

// ---------- overview ----------
function Overview({ trades, s, go }: { trades: Trade[]; s: Settings; go: (t: Tab, id?: string) => void }) {
  const [range, setRange] = useState<'all' | '30' | '90' | 'ytd'>('all')
  const from = range === 'all' ? '' : range === 'ytd' ? today().slice(0, 4) + '-01-01' : new Date(Date.now() - +range * 864e5).toLocaleDateString('sv-SE')
  const list = trades.filter(t => (t.exitDate || t.date) >= from)
  const st = stats(list)
  const open = trades.filter(t => t.status !== 'Closed')
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {([['all', 'All time'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['ytd', 'This year']] as const).map(([k, l]) => <button key={k} onClick={() => setRange(k)} className={cls('min-h-[36px] rounded-full px-4 text-[14px] font-semibold', range === k ? 'bg-[#2b2418] text-white' : 'bg-white text-[#5b5140] ring-1 ring-[#d9d0bd]')}>{l}</button>)}
        <span className="ml-auto" /><Btn onClick={() => go('log', 'new')}>+ New trade</Btn><Btn kind="ghost" onClick={() => go('days', today())}>Today's page</Btn>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-8">
        <Stat k="Closed trades" v={st.n} /><Stat k="Win rate" v={st.n ? st.winRate.toFixed(0) + '%' : '–'} /><Stat k="Expectancy" v={fmtR(st.expectancy)} tone={rTone(st.expectancy)} /><Stat k="Total" v={fmtR(st.totalR)} tone={rTone(st.totalR)} />
        <Stat k="Profit factor" v={st.n ? (isFinite(st.pf) ? st.pf.toFixed(2) : '∞') : '–'} /><Stat k="Avg win / loss" v={st.n ? `${st.avgWin.toFixed(1)} / ${st.avgLoss.toFixed(1)}` : '–'} /><Stat k="Max drawdown" v={st.n ? fmtR(st.maxDD) : '–'} tone={st.maxDD < 0 ? 'down' : undefined} /><Stat k="Worst losing run" v={st.n ? st.worstStreak : '–'} />
      </div>
      <Card title="Equity curve (in R)" right={st.n > 0 && <span className="text-[14px] text-[#5b5140]">P&L {fmtN(st.pnl)} {s.currency}</span>}><Curve pts={st.curve} /></Card>
      {open.length > 0 && (
        <Card title={`Planned and open trades (${open.length})`}>
          <ul className="divide-y divide-[#efe9db]">{open.map(t => { const c = calc(t); return <li key={t.id}><button onClick={() => go('log', t.id)} className="flex w-full flex-wrap items-center gap-3 py-2 text-left text-[14px] hover:bg-[#faf6ec]"><span className="rounded bg-[#faf6ec] px-2 py-0.5 text-[12px] font-semibold">{t.status}</span><b>{t.market}</b>{t.dir} · {t.setup || 'no setup'} · entry {t.entry ?? '–'} stop {t.stop ?? '–'}{isFinite(c.rr) && ` · plan ${c.rr.toFixed(1)}R`}</button></li> })}</ul>
        </Card>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <Breakdown title="By setup" rows={groupBy(list, t => [t.setup || 'No setup'])} />
        <Breakdown title="By market" rows={groupBy(list, t => [t.market])} />
        <Breakdown title="By emotion before the trade" rows={groupBy(list, t => [t.before || 'Not noted'])} />
        <Breakdown title="By mistake" rows={groupBy(list, t => (t.mistakes?.length ? t.mistakes : ['Not noted']))} />
        <Breakdown title="By weekday" rows={groupBy(list, t => [weekday(t.date)])} />
        <Breakdown title="Followed every checklist item?" rows={groupBy(list, t => [CHECKS.every(k => t.checks?.[k]) ? 'Yes, all checked' : 'No, something skipped'])} />
      </div>
    </div>
  )
}

// ---------- trade editor ----------
const blankTrade = (s: Settings): Trade => ({ id: newId('t'), kind: 'trade', updated: '', date: today(), time: new Date().toTimeString().slice(0, 5), market: '', dir: 'Long', setup: s.setups[0] ?? '', tf: '1D', status: 'Planned', checks: {}, before: '', after: '', mistakes: [], grade: '', reason: '', notes: '', lesson: '', chart: '' })

function TradeEditor({ initial, s, markets, onDone }: { initial: Trade; s: Settings; markets: string[]; onDone: () => void }) {
  const [t, setT] = useState<Trade>(initial)
  const [armed, setArmed] = useState(false)
  const [raw, setRaw] = useState<Record<string, string>>(() => Object.fromEntries(['entry', 'stop', 'target', 'exit', 'size', 'fees'].map(k => [k, (initial as any)[k] != null ? String((initial as any)[k]) : ''])))
  const set = (p: Partial<Trade>) => setT(x => ({ ...x, ...p }))
  const setNum = (k: string, v: string) => { setRaw(r => ({ ...r, [k]: v })); set({ [k]: num(v) } as any) }
  const c = calc(t)
  const suggested = isFinite(c.risk1) && c.risk1 > 0 ? (s.account * s.riskPct / 100) / c.risk1 : NaN
  const save = async () => { await put({ ...t, market: t.market.trim().toUpperCase() || '—', exitDate: t.status === 'Closed' ? (t.exitDate || today()) : '' }); onDone() }
  const N = (k: string, label: string, hint?: string) => <Field label={label} hint={hint}><input inputMode="decimal" className={inp} value={raw[k]} onChange={e => setNum(k, e.target.value)} /></Field>
  return (
    <div className="grid gap-5">
      <Card title={initial.updated ? `Edit trade: ${initial.market}` : 'New trade'} right={<span className="text-[13px] text-[#8a7f6a]">Write the plan before you enter. Fill in the result after.</span>}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Date"><input type="date" className={inp} value={t.date} onChange={e => set({ date: e.target.value })} /></Field>
          <Field label="Time"><input type="time" className={inp} value={t.time} onChange={e => set({ time: e.target.value })} /></Field>
          <Field label="Market"><input list="jmarkets" className={inp} value={t.market} onChange={e => set({ market: e.target.value })} placeholder="XAUUSD, NVDA, VOLV-B.ST…" /></Field>
          <Field label="Direction"><select className={inp} value={t.dir} onChange={e => set({ dir: e.target.value as Trade['dir'] })}><option>Long</option><option>Short</option></select></Field>
          <Field label="Setup"><select className={inp} value={t.setup} onChange={e => set({ setup: e.target.value })}><option value="">No setup</option>{s.setups.map(x => <option key={x}>{x}</option>)}{t.setup && !s.setups.includes(t.setup) && <option>{t.setup}</option>}</select></Field>
          <Field label="Timeframe"><select className={inp} value={t.tf} onChange={e => set({ tf: e.target.value })}>{TFS.map(x => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Status"><select className={inp} value={t.status} onChange={e => set({ status: e.target.value as Trade['status'] })}><option>Planned</option><option>Open</option><option>Closed</option></select></Field>
          <Field label="Grade (how well you followed the plan)"><select className={inp} value={t.grade} onChange={e => set({ grade: e.target.value })}><option value="">–</option>{['A', 'B', 'C', 'D', 'F'].map(x => <option key={x}>{x}</option>)}</select></Field>
        </div>
        <datalist id="jmarkets">{markets.map(m => <option key={m} value={m} />)}</datalist>
      </Card>

      <Card title="Prices, size and risk">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {N('entry', 'Entry price')}{N('stop', 'Stop loss')}{N('target', 'Target')}{N('size', 'Size (shares, units or lots × contract)', isFinite(suggested) ? `For ${s.riskPct}% risk of ${fmtN(s.account, 0)}: about ${fmtN(suggested, suggested < 10 ? 2 : 0)}` : undefined)}
          {t.status === 'Closed' && <>{N('exit', 'Exit price')}<Field label="Exit date"><input type="date" className={inp} value={t.exitDate || today()} onChange={e => set({ exitDate: e.target.value })} /></Field>{N('fees', 'Fees and commission', s.currency)}</>}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat k="Risk per unit" v={fmtN(c.risk1, 4)} /><Stat k="Money at risk" v={isFinite(c.riskAmt) ? `${fmtN(c.riskAmt, 0)} (${(c.riskAmt / s.account * 100).toFixed(2)}%)` : '–'} /><Stat k="Planned reward : risk" v={isFinite(c.rr) ? c.rr.toFixed(2) : '–'} /><Stat k={t.status === 'Closed' ? 'Result' : 'Result (when closed)'} v={t.status === 'Closed' ? fmtR(c.r) : '–'} tone={rTone(c.r)} />
        </div>
        {c.stopWrongSide && <p className="mt-3 rounded-lg bg-red-50 p-3 text-[14px] text-red-800">The stop is on the wrong side of the entry for a {t.dir.toLowerCase()} trade.</p>}
        {isFinite(c.riskAmt) && c.riskAmt / s.account * 100 > s.riskPct * 1.05 && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-[14px] text-amber-900">This risks {(c.riskAmt / s.account * 100).toFixed(2)}% of your account, above your {s.riskPct}% rule.</p>}
      </Card>

      <Card title="Pre-trade checklist">
        <div className="grid gap-2 sm:grid-cols-2">{CHECKS.map(k => <label key={k} className="flex min-h-[40px] items-center gap-3 rounded-lg bg-[#faf6ec] px-3 text-[15px]"><input type="checkbox" className="h-5 w-5" checked={!!t.checks?.[k]} onChange={e => set({ checks: { ...t.checks, [k]: e.target.checked } })} />{k}</label>)}</div>
        <Field label="Why I am taking this trade" wide><textarea className={inp + ' mt-1 min-h-[80px] py-2'} value={t.reason} onChange={e => set({ reason: e.target.value })} placeholder="The setup, the context and what would prove me wrong." /></Field>
      </Card>

      <Card title="Mind and review">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="How I felt before"><select className={inp} value={t.before} onChange={e => set({ before: e.target.value })}><option value="">–</option>{EMOTIONS.map(x => <option key={x}>{x}</option>)}</select></Field>
          <Field label="How I felt after"><select className={inp} value={t.after} onChange={e => set({ after: e.target.value })}><option value="">–</option>{EMOTIONS.map(x => <option key={x}>{x}</option>)}</select></Field>
        </div>
        <div className="mt-3 text-[13px] font-semibold text-[#5b5140]">Mistakes</div>
        <div className="mt-1 flex flex-wrap gap-2">{MISTAKES.map(m => { const on = t.mistakes?.includes(m); return <button key={m} onClick={() => set({ mistakes: m === 'None' ? (on ? [] : ['None']) : on ? t.mistakes.filter(x => x !== m) : [...(t.mistakes ?? []).filter(x => x !== 'None'), m] })} aria-pressed={on} className={cls('min-h-[34px] rounded-full px-3 text-[13px] font-semibold', on ? 'bg-[#2b2418] text-white' : 'bg-[#faf6ec] text-[#5b5140] ring-1 ring-[#e6dfcf]')}>{m}</button> })}</div>
        <div className="mt-3 grid gap-3">
          <Field label="What happened"><textarea className={inp + ' min-h-[70px] py-2'} value={t.notes} onChange={e => set({ notes: e.target.value })} /></Field>
          <Field label="Lesson for next time"><textarea className={inp + ' min-h-[60px] py-2'} value={t.lesson} onChange={e => set({ lesson: e.target.value })} /></Field>
          <Field label="Chart link (TradingView snapshot or similar)" hint="Paste an https:// link to your chart screenshot."><input className={inp} value={t.chart} onChange={e => set({ chart: e.target.value })} placeholder="https://" /></Field>
        </div>
      </Card>
      <div className="flex flex-wrap gap-2"><Btn onClick={save}>Save trade</Btn><Btn kind="ghost" onClick={onDone}>Cancel</Btn>{initial.updated && <Btn kind="danger" onClick={async () => { if (armed) { await remove(t.id); onDone() } else setArmed(true) }}>{armed ? 'Click again to delete for good' : 'Delete trade'}</Btn>}</div>
    </div>
  )
}

// ---------- trade log ----------
function Log({ trades, s, markets, sel, go }: { trades: Trade[]; s: Settings; markets: string[]; sel?: string; go: (t: Tab, id?: string) => void }) {
  const [q, setQ] = useState(''); const [f, setF] = useState<'All' | Trade['status']>('All')
  if (sel === 'new') return <TradeEditor key="new" initial={blankTrade(s)} s={s} markets={markets} onDone={() => go('log')} />
  const editing = sel ? trades.find(t => t.id === sel) : undefined
  if (editing) return <TradeEditor key={editing.id} initial={editing} s={s} markets={markets} onDone={() => go('log')} />
  const list = trades.filter(t => (f === 'All' || t.status === f) && (!q || `${t.market} ${t.setup} ${t.notes} ${t.reason}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => (b.date + (b.time ?? '')).localeCompare(a.date + (a.time ?? '')))
  return (
    <Card title={`Trade log (${trades.length})`} right={<Btn onClick={() => go('log', 'new')}>+ New trade</Btn>}>
      <div className="mb-3 flex flex-wrap gap-2"><input className={inp + ' w-[240px]'} placeholder="Search market, setup or notes" value={q} onChange={e => setQ(e.target.value)} />{(['All', 'Planned', 'Open', 'Closed'] as const).map(x => <button key={x} onClick={() => setF(x)} className={cls('min-h-[36px] rounded-full px-3 text-[13px] font-semibold', f === x ? 'bg-[#2b2418] text-white' : 'bg-[#faf6ec] text-[#5b5140]')}>{x}</button>)}</div>
      {!list.length ? <p className="py-6 text-center text-[15px] text-[#8a7f6a]">{trades.length ? 'No trades match.' : 'Your journal is empty. Add your first trade, planned or already taken.'}</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[14px] tabular-nums">
            <thead><tr className="text-[12px] uppercase tracking-wide text-[#8a7f6a]"><th className="py-2">Date</th><th>Market</th><th>Side</th><th>Setup</th><th className="text-right">Entry</th><th className="text-right">Stop</th><th className="text-right">Exit</th><th className="text-right">Result</th><th className="text-right">P&L</th><th>Grade</th><th>Status</th></tr></thead>
            <tbody>{list.map(t => { const c = calc(t); return (
              <tr key={t.id} onClick={() => go('log', t.id)} className="cursor-pointer border-t border-[#efe9db] hover:bg-[#faf6ec]">
                <td className="py-2">{t.date}</td><td className="font-semibold">{t.market}</td><td>{t.dir}</td><td className="max-w-[160px] truncate">{t.setup || '–'}</td>
                <td className="text-right">{t.entry ?? '–'}</td><td className="text-right">{t.stop ?? '–'}</td><td className="text-right">{t.exit ?? '–'}</td>
                <td className={cls('text-right font-semibold', c.r > 0 && 'text-emerald-700', c.r < 0 && 'text-red-700')}>{fmtR(c.r)}</td><td className="text-right">{fmtN(c.pnl, 0)}</td><td>{t.grade || '–'}</td><td>{t.status}</td>
              </tr>) })}</tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

// ---------- daily pages ----------
const MOODS = ['1 – Poor', '2 – Low', '3 – OK', '4 – Good', '5 – Excellent']
function Days({ docs, trades, s, sel, go }: { docs: Doc[]; trades: Trade[]; s: Settings; sel?: string; go: (t: Tab, id?: string) => void }) {
  const date = sel || today()
  const id = 'day-' + date
  const saved = docs.find(d => d.id === id)
  const [p, setP] = useState<Doc>(() => saved ?? { id, kind: 'day', updated: '', date, bias: '', levels: '', news: '', plan: '', mood: '', sleep: '', review: '', went: '', improve: '', rules: {} })
  useEffect(() => { setP(saved ?? { id, kind: 'day', updated: '', date, bias: '', levels: '', news: '', plan: '', mood: '', sleep: '', review: '', went: '', improve: '', rules: {} }) }, [id, saved?.updated])
  const dayTrades = trades.filter(t => t.date === date || t.exitDate === date)
  const st = stats(trades.filter(t => (t.exitDate || t.date) === date))
  const shift = (n: number) => { const d = new Date(date + 'T12:00:00'); d.setDate(d.getDate() + n); go('days', d.toLocaleDateString('sv-SE')) }
  const T = (k: string, label: string, ph = '') => <Field label={label}><textarea className={inp + ' min-h-[70px] py-2'} value={p[k] ?? ''} placeholder={ph} onChange={e => setP({ ...p, [k]: e.target.value })} /></Field>
  const pages = docs.filter(d => d.kind === 'day').map(d => d.date as string).sort().reverse()
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
      <div className="grid content-start gap-5">
        <div className="flex flex-wrap items-center gap-2"><Btn kind="ghost" onClick={() => shift(-1)}>← Previous day</Btn><input type="date" className={inp} value={date} onChange={e => go('days', e.target.value)} /><Btn kind="ghost" onClick={() => shift(1)}>Next day →</Btn><span className="font-serif text-[20px] font-bold text-[#2b2418]">{weekday(date)}</span></div>
        <Card title="Before the session">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Mood"><select className={inp} value={p.mood} onChange={e => setP({ ...p, mood: e.target.value })}><option value="">–</option>{MOODS.map(x => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Sleep"><select className={inp} value={p.sleep} onChange={e => setP({ ...p, sleep: e.target.value })}><option value="">–</option>{MOODS.map(x => <option key={x}>{x}</option>)}</select></Field>
          </div>
          <div className="mt-3 grid gap-3">{T('bias', 'Market bias and higher-timeframe trend', 'Gold: daily uptrend, 4H pulling back to support…')}{T('levels', 'Key levels to watch')}{T('news', 'News and events today')}{T('plan', 'My plan: what I will trade and what I will not')}</div>
        </Card>
        <Card title="After the session">
          <div className="mb-3 grid grid-cols-3 gap-3"><Stat k="Trades closed" v={st.n} /><Stat k="Result" v={fmtR(st.totalR)} tone={rTone(st.totalR)} /><Stat k="P&L" v={st.n ? fmtN(st.pnl, 0) : '–'} /></div>
          {st.totalR <= -s.maxDailyLossR && st.n > 0 && <p className="mb-3 rounded-lg bg-red-50 p-3 text-[14px] text-red-800">You reached your daily loss limit of {s.maxDailyLossR}R. Your plan says stop trading for today.</p>}
          <div className="text-[13px] font-semibold text-[#5b5140]">Rules I followed today</div>
          <div className="mt-1 grid gap-2">{s.rules.map(r => <label key={r} className="flex min-h-[38px] items-center gap-3 rounded-lg bg-[#faf6ec] px-3 text-[15px]"><input type="checkbox" className="h-5 w-5" checked={!!p.rules?.[r]} onChange={e => setP({ ...p, rules: { ...p.rules, [r]: e.target.checked } })} />{r}</label>)}</div>
          <div className="mt-3 grid gap-3">{T('went', 'What went well')}{T('improve', 'What to improve tomorrow')}{T('review', 'Other notes')}</div>
        </Card>
        {dayTrades.length > 0 && <Card title="Trades on this day"><ul className="divide-y divide-[#efe9db]">{dayTrades.map(t => <li key={t.id}><button className="flex w-full gap-3 py-2 text-left text-[14px] hover:bg-[#faf6ec]" onClick={() => go('log', t.id)}><b>{t.market}</b>{t.dir} · {t.setup || 'no setup'} · {t.status} · <span className={cls(calc(t).r > 0 && 'text-emerald-700', calc(t).r < 0 && 'text-red-700')}>{fmtR(calc(t).r)}</span></button></li>)}</ul></Card>}
        <div className="flex gap-2"><Btn onClick={() => put(p)}>Save this page</Btn>{saved && <span className="self-center text-[13px] text-[#8a7f6a]">Saved {new Date(saved.updated).toLocaleString()}</span>}</div>
      </div>
      <aside><Card title="Written pages">{!pages.length ? <p className="text-[14px] text-[#8a7f6a]">None yet.</p> : <ul className="grid gap-1 text-[14px]">{pages.slice(0, 40).map(d => <li key={d}><button onClick={() => go('days', d)} className={cls('w-full rounded px-2 py-1 text-left hover:bg-[#faf6ec]', d === date && 'font-bold')}>{d} · {weekday(d).slice(0, 3)}</button></li>)}</ul>}</Card></aside>
    </div>
  )
}

// ---------- weekly review ----------
function Weeks({ docs, trades, sel, go }: { docs: Doc[]; trades: Trade[]; sel?: string; go: (t: Tab, id?: string) => void }) {
  const w = isoWeek(sel || today())
  const id = 'week-' + w.id
  const saved = docs.find(d => d.id === id)
  const blank = { id, kind: 'week' as const, updated: '', week: w.id, worked: '', didnt: '', rule: '', focus: '', score: '' }
  const [p, setP] = useState<Doc>(() => saved ?? blank)
  useEffect(() => { setP(saved ?? blank) }, [id, saved?.updated])
  const wk = trades.filter(t => { const d = t.exitDate || t.date; return d >= w.monday && d <= w.sunday })
  const st = stats(wk)
  const shift = (n: number) => { const d = new Date(w.monday + 'T12:00:00'); d.setDate(d.getDate() + 7 * n); go('weeks', d.toLocaleDateString('sv-SE')) }
  const T = (k: string, label: string) => <Field label={label}><textarea className={inp + ' min-h-[80px] py-2'} value={p[k] ?? ''} onChange={e => setP({ ...p, [k]: e.target.value })} /></Field>
  const mistakes = groupBy(wk, t => (t.mistakes ?? []).filter(m => m !== 'None'))
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2"><Btn kind="ghost" onClick={() => shift(-1)}>← Previous week</Btn><span className="font-serif text-[20px] font-bold text-[#2b2418]">Week {w.id.slice(6)} · {w.monday} to {w.sunday}</span><Btn kind="ghost" onClick={() => shift(1)}>Next week →</Btn></div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5"><Stat k="Trades closed" v={st.n} /><Stat k="Win rate" v={st.n ? st.winRate.toFixed(0) + '%' : '–'} /><Stat k="Total" v={fmtR(st.totalR)} tone={rTone(st.totalR)} /><Stat k="Expectancy" v={fmtR(st.expectancy)} tone={rTone(st.expectancy)} /><Stat k="A or B grades" v={wk.length ? `${wk.filter(t => t.grade === 'A' || t.grade === 'B').length} of ${wk.length}` : '–'} /></div>
      {mistakes.length > 0 && <Card title="Mistakes this week">{mistakes.map(m => <div key={m.k} className="flex justify-between border-t border-[#efe9db] py-1.5 text-[14px] first:border-0"><span>{m.k}</span><span className="tabular-nums">{m.n} trades · {fmtR(m.totalR)}</span></div>)}</Card>}
      <Card title="Review">
        <div className="grid gap-3">{T('worked', 'What worked this week')}{T('didnt', "What didn't work, and why")}{T('rule', 'One rule I will follow better next week')}{T('focus', 'Focus for next week (markets, setups, skills to practise)')}</div>
        <Field label="How disciplined was I? (1–10)"><input type="number" min={1} max={10} className={inp + ' w-[120px]'} value={p.score} onChange={e => setP({ ...p, score: e.target.value })} /></Field>
        <div className="mt-4"><Btn onClick={() => put(p)}>Save review</Btn></div>
      </Card>
    </div>
  )
}

// ---------- my plan ----------
function Plan({ s }: { s: Settings }) {
  const [v, setV] = useState(s)
  const [msg, setMsg] = useState('')
  useEffect(() => setV(s), [s.updated])
  const list = (k: 'setups' | 'rules', label: string) => (
    <Field label={label} hint="One per line."><textarea className={inp + ' min-h-[140px] py-2'} value={v[k].join('\n')} onChange={e => setV({ ...v, [k]: e.target.value.split('\n').map(x => x.trimStart()).filter((x, i, a) => x || i === a.length - 1) })} /></Field>
  )
  return (
    <div className="grid gap-5">
      <Card title="Account and risk">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Your name (for the printed book)"><input className={inp} value={v.name} onChange={e => setV({ ...v, name: e.target.value })} /></Field>
          <Field label="Account size"><input inputMode="decimal" className={inp} value={v.account} onChange={e => setV({ ...v, account: num(e.target.value) ?? 0 })} /></Field>
          <Field label="Currency"><input className={inp} value={v.currency} onChange={e => setV({ ...v, currency: e.target.value.toUpperCase().slice(0, 4) })} /></Field>
          <Field label="Risk per trade (%)"><input inputMode="decimal" className={inp} value={v.riskPct} onChange={e => setV({ ...v, riskPct: num(e.target.value) ?? 1 })} /></Field>
          <Field label="Daily loss limit (R)"><input inputMode="decimal" className={inp} value={v.maxDailyLossR} onChange={e => setV({ ...v, maxDailyLossR: num(e.target.value) ?? 3 })} /></Field>
        </div>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2"><Card title="My setups">{list('setups', 'Setups you trade')}</Card><Card title="My trading rules">{list('rules', 'Rules you check every day')}</Card></div>
      <div className="flex items-center gap-3"><Btn onClick={async () => { await put({ ...v, setups: v.setups.filter(Boolean), rules: v.rules.filter(Boolean) }); setMsg('Saved.') }}>Save my plan</Btn><span className="text-[14px] text-emerald-700">{msg}</span></div>
    </div>
  )
}

// ---------- book & backup ----------
async function saveFile(filename: string, data: string) {
  const c = (window as any).claude ?? (() => { try { return (window.parent as any).claude } catch { return null } })()
  try { const d = c?.use ? await c.use('downloads') : null; if (d) { await d.save({ filename, data }); return 'Download started.' } } catch (e: any) { return 'The download was not saved' + (e?.message ? ` (${e.message})` : '') + '. Copy the text below instead.' }
  return 'Downloads are not available here. Copy the text below and keep it somewhere safe.'
}
function Book({ trades, docs, s }: { trades: Trade[]; docs: Doc[]; s: Settings }) {
  const [msg, setMsg] = useState(''); const [text, setText] = useState(''); const [imp, setImp] = useState('')
  const st = stats(trades)
  const days = docs.filter(d => d.kind === 'day').sort((a, b) => a.date.localeCompare(b.date))
  const local = localCopy(); const info = storeInfo()
  const restore = async (json: string) => {
    try {
      const o = JSON.parse(json); const items: Doc[] = Array.isArray(o) ? o : Object.values(o.entries ?? o)
      let n = 0; for (const d of items) if (d && d.id && d.kind) { await put(d); n++ }
      setMsg(`Restored ${n} entries.`); setImp('')
    } catch { setMsg('That text is not a journal backup.') }
  }
  const pa = (() => { try { return JSON.parse(localStorage.getItem('rig-pa:journal') || '[]') as any[] } catch { return [] } })()
  return (
    <div className="grid gap-5">
      <div className="print:hidden"><Card title="Backup and export" right={<span className="text-[13px] text-[#8a7f6a]">{info.note}</span>}>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={async () => { const d = JSON.stringify({ app: 'RiG Investors journal', saved: new Date().toISOString(), entries: [...all().values()] }, null, 1); setText(d); setMsg(await saveFile(`rig-journal-backup-${today()}.json`, d)) }}>Download backup (JSON)</Btn>
          <Btn kind="ghost" onClick={async () => { const d = toCSV(trades); setText(d); setMsg(await saveFile(`rig-journal-trades-${today()}.csv`, d)) }}>Export trades (CSV for Excel or Sheets)</Btn>
          <Btn kind="ghost" onClick={() => window.print()}>Print the journal book</Btn>
        </div>
        {msg && <p className="mt-3 text-[14px] text-[#2b2418]">{msg}</p>}
        {text && <textarea readOnly className={inp + ' mt-3 h-[140px] w-full py-2 font-mono text-[12px]'} value={text} onFocus={e => e.currentTarget.select()} />}
        <div className="mt-5 grid gap-2">
          <Field label="Restore from a backup" hint="Paste the text of a backup file. Entries with the same id are replaced; nothing else is deleted."><textarea className={inp + ' min-h-[80px] py-2 font-mono text-[12px]'} value={imp} onChange={e => setImp(e.target.value)} /></Field>
          <div className="flex flex-wrap gap-2"><Btn kind="ghost" disabled={!imp.trim()} onClick={() => restore(imp)}>Restore</Btn>
            <label className="inline-flex min-h-[40px] cursor-pointer items-center rounded-lg border border-[#d9d0bd] bg-white px-4 text-[14px] font-semibold">Choose a backup file<input type="file" accept=".json,application/json" className="sr-only" onChange={async e => { const f = e.target.files?.[0]; if (f) restore(await f.text()) }} /></label>
            {info.mode === 'account' && local.size > 0 && <Btn kind="ghost" onClick={async () => { for (const d of local.values()) await put(d); setMsg(`Copied ${local.size} entries from this browser into your account.`) }}>Copy {local.size} entries from this browser to my account</Btn>}
            {pa.length > 0 && <Btn kind="ghost" onClick={async () => { let n = 0; for (const e of pa) { await put({ ...blankTrade(s), id: 'pa-' + e.id, date: String(e.at ?? '').slice(0, 10) || today(), market: e.market || '—', setup: 'Price action', status: e.result ? 'Closed' : 'Planned', reason: [e.read, e.expect].filter(Boolean).join(' · Expect: '), notes: `Imported from the Price Action course journal (${e.kind}). Result ${e.r ?? '–'}R.`, grade: e.kind === 'Mechanical' ? 'A' : 'C', entry: e.result ? 100 : undefined, stop: e.result ? 99 : undefined, exit: e.result ? 100 + (e.r ?? 0) : undefined } as Trade); n++ } setMsg(`Imported ${n} trades from the Price Action course journal. Their prices are placeholders that keep the R result.`) }}>Import {pa.length} trades from the Price Action course</Btn>}
          </div>
        </div>
      </Card></div>

      <div className="hidden print:block">
        <div className="flex min-h-[90vh] flex-col items-center justify-center text-center" style={{ breakAfter: 'page' }}>
          <div className="text-[14px] uppercase tracking-[.3em] text-[#8a7f6a]">RiG Investors</div>
          <div className="mt-4 font-serif text-[48px] font-bold">Trading Journal</div>
          <div className="mt-3 text-[20px]">{s.name || ' '}</div>
          <div className="mt-6 text-[15px] text-[#5b5140]">{trades.length} {trades.length === 1 ? 'trade' : 'trades'} · {days.length} daily {days.length === 1 ? 'page' : 'pages'} · printed {today()}</div>
        </div>
      </div>
      <Card title="Summary">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Stat k="Closed trades" v={st.n} /><Stat k="Win rate" v={st.n ? st.winRate.toFixed(0) + '%' : '–'} /><Stat k="Expectancy" v={fmtR(st.expectancy)} /><Stat k="Total" v={fmtR(st.totalR)} /></div>
        <div className="mt-4"><Curve pts={st.curve} /></div>
      </Card>
      <Card title="My plan"><div className="grid gap-4 text-[14px] sm:grid-cols-2"><div><b>Setups</b><ul className="ml-5 mt-1 list-disc">{s.setups.map(x => <li key={x}>{x}</li>)}</ul></div><div><b>Rules</b><ul className="ml-5 mt-1 list-disc">{s.rules.map(x => <li key={x}>{x}</li>)}</ul></div></div><p className="mt-3 text-[14px]">Account {fmtN(s.account, 0)} {s.currency} · risk {s.riskPct}% per trade · stop for the day at −{s.maxDailyLossR}R</p></Card>
      <Card title="Trade pages">
        {!trades.length ? <p className="text-[14px] text-[#8a7f6a]">No trades yet.</p> : [...trades].sort((a, b) => a.date.localeCompare(b.date)).map(t => { const c = calc(t); return (
          <article key={t.id} className="border-t border-[#efe9db] py-4 first:border-0 print:break-inside-avoid">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-serif text-[18px] font-bold">{t.date} · {t.market} · {t.dir}</h3><span className={cls('font-semibold tabular-nums', c.r > 0 && 'text-emerald-700', c.r < 0 && 'text-red-700')}>{t.status === 'Closed' ? fmtR(c.r) : t.status}</span></div>
            <p className="text-[14px] text-[#5b5140]">{t.setup || 'No setup'} · {t.tf} · entry {t.entry ?? '–'} · stop {t.stop ?? '–'} · target {t.target ?? '–'} · exit {t.exit ?? '–'} · size {t.size ?? '–'}{isFinite(c.rr) ? ` · planned ${c.rr.toFixed(1)}R` : ''}{t.grade ? ` · grade ${t.grade}` : ''}</p>
            {t.reason && <p className="mt-1 text-[14px]"><b>Why:</b> {t.reason}</p>}
            {t.notes && <p className="mt-1 text-[14px]"><b>What happened:</b> {t.notes}</p>}
            {t.lesson && <p className="mt-1 text-[14px]"><b>Lesson:</b> {t.lesson}</p>}
            <p className="mt-1 text-[13px] text-[#8a7f6a]">Before: {t.before || '–'} · After: {t.after || '–'} · Mistakes: {(t.mistakes ?? []).join(', ') || '–'} · Checklist {CHECKS.filter(k => t.checks?.[k]).length}/{CHECKS.length}</p>
            {t.chart && /^https:\/\//.test(t.chart) && <p className="mt-1 text-[13px]"><a className="text-[#0056d2] underline" href={t.chart} target="_blank" rel="noreferrer noopener">Chart</a></p>}
          </article>) })}
      </Card>
      {days.length > 0 && <Card title="Daily pages">{days.map(d => (
        <article key={d.id} className="border-t border-[#efe9db] py-3 text-[14px] first:border-0 print:break-inside-avoid">
          <h3 className="font-serif text-[17px] font-bold">{d.date} · {weekday(d.date)}</h3>
          {(['bias', 'levels', 'news', 'plan', 'went', 'improve', 'review'] as const).filter(k => d[k]).map(k => <p key={k}><b>{({ bias: 'Bias', levels: 'Levels', news: 'News', plan: 'Plan', went: 'Went well', improve: 'Improve', review: 'Notes' })[k]}:</b> {d[k]}</p>)}
        </article>))}</Card>}
    </div>
  )
}

// ---------- app ----------
export default function JournalApp() {
  const docsMap = useStore()
  const info = storeInfo()
  const docs = useMemo(() => [...docsMap.values()], [docsMap])
  const trades = useMemo(() => docs.filter(d => d.kind === 'trade') as Trade[], [docs])
  const s: Settings = { ...DEFAULT_SETTINGS, ...(docsMap.get('settings') as Settings | undefined) }
  const markets = useMemo(() => [...new Set([...trades.map(t => t.market), 'XAUUSD', 'XAGUSD', 'EURUSD', 'USDSEK', 'BTCUSD', 'SPX', 'NDX', 'OMXS30', 'NVDA', 'AAPL', 'MSFT', 'TSLA', 'VOLV-B.ST', 'SAAB-B.ST', 'ERIC-B.ST', 'HDFCBANK.NS'])].filter(Boolean), [trades])
  const parse = () => { const [t, id] = location.hash.replace(/^#/, '').split('/'); return { tab: (TABS.some(x => x[0] === t) ? t : 'overview') as Tab, id: id ? decodeURIComponent(id) : undefined } }
  const [r, setR] = useState(parse)
  useEffect(() => { const f = () => setR(parse()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const go = (tab: Tab, id?: string) => {
    const h = tab + (id ? '/' + encodeURIComponent(id) : '')
    // inside the site, change the site's address (#jr-...) so the browser's Back button steps back through the journal
    let site: Window | null = null
    try { const w = window.parent; if (w !== window && w.document.getElementById('journal')) site = w } catch { /* not embedded */ }
    if (site) site.location.hash = 'jr-' + h; else location.hash = h
    scrollTo(0, 0)
  }
  return (
    <div className="min-h-full bg-[#f7f3ea] text-[#2b2418]">
      <header className="sticky top-0 z-20 border-b border-[#e6dfcf] bg-[#f7f3ea]/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-3 px-4 pt-3 sm:px-6">
          <BackToSite section="journal" />
          <div className="font-serif text-[22px] font-bold tracking-tight">Trading Journal</div>
          <span className={cls('rounded-full px-3 py-0.5 text-[12px] font-semibold', info.mode === 'account' ? 'bg-emerald-100 text-emerald-800' : info.mode === 'browser' ? 'bg-amber-100 text-amber-900' : 'bg-white text-[#8a7f6a]')} title={info.note}>{info.mode === 'account' ? 'Saved to your account · private' : info.mode === 'browser' ? 'Saved in this browser only' : 'Opening your journal…'}</span>
        </div>
        <nav className="mx-auto flex max-w-[1180px] gap-1 overflow-x-auto px-4 sm:px-6" aria-label="Journal sections">
          {TABS.map(([k, l]) => <button key={k} onClick={() => go(k)} aria-current={r.tab === k ? 'page' : undefined} className={cls('min-h-[44px] shrink-0 whitespace-nowrap border-b-[3px] px-3 text-[15px] font-semibold', r.tab === k ? 'border-[#0056d2] text-[#2b2418]' : 'border-transparent text-[#8a7f6a] hover:text-[#2b2418]')}>{l}</button>)}
        </nav>
      </header>
      <main className="mx-auto max-w-[1180px] px-4 py-6 sm:px-6">
        {info.mode === 'browser' && r.tab !== 'book' && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-[14px] text-amber-900 print:hidden">{info.note} <button className="font-semibold underline" onClick={() => go('book')}>Backup</button></p>}
        {r.tab === 'overview' && <Overview trades={trades} s={s} go={go} />}
        {r.tab === 'log' && <Log trades={trades} s={s} markets={markets} sel={r.id} go={go} />}
        {r.tab === 'days' && <Days docs={docs} trades={trades} s={s} sel={r.id} go={go} />}
        {r.tab === 'weeks' && <Weeks docs={docs} trades={trades} sel={r.id} go={go} />}
        {r.tab === 'plan' && <Plan s={s} />}
        {r.tab === 'book' && <Book trades={trades} docs={docs} s={s} />}
        <p className="mt-10 text-[12px] text-[#8a7f6a] print:hidden">Your journal is private to you. Education only, not financial advice.</p>
      </main>
    </div>
  )
}
