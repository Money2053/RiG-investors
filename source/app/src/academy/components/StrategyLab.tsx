import { useEffect, useMemo, useRef, useState } from 'react'
import { createChart, LineSeries, ColorType, type Time } from 'lightweight-charts'
import type { Candle, Timeframe } from '../../types'
import { sheet } from '../../data/provider'
import { backtest, DEFAULT_RULES, type Rules, type Result, type Trade } from '../lib/backtest'
import { useReal, toCandles, fmtDate } from '../lib/real'
import MiniChart, { UP, DOWN, BLUE } from './MiniChart'
import { updateProgress } from './Learn'
import { Panel } from './Exercises'

const pct = (v: number, d = 1) => `${v >= 0 ? '+' : ''}${v.toFixed(d)}%`

function EquityChart({ pts, candles }: { pts: { i: number; v: number }[]; candles: Candle[] }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const ch = createChart(box.current!, { autoSize: true, layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#6b7280', fontFamily: 'Inter, system-ui, sans-serif' }, grid: { vertLines: { visible: false }, horzLines: { color: '#f1f3f5' } }, rightPriceScale: { borderVisible: false }, timeScale: { borderVisible: false }, handleScroll: false, handleScale: false })
    const s = ch.addSeries(LineSeries, { color: BLUE, lineWidth: 2, priceLineVisible: false })
    let last = -Infinity
    const rows = pts.map(p => { let t = candles[Math.min(p.i, candles.length - 1)].time; if (t <= last) t = last + 1; last = t; return { time: t as Time, value: p.v } })
    s.setData(rows); ch.timeScale().fitContent()
    return () => ch.remove()
  }, [pts, candles])
  return <div ref={box} className="h-[220px] w-full" role="img" aria-label="Equity curve" />
}

