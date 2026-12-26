import { useState } from 'react'
import type { DrawTool, IndicatorState, StructureState, ChartSettings, Quote } from '../types'
import { GROUPS, CATALOG, findSymbol } from '../data/symbols'
import { Section, Toggle } from './ui'
import { fmt } from '../lib/storage'
import { TERM_LABEL, type SheetLevels } from '../data/levels'

interface Props {
  watch: Record<string, string[]>; setWatch: (w: Record<string, string[]>) => void
  quotes: Record<string, Quote>; symbol: string; onPick: (s: string) => void
  tool: DrawTool; setTool: (t: DrawTool) => void; nDrawings: number; onUndo: () => void; onClear: () => void
  ind: IndicatorState; setInd: (i: IndicatorState) => void
  st: StructureState; setSt: (s: StructureState) => void
  settings: ChartSettings; setSettings: (s: ChartSettings) => void
  levels: SheetLevels | null
}

const TOOLS: { t: DrawTool; label: string; icon: string }[] = [
  { t: 'trend', label: 'Trendline', icon: '╱' }, { t: 'hline', label: 'Horizontal line', icon: '─' },
  { t: 'fib', label: 'Fibonacci', icon: 'ƒ' }, { t: 'rect', label: 'Rectangle', icon: '▭' },
  { t: 'zone', label: 'S/R zone', icon: '▬' }, { t: 'long', label: 'Long position', icon: '▲' },
  { t: 'short', label: 'Short position', icon: '▼' }, { t: 'erase', label: 'Eraser', icon: '⌫' }
]

