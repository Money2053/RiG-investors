import { useState } from 'react'
import type { ChartType, Layout, Timeframe } from '../types'
import { TIMEFRAMES } from '../types'
import { CATALOG, GROUPS, findSymbol } from '../data/symbols'
import { Btn } from './ui'
import BackToSite from '../academy/components/BackToSite'
import LiveBadge from './LiveBadge'

interface Props {
  symbol: string; onSymbol: (s: string) => void; tf: Timeframe; setTf: (t: Timeframe) => void
  chartType: ChartType; setChartType: (c: ChartType) => void; layout: Layout; setLayout: (l: Layout) => void; real: boolean; source: string; allowedTf: Timeframe[]
}

export default function TopBar(p: Props) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState('')
  const info = findSymbol(p.symbol)
  const hits = CATALOG.filter(c => !q || c.symbol.includes(q.toUpperCase()) || c.name.toLowerCase().includes(q.toLowerCase()))
  const pick = (s: string) => { p.onSymbol(s); setOpen(false); setQ('') }
  const L = p.layout
  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-panel px-3 py-1.5">
      <BackToSite section="chartogram" dark />
      <div className="flex items-center gap-2 pr-2 text-[15px] font-bold tracking-tight">
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect x="2" y="7" width="3" height="8" rx="1" fill="#26a69a" /><rect x="8.5" y="3" width="3" height="10" rx="1" fill="#ef5350" /><rect x="15" y="5" width="3" height="12" rx="1" fill="#2962ff" /></svg>
        Chartogram
      </div>
      <div className="relative">
        <button className="flex min-h-[32px] items-center gap-2 rounded-md border border-line px-3 hover:border-accent" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="listbox">
          <b>{info.symbol}</b><span className="hidden text-mute sm:inline">{info.name}</span><span className="text-mute">▾</span>
        </button>
        {open && (
          <div className="absolute left-0 top-[36px] z-30 w-[320px] rounded-lg border border-line bg-panel2 p-2 shadow-2xl">
            <form onSubmit={e => { e.preventDefault(); if (q.trim()) pick(hits[0]?.symbol ?? q.trim().toUpperCase()) }}>
              <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Search stocks, forex, metals, indices and crypto" className="w-full" aria-label="Search symbols" />
            </form>
            <div className="mt-2 max-h-[360px] overflow-y-auto" role="listbox">
              {GROUPS.map(g => {
                const items = hits.filter(h => h.cls === g); if (!items.length) return null
                return (
                  <div key={g}>
                    <div className="px-2 pt-2 text-[11px] font-semibold text-mute">{g}</div>
                    {items.map(c => (
                      <button key={c.symbol} role="option" aria-selected={c.symbol === p.symbol} onClick={() => pick(c.symbol)} className="flex w-full justify-between rounded px-2 py-1.5 text-left hover:bg-panel">
                        <b>{c.symbol}</b><span className="text-mute">{c.name}</span>
                      </button>
                    ))}
                  </div>
                )
              })}
              {q && !hits.length && <p className="px-2 py-1.5 text-mute">No data for <b>{q.toUpperCase()}</b>. Only instruments in the RiG Investors sheet are available.</p>}
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-0.5" role="group" aria-label="Timeframe">
        {TIMEFRAMES.map(t => { const ok = p.allowedTf.includes(t); return <Btn key={t} active={p.tf === t} onClick={() => ok && p.setTf(t)} title={ok ? t : (t === '1m' || t === '2m') && p.allowedTf.includes('5m') ? '1- and 2-minute candles are available for Bitcoin, Ethereum and gold; stock prices are recorded every 5 minutes' : 'Not available for this market here'} className={ok ? '' : 'cursor-not-allowed opacity-30 max-md:hidden'}>{t}</Btn> })}
      </div>
      <div className="flex gap-0.5 border-l border-line pl-3" role="group" aria-label="Chart type">
        <Btn active={p.chartType === 'candles'} onClick={() => p.setChartType('candles')} title="Candlesticks">Candles</Btn>
        <Btn active={p.chartType === 'bars'} onClick={() => p.setChartType('bars')} title="OHLC bars">Bars</Btn>
        <Btn active={p.chartType === 'line'} onClick={() => p.setChartType('line')} title="Line">Line</Btn>
      </div>
      <div className="ml-auto flex items-center gap-0.5" role="group" aria-label="Panels">
        <LiveBadge symbol={p.symbol} />
        <span className={`mr-2 flex max-w-[360px] items-center gap-1.5 text-[12px] max-md:hidden ${p.real ? 'text-up' : 'text-warn'}`} title={p.source}><span className={`inline-block h-2 w-2 shrink-0 rounded-full ${p.real ? 'bg-up' : 'bg-warn'}`} /><span className="truncate">{p.source}</span></span>
        <Btn active={L.left} onClick={() => p.setLayout({ ...L, left: !L.left })} title="Toggle left sidebar" className="max-md:hidden">Left</Btn>
        <Btn active={L.bottom} onClick={() => p.setLayout({ ...L, bottom: !L.bottom })} title="Toggle bottom panel" className="max-md:hidden">Bottom</Btn>
        <Btn active={L.right} onClick={() => p.setLayout({ ...L, right: !L.right })} title="Toggle right sidebar" className="max-md:hidden">Right</Btn>
      </div>
    </header>
  )
}