export default function StrategyLab() {
  const real = useReal()
  const [sym, setSym] = useState('VOLV-B.ST')
  const [tf, setTf] = useState<Timeframe>('1D')
  const [R, setR] = useState<Rules>(DEFAULT_RULES)
  const [period, setPeriod] = useState<'all' | 'first' | 'second'>('all')
  const [candles, setCandles] = useState<Candle[]>([])
  const [res, setRes] = useState<Result | null>(null)
  const [sel, setSel] = useState<Trade | null>(null)
  const [batch, setBatch] = useState<{ s: string; n: string; t: number; w: number; e: number; pf: number; net: number }[] | null>(null)
  const others = real ? sheet.markets : []
  const isReal = !!real?.stocks.some(s => s.s === sym) || others.some(s => s.s === sym)

  useEffect(() => {
    if (!real) return
    let alive = true
    const st = real.stocks.find(s => s.s === sym) ?? sheet.markets.find(s => s.s === sym)
    if (st && alive) { setTf('1D'); setCandles(toCandles(st)) }
    setRes(null); setSel(null)
    return () => { alive = false }
  }, [sym, tf, real])

  const range = () => { const n = candles.length; return period === 'first' ? [0, Math.floor(n / 2)] : period === 'second' ? [Math.floor(n / 2), n - 1] : [0, n - 1] }
  const run = () => {
    const [a, b] = range(); const r = backtest(candles, R, a, b); setRes(r); setSel(null)
    updateProgress(p => ({ ...p, tests: [...p.tests.slice(-19), { at: new Date().toLocaleString('en-GB'), summary: `${sym} ${tf} ${period}: ${r.stats.total} trades, win ${(r.stats.winRate * 100).toFixed(0)}%, expectancy ${r.stats.expectancy.toFixed(2)}R, PF ${Number.isFinite(r.stats.pf) ? r.stats.pf.toFixed(2) : '∞'}, max DD ${r.stats.maxDD.toFixed(1)}%` }] }))
  }
  const runAll = () => {
    if (!real) return
    const rows = real.stocks.map(st => { const d = toCandles(st); const r = backtest(d, R, 0, d.length - 1); return { s: st.s, n: st.n, t: r.stats.total, w: r.stats.winRate, e: r.stats.expectancy, pf: r.stats.pf, net: r.stats.netPct } })
    setBatch(rows)
  }
  const set = <K extends keyof Rules>(k: K, v: Rules[K]) => setR(r => ({ ...r, [k]: v }))
  const sel2 = (label: string, k: keyof Rules, opts: [string, string][]) => (
    <label className="grid gap-1 text-[14px] font-semibold text-gray-700">{label}
      <select className="min-h-[44px] rounded-xl border border-gray-300 bg-white px-3 text-[15px] font-normal" value={String(R[k])} onChange={e => set(k, e.target.value as any)}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    </label>
  )
  const num = (label: string, k: keyof Rules, step = 0.1, min = 0) => (
    <label className="grid gap-1 text-[14px] font-semibold text-gray-700">{label}
      <input type="number" step={step} min={min} className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-[16px] font-normal" value={R[k] as number} onChange={e => set(k, Number(e.target.value) as any)} />
    </label>
  )
  const s = res?.stats
  const [a, b] = candles.length ? range() : [0, 0]

  const tradeView = useMemo(() => {
    if (!sel) return null
    const from = Math.max(0, sel.entryI - 40), to = Math.min(candles.length - 1, sel.exitI + 10)
    const d = candles.slice(from, to + 1), o = from
    return { d, ann: { segments: [{ from: sel.entryI - o, to: sel.exitI - o, price: sel.stop, text: 'Stop', color: DOWN, dashed: false, below: true }, { from: sel.entryI - o, to: sel.exitI - o, price: sel.target, text: 'Target', color: UP, dashed: false }, { from: sel.entryI - o, to: sel.exitI - o, price: sel.entry, text: 'Entry', color: BLUE }], pins: [{ i: sel.signal - o, price: sel.dir === 1 ? candles[sel.signal].low * 0.995 : candles[sel.signal].high * 1.005, color: BLUE, shape: 'ring' as const, text: 'Signal' }, { i: sel.exitI - o, price: sel.exit, color: sel.pnl > 0 ? UP : DOWN, shape: 'dot' as const, text: sel.reason }] } }
  }, [sel, candles])

  return (
    <Panel title="Strategy testing workspace" note="Define the rules, pick an instrument, timeframe and period, then run the simulation. Signals use only information available at that bar; entries fill at the next bar's open; if a bar hits both stop and target, the stop is counted first.">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-[14px] font-semibold text-gray-700">Instrument
            <select className="min-h-[44px] rounded-xl border border-gray-300 bg-white px-3 text-[15px] font-normal" value={sym} onChange={e => setSym(e.target.value)}>
              <optgroup label="Stocks (real daily data)">{(real?.stocks ?? []).map(s => <option key={s.s} value={s.s}>{s.s} · {s.n}</option>)}</optgroup>
              {others.length > 0 && <optgroup label="Forex, crypto, indices and metals (real daily closes)">{others.map(s => <option key={s.s} value={s.s}>{s.s} · {s.n}</option>)}</optgroup>}
            </select>
          </label>
          <label className="grid gap-1 text-[14px] font-semibold text-gray-700">Timeframe
            <select className="min-h-[44px] rounded-xl border border-gray-300 bg-white px-3 text-[15px] font-normal" value={tf} onChange={e => setTf(e.target.value as Timeframe)} disabled>
              {['1D'].map(t => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-[14px] font-semibold text-gray-700 sm:col-span-2">Testing period
            <select className="min-h-[44px] rounded-xl border border-gray-300 bg-white px-3 text-[15px] font-normal" value={period} onChange={e => setPeriod(e.target.value as any)}>
              <option value="all">Full history</option><option value="first">First half (build / in-sample)</option><option value="second">Second half (test / out-of-sample)</option>
            </select>
            {candles.length > 0 && <span className="text-[13px] font-normal text-gray-500">{fmtDate(candles[a].time)} to {fmtDate(candles[b].time)} · {b - a + 1} bars{' of real data'}</span>}
          </label>
          {sel2('Direction', 'direction', [['long', 'Long only'], ['short', 'Short only'], ['both', 'Both']])}
          {num('Swing length (bars each side)', 'swingLen', 1, 2)}
          {sel2('Market condition', 'trend', [['structure', 'Structure bullish (last break up)'], ['hhhl', 'Last two swings HH and HL'], ['none', 'No trend filter']])}
          <label className="flex min-h-[44px] items-center gap-2 self-end text-[14px] font-semibold text-gray-700"><input type="checkbox" className="h-5 w-5 accent-blue-600" checked={R.pullback} onChange={e => set('pullback', e.target.checked)} />Wait for a pullback to the last swing low</label>
          {R.pullback && num('Pullback zone (ATR above the swing low)', 'pullbackAtr', 0.25, 0.25)}
          {sel2('Confirmation candle', 'confirm', [['breakHigh', 'Close above previous high'], ['engulfing', 'Bullish engulfing'], ['rejection', 'Rejection (long lower wick)'], ['none', 'None']])}
          {sel2('Stop loss', 'stop', [['swing', 'Below the swing low'], ['atr', 'ATR multiple'], ['percent', 'Fixed %']])}
          {R.stop === 'swing' ? num('Stop buffer (ATR)', 'stopBuffer', 0.05) : R.stop === 'atr' ? num('Stop distance (ATR)', 'stopAtr', 0.25, 0.25) : num('Stop distance (%)', 'stopPct', 0.5, 0.5)}
          {num('Take profit (R multiple)', 'targetR', 0.5, 0.5)}
          {num('Maximum holding (bars)', 'maxBars', 1, 1)}
          <label className="flex min-h-[44px] items-center gap-2 text-[14px] font-semibold text-gray-700"><input type="checkbox" className="h-5 w-5 accent-blue-600" checked={R.exitOnChoch} onChange={e => set('exitOnChoch', e.target.checked)} />Exit on a CHoCH against the trade</label>
          {num('Risk per trade (% of equity)', 'riskPct', 0.25, 0.1)}
          {num('Costs per side (%)', 'costPct', 0.01)}
          {num('Slippage per side (%)', 'slipPct', 0.01)}
          <p className="text-[13px] text-gray-500 sm:col-span-2">Short trades mirror every rule (pullback to the last swing high, bearish confirmation, stop above).</p>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button className="min-h-[44px] rounded-full bg-blue-600 px-6 font-semibold text-white disabled:opacity-40" disabled={!candles.length} onClick={run}>Run simulation</button>
            <button className="min-h-[44px] rounded-full border border-gray-300 px-5 font-semibold disabled:opacity-40" disabled={!real} onClick={runAll}>Test on all {real?.stocks.length ?? ''} real stocks</button>
            <button className="min-h-[44px] rounded-full border border-gray-300 px-5 font-semibold" onClick={() => setR(DEFAULT_RULES)}>Reset rules</button>
          </div>
        </div>
        <div>
          {!s && <div className="grid h-full min-h-[200px] place-items-center rounded-2xl border border-dashed border-gray-300 p-6 text-center text-gray-500">Results appear here after you run the simulation.</div>}
          {s && (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {[['Total trades', s.total], ['Winning', s.wins], ['Losing', s.losses], ['Win rate', (s.winRate * 100).toFixed(0) + '%'], ['Net P/L', pct(s.netPct)], ['Profit factor', Number.isFinite(s.pf) ? s.pf.toFixed(2) : '∞'], ['Max drawdown', '−' + s.maxDD.toFixed(1) + '%'], ['Planned reward:risk', '1 : ' + s.avgRR.toFixed(1)], ['Expectancy', (s.expectancy >= 0 ? '+' : '') + s.expectancy.toFixed(2) + 'R']].map(([l, v]) => (
                  <div key={l as string} className="rounded-2xl bg-white p-3"><div className="text-[13px] text-gray-500">{l}</div><div className="text-[22px] font-bold tracking-tight text-gray-900">{v}</div></div>
                ))}
              </div>
              {s.total < 30 && <p className="mt-2 rounded-xl bg-amber-50 p-3 text-[14px] text-amber-900">Only {s.total} trades. That is too few to judge the rules: test on more instruments or use "Test on all real stocks".</p>}
              <div className="mt-3 rounded-2xl bg-white p-3"><div className="mb-1 text-[13px] font-semibold text-gray-600">Equity curve</div><EquityChart pts={res!.equity} candles={candles} /></div>
            </>
          )}
        </div>
      </div>

      {res && res.trades.length > 0 && (
        <div className="mt-5">
          <h4 className="mb-2 text-[18px] font-bold">Trade-by-trade analysis</h4>
          <div className="max-h-[320px] overflow-auto rounded-2xl bg-white">
            <table className="w-full min-w-[760px] text-left text-[14px]">
              <thead className="sticky top-0 bg-white text-gray-500"><tr>{['#', 'Side', 'Entry date', 'Entry', 'Stop', 'Target', 'Exit date', 'Exit', 'Reason', 'Bars', 'Result'].map(h => <th key={h} className="border-b px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
              <tbody>{res.trades.map(t => (
                <tr key={t.n} onClick={() => setSel(t)} className={`cursor-pointer border-b border-gray-100 ${sel?.n === t.n ? 'bg-blue-50' : 'hover:bg-gray-50'}`}>
                  <td className="px-3 py-1.5">{t.n}</td><td className={`px-3 ${t.dir === 1 ? 'text-emerald-700' : 'text-red-700'}`}>{t.dir === 1 ? 'Long' : 'Short'}</td>
                  <td className="px-3">{fmtDate(candles[t.entryI].time)}</td><td className="px-3 tabular-nums">{t.entry.toFixed(2)}</td><td className="px-3 tabular-nums">{t.stop.toFixed(2)}</td><td className="px-3 tabular-nums">{t.target.toFixed(2)}</td>
                  <td className="px-3">{fmtDate(candles[t.exitI].time)}</td><td className="px-3 tabular-nums">{t.exit.toFixed(2)}</td><td className="px-3">{t.reason}</td><td className="px-3">{t.bars}</td>
                  <td className={`px-3 font-semibold tabular-nums ${t.r >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{t.r >= 0 ? '+' : ''}{t.r.toFixed(2)}R</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <p className="mt-1 text-[13px] text-gray-500">Click a trade to see it on the chart.</p>
          {tradeView && <div className="mt-3 rounded-2xl bg-white p-3"><MiniChart candles={tradeView.d} ann={tradeView.ann} height={300} title={`Trade ${sel!.n}: ${sel!.dir === 1 ? 'long' : 'short'}, ${sel!.reason.toLowerCase()}, ${sel!.r >= 0 ? '+' : ''}${sel!.r.toFixed(2)}R`} /></div>}
        </div>
      )}

      {batch && (
        <div className="mt-5">
          <h4 className="mb-1 text-[18px] font-bold">Same rules on all real stocks (full history)</h4>
          {(() => { const T = batch.reduce((a, r) => a + r.t, 0); const E = T ? batch.reduce((a, r) => a + r.e * r.t, 0) / T : 0; const pos = batch.filter(r => r.t > 0 && r.e > 0).length, withT = batch.filter(r => r.t > 0).length; return <p className="mb-2 text-[15px] text-gray-700"><b>{T}</b> trades in total, average expectancy <b>{E >= 0 ? '+' : ''}{E.toFixed(2)}R</b> per trade; positive on <b>{pos}</b> of {withT} stocks that traded. These are today's popular stocks, so results carry survivorship bias: they are not a random sample.</p> })()}
          <div className="max-h-[300px] overflow-auto rounded-2xl bg-white">
            <table className="w-full min-w-[620px] text-left text-[14px]"><thead className="sticky top-0 bg-white text-gray-500"><tr>{['Stock', 'Trades', 'Win rate', 'Expectancy', 'Profit factor', 'Net'].map(h => <th key={h} className="border-b px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
              <tbody>{[...batch].sort((x, y) => y.e - x.e).map(r => <tr key={r.s} className="cursor-pointer border-b border-gray-100 hover:bg-gray-50" onClick={() => setSym(r.s)}><td className="px-3 py-1.5 font-semibold">{r.s} <span className="font-normal text-gray-500">{r.n}</span></td><td className="px-3">{r.t}</td><td className="px-3">{r.t ? (r.w * 100).toFixed(0) + '%' : '–'}</td><td className={`px-3 ${r.e >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{r.t ? r.e.toFixed(2) + 'R' : '–'}</td><td className="px-3">{r.t ? (Number.isFinite(r.pf) ? r.pf.toFixed(2) : '∞') : '–'}</td><td className={`px-3 ${r.net >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{pct(r.net)}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
    </Panel>
  )
}
