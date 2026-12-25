import { useMemo, useState } from 'react'
import type { RiskPlan, SymbolInfo, Trade } from '../types'
import { findSymbol } from '../data/symbols'
import { fmt, uid } from '../lib/storage'
import { Field, Stat } from './ui'
import Scanner from './Scanner'

type Tab = 'scanner' | 'journal' | 'history' | 'risk' | 'stats'
interface Props {
  info: SymbolInfo; price: number; atr: number | null
  trades: Trade[]; setTrades: (t: Trade[]) => void
  plan: RiskPlan; setPlan: (p: RiskPlan) => void
  onPick: (s: string) => void; ready: boolean
}

export const rMultiple = (t: Trade) => {
  if (t.exit == null) return null
  const risk = Math.abs(t.entry - t.stop); if (!risk) return 0
  return (t.side === 'long' ? t.exit - t.entry : t.entry - t.exit) / risk
}
const pnl = (t: Trade) => (t.exit == null ? null : (t.side === 'long' ? t.exit - t.entry : t.entry - t.exit) * t.size * findSymbol(t.symbol).pointValue)
const nowStr = () => { const d = new Date(); const z = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}` }

export default function BottomPanel(p: Props) {
  const [tab, setTab] = useState<Tab>('scanner')
  const tabs: [Tab, string][] = [['scanner', 'Market scanner'], ['journal', 'Trading journal'], ['history', `Trade history (${p.trades.filter(t => t.exit != null).length})`], ['risk', 'Risk and position size'], ['stats', 'Performance']]
  return (
    <section className="flex h-full flex-col border-t border-line bg-panel">
      <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-2 py-1" role="tablist">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`min-h-[30px] whitespace-nowrap rounded-md px-3 text-[13px] font-medium ${tab === k ? 'bg-panel2 text-txt' : 'text-mute hover:text-txt'}`}>{l}</button>
        ))}
      </div>
      <div className="flex-1 overflow-auto p-3">
        {tab === 'scanner' && (p.ready ? <Scanner onPick={p.onPick} /> : <p className="text-mute">Loading…</p>)}
        {tab === 'journal' && <Journal {...p} />}
        {tab === 'history' && <History {...p} />}
        {tab === 'risk' && <Risk {...p} onLogged={() => setTab('journal')} />}
        {tab === 'stats' && <Stats trades={p.trades} />}
      </div>
    </section>
  )
}

function Journal({ info, price, trades, setTrades }: Props) {
  const blank = () => ({ symbol: info.symbol, side: 'long' as const, entry: String(price), stop: '', target: '', size: '1', setup: '', notes: '', followed: true })
  const [f, setF] = useState(blank)
  const open = trades.filter(t => t.exit == null)
  const add = () => {
    const entry = Number(f.entry), stop = Number(f.stop), target = Number(f.target), size = Number(f.size)
    if (!(entry > 0 && stop > 0 && size > 0)) return
    setTrades([{ id: uid(), symbol: f.symbol.toUpperCase(), side: f.side, entry, stop, target: target || 0, size, setup: f.setup, notes: f.notes, followed: f.followed, opened: nowStr() }, ...trades])
    setF(blank())
  }
  const close = (t: Trade, exit: number) => setTrades(trades.map(x => (x.id === t.id ? { ...x, exit, closed: nowStr() } : x)))
  const valid = Number(f.entry) > 0 && Number(f.stop) > 0 && Number(f.size) > 0
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <form className="grid grid-cols-2 gap-2 sm:grid-cols-4" onSubmit={e => { e.preventDefault(); add() }}>
        <Field label="Symbol"><input value={f.symbol} onChange={e => setF({ ...f, symbol: e.target.value })} /></Field>
        <Field label="Side"><select value={f.side} onChange={e => setF({ ...f, side: e.target.value as any })}><option value="long">Long</option><option value="short">Short</option></select></Field>
        <Field label="Entry"><input type="number" step="any" value={f.entry} onChange={e => setF({ ...f, entry: e.target.value })} /></Field>
        <Field label="Stop"><input type="number" step="any" value={f.stop} onChange={e => setF({ ...f, stop: e.target.value })} /></Field>
        <Field label="Target"><input type="number" step="any" value={f.target} onChange={e => setF({ ...f, target: e.target.value })} /></Field>
        <Field label={`Size (${findSymbol(f.symbol).unit})`}><input type="number" step="any" value={f.size} onChange={e => setF({ ...f, size: e.target.value })} /></Field>
        <Field label="Setup"><input value={f.setup} onChange={e => setF({ ...f, setup: e.target.value })} placeholder="e.g. HL + BOS" /></Field>
        <label className="flex items-end gap-2 pb-1.5 text-[12px] text-mute"><input type="checkbox" checked={f.followed} onChange={e => setF({ ...f, followed: e.target.checked })} />Followed my rules</label>
        <Field label="Notes"><textarea rows={1} value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} /></Field>
        <div className="col-span-2 flex items-end gap-2 sm:col-span-3">
          <button disabled={!valid} className="min-h-[32px] rounded-md bg-accent px-4 font-semibold text-white disabled:opacity-40">Log trade</button>
          <span className="text-[12px] text-mute">Entry, stop and size are required.</span>
        </div>
      </form>
      <div>
        <div className="mb-1 text-[12px] font-semibold text-mute">Open trades ({open.length})</div>
        {!open.length && <p className="text-mute">No open trades. Log one on the left, or from the risk calculator.</p>}
        <ul className="grid gap-1">
          {open.map(t => <OpenRow key={t.id} t={t} price={t.symbol === info.symbol ? price : undefined} onClose={x => close(t, x)} onDelete={() => setTrades(trades.filter(x => x.id !== t.id))} />)}
        </ul>
      </div>
    </div>
  )
}

function OpenRow({ t, price, onClose, onDelete }: { t: Trade; price?: number; onClose: (x: number) => void; onDelete: () => void }) {
  const [x, setX] = useState('')
  const d = findSymbol(t.symbol).decimals
  return (
    <li className="flex flex-wrap items-center gap-2 rounded bg-panel2 px-2 py-1.5">
      <span className={`font-semibold ${t.side === 'long' ? 'text-up' : 'text-down'}`}>{t.side === 'long' ? 'Long' : 'Short'}</span>
      <span className="font-semibold">{t.symbol}</span>
      <span className="text-mute">@ {fmt(t.entry, d)} · SL {fmt(t.stop, d)}{t.target ? ` · TP ${fmt(t.target, d)}` : ''}</span>
      <span className="ml-auto flex items-center gap-1">
        <input type="number" step="any" value={x} onChange={e => setX(e.target.value)} placeholder="Exit" className="w-[90px]" aria-label="Exit price" />
        <button className="rounded border border-line px-2 py-1 hover:border-accent" onClick={() => Number(x) > 0 && onClose(Number(x))}>Close</button>
        {price != null && <button className="rounded border border-line px-2 py-1 hover:border-accent" onClick={() => onClose(price)}>Close at {fmt(price, d)}</button>}
        <button className="px-1 text-mute hover:text-down" onClick={onDelete} aria-label="Delete trade">×</button>
      </span>
    </li>
  )
}

function History({ trades, setTrades }: Props) {
  const closed = trades.filter(t => t.exit != null)
  if (!closed.length) return <p className="text-mute">No closed trades yet. Close an open trade in the journal and it appears here.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left">
        <thead className="text-[12px] text-mute"><tr>{['Closed', 'Symbol', 'Side', 'Entry', 'Stop', 'Exit', 'Size', 'Result', 'P/L', 'Rules', 'Setup / notes', ''].map(h => <th key={h} className="border-b border-line px-2 py-1.5 font-medium">{h}</th>)}</tr></thead>
        <tbody>
          {closed.map(t => {
            const r = rMultiple(t)!, pl = pnl(t)!, info = findSymbol(t.symbol)
            return (
              <tr key={t.id} className="border-b border-line/60">
                <td className="px-2 py-1.5 text-mute">{t.closed}</td><td className="px-2 font-semibold">{t.symbol}</td>
                <td className={`px-2 ${t.side === 'long' ? 'text-up' : 'text-down'}`}>{t.side}</td>
                <td className="px-2 tabular-nums">{fmt(t.entry, info.decimals)}</td><td className="px-2 tabular-nums">{fmt(t.stop, info.decimals)}</td><td className="px-2 tabular-nums">{fmt(t.exit!, info.decimals)}</td>
                <td className="px-2 tabular-nums">{t.size}</td>
                <td className={`px-2 font-semibold tabular-nums ${r >= 0 ? 'text-up' : 'text-down'}`}>{r >= 0 ? '+' : ''}{r.toFixed(2)}R</td>
                <td className={`px-2 tabular-nums ${pl >= 0 ? 'text-up' : 'text-down'}`}>{fmt(pl)} {info.currency}</td>
                <td className="px-2">{t.followed ? 'Followed' : <span className="text-warn">Broken</span>}</td>
                <td className="px-2 text-mute">{[t.setup, t.notes].filter(Boolean).join(' · ')}</td>
                <td className="px-2"><button className="text-mute hover:text-down" onClick={() => setTrades(trades.filter(x => x.id !== t.id))} aria-label="Delete trade">×</button></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Risk({ info, price, atr, plan, setPlan, trades, setTrades, onLogged }: Props & { onLogged: () => void }) {
  const [rr, setRr] = useState(2)
  const set = (k: keyof RiskPlan, v: any) => setPlan({ ...plan, [k]: v })
  const risk = Math.abs(plan.entry - plan.stop)
  const money = plan.account * plan.riskPct / 100
  const units = risk > 0 ? money / (risk * info.pointValue) : 0
  const reward = Math.abs(plan.target - plan.entry)
  const wrongSide = plan.side === 'long' ? plan.stop >= plan.entry || (plan.target > 0 && plan.target <= plan.entry) : plan.stop <= plan.entry || (plan.target > 0 && plan.target >= plan.entry)
  const atrStop = () => { if (!atr) return; const st = plan.side === 'long' ? price - 1.5 * atr : price + 1.5 * atr; const r = Math.abs(price - st); setPlan({ ...plan, entry: price, stop: +st.toFixed(info.decimals), target: +(plan.side === 'long' ? price + rr * r : price - rr * r).toFixed(info.decimals) }) }
  const fromRR = () => { if (!risk) return; set('target', +(plan.side === 'long' ? plan.entry + rr * risk : plan.entry - rr * risk).toFixed(info.decimals)) }
  const log = () => {
    if (!(units > 0) || wrongSide) return
    setTrades([{ id: uid(), symbol: info.symbol, side: plan.side, entry: plan.entry, stop: plan.stop, target: plan.target, size: +units.toFixed(4), setup: 'From risk calculator', notes: '', followed: true, opened: nowStr() }, ...trades])
    onLogged()
  }
  const num = (k: keyof RiskPlan) => <input type="number" step="any" value={plan[k] as number} onChange={e => set(k, Number(e.target.value))} />
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Field label={`Account (${info.currency})`}>{num('account')}</Field>
        <Field label="Risk per trade (%)">{num('riskPct')}</Field>
        <Field label="Side"><select value={plan.side} onChange={e => set('side', e.target.value)}><option value="long">Long</option><option value="short">Short</option></select></Field>
        <Field label="Reward : risk target"><input type="number" step="0.5" min={0.5} value={rr} onChange={e => setRr(Number(e.target.value))} /></Field>
        <Field label="Entry">{num('entry')}</Field>
        <Field label="Stop loss">{num('stop')}</Field>
        <Field label="Take profit">{num('target')}</Field>
        <div className="flex items-end"><label className="flex items-center gap-2 pb-1.5 text-[12px] text-mute"><input type="checkbox" checked={plan.show} onChange={e => set('show', e.target.checked)} />Show on chart</label></div>
        <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-4">
          <button className="rounded-md border border-line px-3 py-1.5 hover:border-accent" onClick={() => set('entry', price)}>Entry = current price</button>
          <button className="rounded-md border border-line px-3 py-1.5 hover:border-accent disabled:opacity-40" disabled={!atr} onClick={atrStop}>Stop = 1.5 × ATR, target = {rr}R</button>
          <button className="rounded-md border border-line px-3 py-1.5 hover:border-accent disabled:opacity-40" disabled={!risk} onClick={fromRR}>Target from {rr}R</button>
          <button className="rounded-md bg-accent px-3 py-1.5 font-semibold text-white disabled:opacity-40" disabled={!(units > 0) || wrongSide} onClick={log}>Log to journal</button>
        </div>
      </div>
      <div>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Money at risk" value={`${fmt(money)} ${info.currency}`} />
          <Stat label={`Position size (${info.unit})`} value={units > 0 ? fmt(units, units < 10 ? 3 : 1) : '–'} />
          <Stat label="Stop distance" value={risk ? `${fmt(risk, info.decimals)} (${(risk / plan.entry * 100).toFixed(2)}%)` : '–'} />
          <Stat label="Reward : risk" value={risk && plan.target ? `1 : ${(reward / risk).toFixed(2)}` : '–'} tone={risk && plan.target ? (reward / risk >= 2 ? 'up' : reward / risk < 1 ? 'down' : undefined) : undefined} />
          <Stat label="Profit at target" value={plan.target && units ? `${fmt(reward * units * info.pointValue)} ${info.currency}` : '–'} tone="up" />
          <Stat label="Position value" value={units ? `${fmt(plan.entry * units * info.pointValue)} ${info.currency}` : '–'} />
        </div>
        {wrongSide && <p className="mt-2 text-[12px] text-down">For a {plan.side}, the stop must be {plan.side === 'long' ? 'below' : 'above'} the entry and the target {plan.side === 'long' ? 'above' : 'below'} it.</p>}
        <p className="mt-2 text-[11px] text-mute">1 {info.unit} = {info.pointValue.toLocaleString('en-US')} {info.currency} per 1.0 price move. Check your broker's contract size before trading.</p>
      </div>
    </div>
  )
}

function Stats({ trades }: { trades: Trade[] }) {
  const s = useMemo(() => {
    const closed = trades.filter(t => t.exit != null).slice().reverse()
    const rs = closed.map(t => rMultiple(t) as number)
    const wins = rs.filter(r => r > 0), losses = rs.filter(r => r <= 0)
    const total = rs.reduce((a, b) => a + b, 0)
    const gw = wins.reduce((a, b) => a + b, 0), gl = -losses.reduce((a, b) => a + b, 0)
    let eq = 0, peak = 0, dd = 0; const curve = [0]
    for (const r of rs) { eq += r; peak = Math.max(peak, eq); dd = Math.max(dd, peak - eq); curve.push(eq) }
    const fol = closed.filter(t => t.followed).map(t => rMultiple(t) as number), brk = closed.filter(t => !t.followed).map(t => rMultiple(t) as number)
    return { n: rs.length, win: rs.length ? wins.length / rs.length : 0, exp: rs.length ? total / rs.length : 0, pf: gl ? gw / gl : gw ? Infinity : 0, total, dd, curve,
      avgW: wins.length ? gw / wins.length : 0, avgL: losses.length ? gl / losses.length : 0,
      fol: fol.reduce((a, b) => a + b, 0), brk: brk.reduce((a, b) => a + b, 0), adh: closed.length ? fol.length / closed.length : 0 }
  }, [trades])
  if (!s.n) return <p className="text-mute">Statistics appear once you have closed trades in the journal.</p>
  const W = 420, H = 120, mn = Math.min(0, ...s.curve), mx = Math.max(0.1, ...s.curve)
  const pts = s.curve.map((v, i) => `${(i / Math.max(1, s.curve.length - 1)) * W},${H - ((v - mn) / (mx - mn)) * H}`).join(' ')
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Closed trades" value={s.n} />
        <Stat label="Win rate" value={(s.win * 100).toFixed(0) + '%'} />
        <Stat label="Expectancy" value={`${s.exp >= 0 ? '+' : ''}${s.exp.toFixed(2)}R`} tone={s.exp >= 0 ? 'up' : 'down'} />
        <Stat label="Profit factor" value={Number.isFinite(s.pf) ? s.pf.toFixed(2) : '∞'} />
        <Stat label="Total" value={`${s.total >= 0 ? '+' : ''}${s.total.toFixed(2)}R`} tone={s.total >= 0 ? 'up' : 'down'} />
        <Stat label="Max drawdown" value={`${s.dd.toFixed(2)}R`} tone="down" />
        <Stat label="Average win / loss" value={`+${s.avgW.toFixed(2)} / −${s.avgL.toFixed(2)}R`} />
        <Stat label="Rule adherence" value={(s.adh * 100).toFixed(0) + '%'} tone={s.adh >= 0.9 ? 'up' : 'down'} />
        <Stat label="Rules followed" value={`${s.fol >= 0 ? '+' : ''}${s.fol.toFixed(2)}R`} tone={s.fol >= 0 ? 'up' : 'down'} />
        <Stat label="Rules broken" value={`${s.brk >= 0 ? '+' : ''}${s.brk.toFixed(2)}R`} tone={s.brk >= 0 ? 'up' : 'down'} />
      </div>
      <div className="rounded-lg bg-panel2 p-3">
        <div className="mb-1 text-[12px] text-mute">Equity curve (R), oldest to newest</div>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-[120px] w-full" preserveAspectRatio="none" role="img" aria-label="Equity curve in R">
          <line x1="0" x2={W} y1={H - ((0 - mn) / (mx - mn)) * H} y2={H - ((0 - mn) / (mx - mn)) * H} stroke="#232a36" />
          <polyline points={pts} fill="none" stroke="#2962ff" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    </div>
  )
}
