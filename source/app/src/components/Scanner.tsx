import { useMemo, useState } from 'react'
import { sheet } from '../data/provider'
import { findSymbol } from '../data/symbols'
import { rsi, sma } from '../lib/indicators'
import { analyse } from '../lib/structure'
import { fmt } from '../lib/storage'

interface Row { s: string; n: string; m: string; cur: string; last: number; d1: number; m1: number; m3: number; rsi: number | null; trend: string; ev: string; pos: number; s20: number | null; s50: number | null; s200: number | null }
type Key = keyof Row
type Side = 'any' | 'above' | 'below'
const RSI_ZONES: [string, string, number, number][] = [['any', 'Any RSI', -1, 101], ['lt30', 'Below 30', -1, 30], ['30-50', '30–50', 30, 50], ['50-70', '50–70', 50, 70], ['gt70', 'Above 70', 70, 101], ['custom', 'Custom range', -1, 101]]
const load = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem('chartogram-v2:scan-' + k); return v ? JSON.parse(v) : d } catch { return d } }
const save = (k: string, v: unknown) => { try { localStorage.setItem('chartogram-v2:scan-' + k, JSON.stringify(v)) } catch { /* ignore */ } }

export default function Scanner({ onPick }: { onPick: (s: string) => void }) {
  const [market, setMarket] = useState('All')
  const [f, setF] = useState(() => load('f', { s20: 'any' as Side, s50: 'any' as Side, s200: 'any' as Side, rsi: 'any', lo: 30, hi: 70, trend: 'Any', ev: 'Any' }))
  const upd = (k: string, v: unknown) => setF(o => { const n = { ...o, [k]: v }; save('f', n); return n })
  const reset = () => { const n = { s20: 'any' as Side, s50: 'any' as Side, s200: 'any' as Side, rsi: 'any', lo: 30, hi: 70, trend: 'Any', ev: 'Any' }; save('f', n); setF(n) }; const [sort, setSort] = useState<{ k: Key; asc: boolean }>({ k: 'm1', asc: false }); const [q, setQ] = useState('')
  const rows = useMemo<Row[]>(() => sheet.all().map(st => {
    const r = st.rows, c = r.map(x => x[4]), n = c.length
    const d = r.map(x => ({ time: 0, open: x[1], high: x[2], low: x[3], close: x[4], volume: x[5] }))
    const a = analyse(d, 3); const rs = rsi(c); const pv = (n: number) => { const v = sma(c, n)[n - 1 + (c.length - n)]; return v == null ? null : (c[c.length - 1] / (v as number) - 1) * 100 }
    const yr = r.slice(-252); const hi = Math.max(...yr.map(x => x[2])), lo = Math.min(...yr.map(x => x[3]))
    const ch = (k: number) => (n > k ? (c[n - 1] / c[n - 1 - k] - 1) * 100 : NaN)
    return { s: st.s, n: st.n, m: st.m, cur: st.cur, last: c[n - 1], d1: ch(1), m1: ch(21), m3: ch(63), rsi: rs[n - 1], trend: a.trend === 'up' ? 'Up' : a.trend === 'down' ? 'Down' : 'Unclear', ev: a.lastEvent ? `${a.lastEvent.kind} ${a.lastEvent.bull ? 'up' : 'down'}` : '–', pos: hi > lo ? ((c[n - 1] - lo) / (hi - lo)) * 100 : 50, s20: n >= 20 ? pv(20) : null, s50: n >= 50 ? pv(50) : null, s200: n >= 200 ? pv(200) : null }
  }), [])
  const zone = RSI_ZONES.find(z => z[0] === f.rsi) ?? RSI_ZONES[0]
  const [rlo, rhi] = f.rsi === 'custom' ? [Number(f.lo), Number(f.hi)] : [zone[2], zone[3]]
  const side = (v: number | null, w: Side) => w === 'any' || (v != null && (w === 'above' ? v > 0 : v < 0))
  const shown = rows.filter(r => (market === 'All' || r.m === market) && (!q || (r.s + r.n).toLowerCase().includes(q.toLowerCase()))
      && side(r.s20, f.s20) && side(r.s50, f.s50) && side(r.s200, f.s200)
      && (f.rsi === 'any' || (r.rsi != null && r.rsi >= rlo && r.rsi <= rhi))
      && (f.trend === 'Any' || r.trend === f.trend)
      && (f.ev === 'Any' || r.ev.startsWith(f.ev)))
    .sort((a, b) => { const x = a[sort.k] as any, y = b[sort.k] as any; const v = typeof x === 'number' ? (x ?? -1e9) - (y ?? -1e9) : String(x).localeCompare(String(y)); return sort.asc ? v : -v })
  const H = ({ k, children, r }: { k: Key; children: string; r?: boolean }) => (
    <th className={`border-b border-line px-2 py-1.5 font-medium ${r ? 'text-right' : ''}`}>
      <button className="hover:text-txt" onClick={() => setSort({ k, asc: sort.k === k ? !sort.asc : false })}>{children}{sort.k === k ? (sort.asc ? ' ↑' : ' ↓') : ''}</button>
    </th>
  )
  const pct = (v: number) => <span className={v >= 0 ? 'text-up' : 'text-down'}>{Number.isFinite(v) ? `${v >= 0 ? '+' : ''}${v.toFixed(1)}%` : '–'}</span>
  if (!rows.length) return <p className="text-mute">Real stock data is not loaded.</p>
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {['All', 'US', 'Sweden', 'India', 'Forex', 'Metals', 'Indices', 'Crypto'].map(m => <button key={m} aria-pressed={market === m} onClick={() => setMarket(m)} className={`min-h-[28px] rounded-md px-3 ${market === m ? 'bg-accent text-white' : 'border border-line text-mute hover:text-txt'}`}>{m}</button>)}
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Filter by name or ticker" aria-label="Filter stocks" className="w-[200px]" />
        <span className="text-[12px] text-mute">{shown.length} of {rows.filter(r => market === 'All' || r.m === market).length} instruments · real daily data to {sheet.data?.asof} · click a row to chart it</span>
      </div>
      <div className="mb-2 flex flex-wrap items-end gap-2 rounded-md border border-line bg-panel2/40 p-2 text-[12px]" role="group" aria-label="Filters">
        {([['s20', 'Price vs SMA 20'], ['s50', 'Price vs SMA 50'], ['s200', 'Price vs SMA 200']] as const).map(([k, l]) => (
          <label key={k} className="grid gap-0.5 text-mute">{l}
            <select value={f[k]} onChange={e => upd(k, e.target.value)} className="min-w-[96px]"><option value="any">Any</option><option value="above">Above</option><option value="below">Below</option></select>
          </label>
        ))}
        <label className="grid gap-0.5 text-mute">RSI 14 (daily)
          <select value={f.rsi} onChange={e => upd('rsi', e.target.value)} className="min-w-[110px]">{RSI_ZONES.map(z => <option key={z[0]} value={z[0]}>{z[1]}</option>)}</select>
        </label>
        {f.rsi === 'custom' && <>
          <label className="grid gap-0.5 text-mute">From<input type="number" min={0} max={100} value={f.lo} onChange={e => upd('lo', e.target.value)} className="w-[64px]" /></label>
          <label className="grid gap-0.5 text-mute">To<input type="number" min={0} max={100} value={f.hi} onChange={e => upd('hi', e.target.value)} className="w-[64px]" /></label>
        </>}
        <label className="grid gap-0.5 text-mute">Trend (structure)
          <select value={f.trend} onChange={e => upd('trend', e.target.value)} className="min-w-[96px]">{['Any', 'Up', 'Down', 'Unclear'].map(t => <option key={t}>{t}</option>)}</select>
        </label>
        <label className="grid gap-0.5 text-mute">Last break
          <select value={f.ev} onChange={e => upd('ev', e.target.value)} className="min-w-[110px]">{[['Any', 'Any'], ['BOS up', 'BOS up'], ['BOS down', 'BOS down'], ['CHoCH up', 'CHoCH up'], ['CHoCH down', 'CHoCH down']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </label>
        <div className="flex flex-wrap gap-1">
          <span className="w-full text-mute">Presets</span>
          <button className="rounded-md border border-line px-2 py-1 hover:text-txt" onClick={() => { const n = { ...f, s20: 'any' as Side, s50: 'any' as Side, s200: 'above' as Side, rsi: 'custom', lo: 30, hi: 45, trend: 'Any', ev: 'Any' }; save('f', n); setF(n) }}>Pullback in uptrend</button>
          <button className="rounded-md border border-line px-2 py-1 hover:text-txt" onClick={() => { const n = { ...f, s20: 'above' as Side, s50: 'above' as Side, s200: 'above' as Side, rsi: 'any', trend: 'Up', ev: 'Any' }; save('f', n); setF(n) }}>Strong uptrend</button>
          <button className="rounded-md border border-line px-2 py-1 hover:text-txt" onClick={() => { const n = { ...f, s20: 'below' as Side, s50: 'below' as Side, s200: 'below' as Side, rsi: 'any', trend: 'Down', ev: 'Any' }; save('f', n); setF(n) }}>Downtrend</button>
          <button className="rounded-md border border-line px-2 py-1 text-mute hover:text-txt" onClick={reset}>Clear filters</button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] text-left">
          <thead className="text-[12px] text-mute"><tr>
            <H k="s">Ticker</H><H k="n">Name</H><H k="m">Market</H><H k="last" r>Last</H><H k="d1" r>1 day</H><H k="m1" r>1 month</H><H k="m3" r>3 months</H><H k="s20" r>vs SMA 20</H><H k="s50" r>vs SMA 50</H><H k="s200" r>vs SMA 200</H><H k="rsi" r>RSI 14</H><H k="pos" r>Place in 1-year range</H><H k="trend">Structure</H><H k="ev">Last break</H>
          </tr></thead>
          <tbody>
            {shown.map(r => (
              <tr key={r.s} className="cursor-pointer border-b border-line/50 hover:bg-panel2" onClick={() => onPick(r.s)}>
                <td className="px-2 py-1.5 font-semibold">{r.s}</td><td className="px-2 text-mute">{r.n}</td><td className="px-2">{r.m}</td>
                <td className="px-2 text-right tabular-nums">{fmt(r.last, findSymbol(r.s).decimals)} <span className="text-[11px] text-mute">{r.cur}</span></td>
                <td className="px-2 text-right tabular-nums">{pct(r.d1)}</td><td className="px-2 text-right tabular-nums">{pct(r.m1)}</td><td className="px-2 text-right tabular-nums">{pct(r.m3)}</td>
                <td className="px-2 text-right tabular-nums">{r.s20 == null ? '–' : pct(r.s20)}</td><td className="px-2 text-right tabular-nums">{r.s50 == null ? '–' : pct(r.s50)}</td><td className="px-2 text-right tabular-nums">{r.s200 == null ? '–' : pct(r.s200)}</td>
                <td className={`px-2 text-right tabular-nums ${r.rsi != null && r.rsi > 70 ? 'text-down' : r.rsi != null && r.rsi < 30 ? 'text-up' : ''}`}>{r.rsi != null ? r.rsi.toFixed(1) : '–'}</td>
                <td className="px-2"><div className="ml-auto flex w-[120px] items-center gap-2"><div className="h-1.5 flex-1 rounded bg-line"><div className="h-full rounded bg-accent" style={{ width: r.pos + '%' }} /></div><span className="w-[34px] text-right tabular-nums">{r.pos.toFixed(0)}%</span></div></td>
                <td className={`px-2 ${r.trend === 'Up' ? 'text-up' : r.trend === 'Down' ? 'text-down' : 'text-mute'}`}>{r.trend}</td>
                <td className="px-2 text-mute">{r.ev}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-mute">Structure uses 3-bar swing points on daily bars. "vs SMA" is how far the last close is above (+) or below (−) that simple moving average of daily closes. A screen for study, not buy or sell advice.</p>
    </div>
  )
}