export default function LeftSidebar(p: Props) {
  const [add, setAdd] = useState(''); const [view, setView] = useState<string>(() => { try { return localStorage.getItem('chartogram-v2:view') || 'Watchlist' } catch { return 'Watchlist' } })
  const pickView = (v: string) => { setView(v); try { localStorage.setItem('chartogram-v2:view', v) } catch { /* ignore */ } }
  const inWatch = (s: string) => Object.values(p.watch).some(l => l.includes(s))
  const toggleWatch = (s: string) => { const g = findSymbol(s).cls; const l = p.watch[g] ?? []; p.setWatch({ ...p.watch, [g]: l.includes(s) ? l.filter(x => x !== s) : [...l, s] }) }
  const move = (g: string, i: number, dir: -1 | 1) => {
    const l = [...p.watch[g]]; const j = i + dir; if (j < 0 || j >= l.length) return
    ;[l[i], l[j]] = [l[j], l[i]]; p.setWatch({ ...p.watch, [g]: l })
  }
  const remove = (g: string, s: string) => p.setWatch({ ...p.watch, [g]: p.watch[g].filter(x => x !== s) })
  const doAdd = () => {
    const s = add.trim().toUpperCase(); if (!s) return
    const hit = CATALOG.find(c => c.symbol === s || c.symbol.replace(/\.(ST|NS)$/, '') === s)
    if (!hit) { setAdd(''); return }
    const g = hit.cls
    if (!(p.watch[g] ?? []).includes(hit.symbol)) p.setWatch({ ...p.watch, [g]: [...(p.watch[g] ?? []), hit.symbol] })
    p.onPick(hit.symbol); setAdd('')
  }
  const I = p.ind, S = p.st
  const setI = (k: keyof IndicatorState, v: any) => p.setInd({ ...I, [k]: v })
  const setS = (k: keyof StructureState, v: any) => p.setSt({ ...S, [k]: v })
  return (
    <aside className="flex h-full flex-col overflow-y-auto border-r border-line bg-panel">
      <Section title="Watchlist">
        <form className="mb-2 flex gap-1" onSubmit={e => { e.preventDefault(); doAdd() }}>
          <input list="cg-syms" value={add} onChange={e => setAdd(e.target.value)} placeholder="Add symbol" className="w-full" aria-label="Add symbol" />
          <button className="rounded-md bg-accent px-2 font-semibold text-white" aria-label="Add">+</button>
          <datalist id="cg-syms">{CATALOG.map(c => <option key={c.symbol} value={c.symbol}>{c.name}</option>)}</datalist>
        </form>
        <div className="mb-2 flex flex-wrap gap-1" role="group" aria-label="Show">
          {['Watchlist', ...GROUPS].map(v => (
            <button key={v} onClick={() => pickView(v)} aria-pressed={view === v} className={`rounded-md px-2 py-0.5 text-[11px] ${view === v ? 'bg-accent text-white' : 'border border-line text-mute hover:text-txt'}`}>{v === 'Watchlist' ? 'My watchlist' : v.replace(' stocks', '')}</button>
          ))}
        </div>
        {view !== 'Watchlist' && (
          <div className="mb-2">
            <div className="mb-1 text-[11px] font-semibold text-mute">{view} · {CATALOG.filter(c => c.cls === view).length} · ☆ adds to your watchlist</div>
            {CATALOG.filter(c => c.cls === view).map(c => {
              const q = p.quotes[c.symbol]
              return (
                <div key={c.symbol} className={`flex items-center gap-1 rounded px-1.5 py-1 ${c.symbol === p.symbol ? 'bg-accent/20' : 'hover:bg-panel2'}`}>
                  <button className="flex flex-1 items-center gap-2 text-left" onClick={() => p.onPick(c.symbol)} title={c.name}>
                    <span className="w-[78px] truncate font-semibold">{c.symbol.replace(/\.(ST|NS)$/, '')}</span>
                    <span className="flex-1 text-right tabular-nums">{q ? fmt(q.price, c.decimals) : '…'}</span>
                    <span className={`w-[54px] text-right tabular-nums ${q && q.change >= 0 ? 'text-up' : 'text-down'}`}>{q ? (q.change >= 0 ? '+' : '') + q.change.toFixed(2) + '%' : ''}</span>
                  </button>
                  <button className={`px-1 ${inWatch(c.symbol) ? 'text-warn' : 'text-mute hover:text-txt'}`} onClick={() => toggleWatch(c.symbol)} aria-label={`${inWatch(c.symbol) ? 'Remove' : 'Add'} ${c.symbol} ${inWatch(c.symbol) ? 'from' : 'to'} watchlist`} aria-pressed={inWatch(c.symbol)}>{inWatch(c.symbol) ? '★' : '☆'}</button>
                </div>
              )
            })}
          </div>
        )}
        {view === 'Watchlist' && GROUPS.filter(g => (p.watch[g] ?? []).length).map(g => (
          <div key={g} className="mb-2">
            <div className="mb-1 text-[11px] font-semibold text-mute">{g}</div>
            {p.watch[g].map((s, i) => {
              const q = p.quotes[s]; const info = findSymbol(s)
              return (
                <div key={s} className={`group flex items-center gap-1 rounded px-1.5 py-1 ${s === p.symbol ? 'bg-accent/20' : 'hover:bg-panel2'}`}>
                  <button className="flex flex-1 items-center gap-2 text-left" onClick={() => p.onPick(s)} title={info.name}>
                    <span className="w-[78px] truncate font-semibold">{s.replace(/\.(ST|NS)$/, '')}</span>
                    <span className="flex-1 text-right tabular-nums">{q ? fmt(q.price, info.decimals) : '…'}</span>
                    <span className={`w-[54px] text-right tabular-nums ${q && q.change >= 0 ? 'text-up' : 'text-down'}`}>{q ? (q.change >= 0 ? '+' : '') + q.change.toFixed(2) + '%' : ''}</span>
                  </button>
                  <span className="hidden gap-0.5 group-hover:flex group-focus-within:flex">
                    <button className="px-1 text-mute hover:text-txt" onClick={() => move(g, i, -1)} aria-label={`Move ${s} up`}>↑</button>
                    <button className="px-1 text-mute hover:text-txt" onClick={() => move(g, i, 1)} aria-label={`Move ${s} down`}>↓</button>
                    <button className="px-1 text-mute hover:text-down" onClick={() => remove(g, s)} aria-label={`Remove ${s}`}>×</button>
                  </span>
                </div>
              )
            })}
          </div>
        ))}
      </Section>

      <Section title="Drawing tools" right={<span className="pr-3 text-[11px] text-mute">{p.nDrawings} on chart</span>}>
        <div className="grid grid-cols-3 gap-1">
          {TOOLS.map(t => (
            <button key={t.t} onClick={() => p.setTool(p.tool === t.t ? 'none' : t.t)} aria-pressed={p.tool === t.t}
              className={`flex min-h-[48px] flex-col items-center justify-center rounded-md border text-[11px] ${p.tool === t.t ? 'border-accent bg-accent/20 text-txt' : 'border-line text-mute hover:text-txt'}`}>
              <span className="text-[16px] leading-none">{t.icon}</span>{t.label}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-1">
          <button className="flex-1 rounded-md border border-line py-1 text-mute hover:text-txt disabled:opacity-40" onClick={p.onUndo} disabled={!p.nDrawings}>Undo</button>
          <button className="flex-1 rounded-md border border-line py-1 text-mute hover:text-down disabled:opacity-40" onClick={p.onClear} disabled={!p.nDrawings}>Clear all</button>
        </div>
      </Section>

      <Section title="Support &amp; resistance (sheet)">
        {p.levels ? (<>
          <Toggle label="Show levels and 2% zones on chart" checked={I.levels} onChange={v => setI('levels', v)} />
          <div className="mt-1 space-y-1 px-1 text-[12px]">
            {(['short', 'mid', 'long'] as const).map(k => { const t = p.levels!.terms[k]; const sig = t.signal
              const col = sig === 'Buy call' ? 'text-up' : sig === 'Sell call' ? 'text-down' : sig.startsWith('Buy and') ? 'text-warn' : 'text-mute'
              return (<div key={k} className="rounded border border-line px-2 py-1">
                <div className="flex justify-between"><span className="text-txt">{TERM_LABEL[k]}</span><b className={col}>{sig}</b></div>
                <div className="flex justify-between text-mute"><span>S <b className="text-up">{t.support != null ? fmt(t.support) : '–'}</b></span><span>R <b className="text-down">{t.resistance != null ? fmt(t.resistance) : '–'}</b></span><span>{t.trend ?? ''}</span></div>
              </div>) })}
            <p className="text-[11px] text-mute">Levels {p.levels.retrieved}{p.levels.levelSource ? ` · ${p.levels.levelSource}` : ''}, exactly as in the sheet. Buy call: price within 2% above support. Sell call: within 2% below resistance. Sheet price {p.levels.price != null ? fmt(p.levels.price) : '–'}.</p>
          </div>
        </>) : <p className="px-1 text-[12px] text-mute">Sheet levels are kept for the Swedish banks and the S&amp;P 500 top 20. Pick one of those to see them here.</p>}
      </Section>

      <Section title="Indicators">
        <div className="grid grid-cols-2 gap-x-2">
          <Toggle label="EMA 9" color="#f5d742" checked={I.ema9} onChange={v => setI('ema9', v)} />
          <Toggle label="EMA 20" color="#2962ff" checked={I.ema20} onChange={v => setI('ema20', v)} />
          <Toggle label="EMA 50" color="#ff9800" checked={I.ema50} onChange={v => setI('ema50', v)} />
          <Toggle label="EMA 100" color="#e040fb" checked={I.ema100} onChange={v => setI('ema100', v)} />
          <Toggle label="EMA 200" color="#ffffff" checked={I.ema200} onChange={v => setI('ema200', v)} />
          <Toggle label="VWAP" color="#f5a623" checked={I.vwap} onChange={v => setI('vwap', v)} />
          <Toggle label="Bollinger" color="#5c6bc0" checked={I.bb} onChange={v => setI('bb', v)} />
          <Toggle label="Volume" checked={I.volume} onChange={v => setI('volume', v)} />
          <Toggle label="RSI 14" color="#b388ff" checked={I.rsi} onChange={v => setI('rsi', v)} />
          <Toggle label="MACD" checked={I.macd} onChange={v => setI('macd', v)} />
          <Toggle label="ATR 14" color="#26a69a" checked={I.atr} onChange={v => setI('atr', v)} />
        </div>
        <div className="mt-1 flex items-center gap-2">
          <Toggle label="SMA" color="#90caf9" checked={I.sma} onChange={v => setI('sma', v)} />
          <input type="number" min={2} max={400} value={I.smaLen} onChange={e => setI('smaLen', Math.max(2, Math.min(400, Number(e.target.value) || 50)))} className="w-[64px]" aria-label="SMA length" />
        </div>
        <div className="mt-1 flex items-center gap-2">
          <Toggle label="Volume profile (visible bars)" color="#4fc3f7" checked={I.vp} onChange={v => setI('vp', v)} />
          <input type="number" min={6} max={100} value={I.vpRows ?? 24} onChange={e => setI('vpRows', Math.max(6, Math.min(100, Number(e.target.value) || 24)))} className="w-[64px]" aria-label="Volume profile rows" title="Rows (price bins)" />
        </div>
        {I.vp && <p className="px-1 text-[11px] text-mute">Volume at price for the bars on screen: POC = most traded price, VA = the 70% value area (VAH / VAL). Scroll or zoom to change the range.</p>}
      </Section>

      <Section title="Market structure">
        <Toggle label="Swing labels (HH, HL, LH, LL)" checked={S.swings} onChange={v => setS('swings', v)} />
        <Toggle label="BOS and CHoCH" checked={S.bos} onChange={v => setS('bos', v)} />
        <Toggle label="Support and resistance" checked={S.sr} onChange={v => setS('sr', v)} />
        <Toggle label="Supply and demand zones" checked={S.sd} onChange={v => setS('sd', v)} />
        <Toggle label="Fair value gaps" checked={S.fvg} onChange={v => setS('fvg', v)} />
        {S.fvg && <p className="px-1 text-[11px] text-mute">Open gaps only, on the chosen timeframe: <span className="text-[#4ade80]">green = bullish</span>, <span className="text-[#f87171]">red = bearish</span>. A gap shrinks as price fills it and disappears when filled; the faint dotted outline is the part already filled.</p>}
        <Toggle label="Liquidity sweeps" checked={S.sweeps} onChange={v => setS('sweeps', v)} />
        <Toggle label="Sessions (intraday)" checked={S.sessions} onChange={v => setS('sessions', v)} />
        <label className="mt-1 flex items-center justify-between gap-2 px-1 text-mute">Swing length
          <input type="number" min={2} max={20} value={S.pivotLen} onChange={e => setS('pivotLen', Math.max(2, Math.min(20, Number(e.target.value) || 5)))} className="w-[64px]" />
        </label>
      </Section>

      <Section title="Chart settings" defaultOpen={false}>
        <Toggle label="Grid" checked={p.settings.grid} onChange={v => p.setSettings({ ...p.settings, grid: v })} />
        <Toggle label="Log scale" checked={p.settings.log} onChange={v => p.setSettings({ ...p.settings, log: v })} />
        <Toggle label="Magnet (snap to OHLC)" checked={p.settings.magnet} onChange={v => p.setSettings({ ...p.settings, magnet: v })} />
        <Toggle label="Follow new bars" checked={p.settings.autoScroll} onChange={v => p.setSettings({ ...p.settings, autoScroll: v })} />
      </Section>
    </aside>
  )
}
