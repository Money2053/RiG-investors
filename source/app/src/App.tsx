import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Candle, ChartSettings, ChartType, Drawing, DrawTool, IndicatorState, Layout, Quote, RiskPlan, StructureState, Timeframe, Trade } from './types'
import { provider, sheet } from './data/provider'
import { ALIASES, CATALOG, DEFAULT_WATCHLIST, findSymbol } from './data/symbols'
import { usePersisted } from './lib/storage'
import { analyse } from './lib/structure'
import { analyseMarket } from './lib/analysis'
import { atr } from './lib/indicators'
import { loadLevels, type SheetLevels } from './data/levels'
const NO_DRAWINGS: Drawing[] = []
import Chart from './components/Chart'
import TopBar from './components/TopBar'
import LeftSidebar from './components/LeftSidebar'
import RightSidebar from './components/RightSidebar'
import BottomPanel from './components/BottomPanel'

const IND: IndicatorState = { ema9: false, ema20: true, ema50: true, ema100: false, ema200: true, sma: false, smaLen: 50, vwap: false, bb: false, volume: true, rsi: true, macd: false, atr: false, vp: false, vpRows: 24, levels: true }
const ST: StructureState = { swings: true, bos: true, sr: false, sd: true, fvg: false, sweeps: true, sessions: false, pivotLen: 5 }
const SET: ChartSettings = { grid: true, log: false, magnet: false, autoScroll: true }
const LAY: Layout = { left: true, right: true, bottom: true, bottomH: 250 }
const PLAN: RiskPlan = { show: false, side: 'long', entry: 0, stop: 0, target: 0, account: 100000, riskPct: 1 }

export default function App() {
  const [symbol, setSymbol] = usePersisted<string>('symbol', 'NVDA', false)
  const [tf, setTf] = usePersisted<Timeframe>('tf', '1D', false)
  const [ready, setReady] = useState(false)
  useEffect(() => { provider.init().then(() => setReady(true)) }, [])
  const [chartType, setChartType] = usePersisted<ChartType>('type', 'candles', false)
  const [ind, setInd] = usePersisted('ind', IND)
  const [st, setSt] = usePersisted('st', ST)
  const [settings, setSettings] = usePersisted('settings', SET)
  const [layout, setLayout] = usePersisted('layout', LAY)
  const [watch, setWatch] = usePersisted<Record<string, string[]>>('watch', DEFAULT_WATCHLIST, false)
  const [trades, setTrades] = usePersisted<Trade[]>('trades', [], false)
  const [plan, setPlan] = usePersisted('plan', PLAN)
  // Dec 2026: the plan no longer sits on the chart by default (use the Long / Short tools); hide it once for saved settings
  useEffect(() => { try { if (!localStorage.getItem('chartogram-v2:plan-hidden')) { localStorage.setItem('chartogram-v2:plan-hidden', '1'); setPlan(p => ({ ...p, show: false })) } } catch { /* storage blocked */ } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [drawMap, setDrawMap] = usePersisted<Record<string, Drawing[]>>('drawings', {}, false)
  const [tool, setTool] = useState<DrawTool>('none')
  const [fitBars, setFitBars] = useState(160)
  const [levelMap, setLevelMap] = useState<Record<string, SheetLevels>>({})
  useEffect(() => { loadLevels().then(setLevelMap) }, [])
  const levels = levelMap[symbol] ?? null
  const [candles, setCandles] = useState<Candle[]>([])
  const [histDone, setHistDone] = useState(false)
  const [quotes, setQuotes] = useState<Record<string, Quote>>({})
  const info = findSymbol(symbol)
  const pick = (s: string) => { setSymbol(s); setTool('none'); setCandles([]); setHistDone(false) }

  // history + streaming bars for the selected symbol and timeframe
  const allowedTf = ready ? provider.timeframes(symbol) : (['1D'] as Timeframe[])
  useEffect(() => { if (ready && !provider.timeframes(symbol).includes(tf)) setTf('1D') }, [ready, symbol, tf])
  useEffect(() => {
    if (!ready || !provider.timeframes(symbol).includes(tf)) return
    let off = () => {}; let alive = true
    setHistDone(false)
    provider.getHistory(symbol, tf).then(h => {
      if (!alive) return
      setCandles(h); setHistDone(true)
      off = provider.subscribeBars(symbol, tf, bar => setCandles(prev => {
        if (!prev.length) return [bar]
        const last = prev[prev.length - 1]
        if (bar.time === last.time) { const n = prev.slice(); n[n.length - 1] = bar; return n }
        if (bar.time > last.time) return [...prev, bar]
        return prev
      }))
    })
    return () => { alive = false; off() }
  }, [symbol, tf, ready])

  // The site can open a symbol: chartogram/index.html#s=AAPL (used by the site's global search)
  useEffect(() => {
    if (!ready) return
    const f = () => { const m = location.hash.match(/(?:^#|&)s=([^&]+)/); if (!m) return; const s = decodeURIComponent(m[1]).toUpperCase(); if (CATALOG.some(c => c.symbol === s) && provider.isReal(s)) pick(s)
      // #s=SYM&lv=1 (from the site's Support & resistance page): daily chart, about one year on screen, sheet levels on
      if (/(?:^#|&)lv=1/.test(location.hash)) { setTf('1D'); setFitBars(260); setInd(i => ({ ...i, levels: true })) } }
    f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f)
  }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps
  // Saved watchlists and symbols from older versions may name simulated markets: map or drop them.
  useEffect(() => {
    if (!ready) return
    const fix = (x: string) => ALIASES[x] ?? x
    const next: Record<string, string[]> = {}
    for (const [g, def] of Object.entries(DEFAULT_WATCHLIST)) {
      const l = Array.from(new Set((watch[g] ?? []).map(fix).filter(x => provider.isReal(x))))
      next[g] = l.length ? l : def.filter(x => provider.isReal(x))
    }
    // live gold was added in Dec 2026: put it in saved Metals lists once
    try {
      if (provider.isReal('XAUUSD') && !localStorage.getItem('chartogram-v2:gold-added')) {
        localStorage.setItem('chartogram-v2:gold-added', '1')
        if (!next.Metals?.includes('XAUUSD')) next.Metals = ['XAUUSD', ...(next.Metals ?? [])]
      }
    } catch { /* storage blocked */ }
    if (JSON.stringify(next) !== JSON.stringify(watch)) setWatch(next)
    const s = fix(symbol); if (!provider.isReal(s)) setSymbol('NVDA'); else if (s !== symbol) setSymbol(s)
  }, [ready])

  // quotes for every instrument (static daily data)
  const watched = useMemo(() => ready ? CATALOG.map(c => c.symbol) : [], [ready])
  useEffect(() => {
    if (!ready) return
    const init: Record<string, Quote> = {}
    for (const s of watched) init[s] = { ...provider.getQuote(s) }
    setQuotes(init)
    return provider.subscribeQuotes(qs => setQuotes(prev => { const n = { ...prev }; for (const q of qs) n[q.symbol] = q; return n }))
  }, [watched, ready])

  const structure = useMemo(() => analyse(candles, st.pivotLen), [candles, st.pivotLen])
  const intraday = !['1D', '1W'].includes(tf)
  const market = useMemo(() => analyseMarket(candles, structure, intraday), [candles, structure, intraday])
  const price = candles[candles.length - 1]?.close ?? 0
  const lastAtr = useMemo(() => { const a = atr(candles); return (a[a.length - 1] as number) ?? null }, [candles])

  // reset the risk plan to sensible values when the symbol changes
  const planFor = useRef('')
  useEffect(() => {
    if (!candles.length || planFor.current === symbol) return
    planFor.current = symbol
    const a = lastAtr ?? price * 0.01, d = info.decimals
    const fresh = plan.entry <= 0 || Math.abs(plan.entry / price - 1) > 0.25
    if (fresh) setPlan({ ...plan, side: 'long', entry: price, stop: +(price - 1.5 * a).toFixed(d), target: +(price + 3 * a).toFixed(d) })
  }, [candles, symbol])

  const drawings = useMemo(() => drawMap[symbol] ?? NO_DRAWINGS, [drawMap, symbol])
  const setDrawings = useCallback((f: (d: Drawing[]) => Drawing[]) => setDrawMap(m => ({ ...m, [symbol]: f(m[symbol] ?? []) })), [symbol, setDrawMap])

  // bottom panel resize
  const drag = useRef<{ y: number; h: number } | null>(null)
  useEffect(() => {
    const mv = (e: PointerEvent) => { if (!drag.current) return; const h = Math.max(140, Math.min(window.innerHeight * 0.7, drag.current.h - (e.clientY - drag.current.y))); setLayout(l => ({ ...l, bottomH: Math.round(h) })) }
    const up = () => { drag.current = null; document.body.style.userSelect = '' }
    addEventListener('pointermove', mv); addEventListener('pointerup', up)
    return () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up) }
  }, [setLayout])

  // phones: chart on top, then one panel at a time chosen with tabs
  const [narrow, setNarrow] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(max-width: 767px)').matches)
  useEffect(() => { const m = matchMedia('(max-width: 767px)'); const f = () => setNarrow(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  const [mtab, setMtab] = useState<'watch' | 'info' | 'trade'>('watch')
  const cols = `${layout.left ? 'minmax(220px,260px) ' : ''}minmax(0,1fr)${layout.right ? ' minmax(220px,270px)' : ''}`
  return (
    <div className="flex h-full flex-col bg-bg">
      <TopBar symbol={symbol} onSymbol={pick} tf={tf} setTf={setTf} chartType={chartType} setChartType={setChartType}
        layout={layout} setLayout={setLayout} real={ready && provider.isReal(symbol)} source={ready ? provider.sourceOf(symbol, tf) : 'Loading data…'} allowedTf={allowedTf} />
      {narrow ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="relative h-[56vh] min-h-[300px] border-b border-line">
            {candles.length && ready ? (
              <Chart candles={candles} info={info} tf={tf} chartType={chartType} levels={levels} fitBars={fitBars} ind={ind} st={st} settings={settings} structure={structure}
                drawings={drawings} tool={tool} onAddDrawing={d => setDrawings(l => [...l, d])} onErase={id => setDrawings(l => l.filter(x => x.id !== id))}
                onToolDone={() => setTool('none')} plan={plan} />
            ) : <div className="p-4 text-mute">{!ready ? 'Loading real price data…' : histDone && !candles.length ? provider.emptyNote(symbol, tf) : 'Loading chart…'}</div>}
          </div>
          <div className="sticky top-0 z-10 flex border-b border-line bg-panel" role="tablist" aria-label="Panels">
            {([['watch', 'Watchlist & tools'], ['info', 'Market info'], ['trade', 'Trade & scanner']] as const).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={mtab === k} onClick={() => setMtab(k)} className={`min-h-[44px] flex-1 border-b-2 px-2 text-[13px] font-semibold ${mtab === k ? 'border-accent text-ink' : 'border-transparent text-mute'}`}>{l}</button>
            ))}
          </div>
          {mtab === 'watch' && <div className="h-[70vh]"><LeftSidebar watch={watch} setWatch={setWatch} quotes={quotes} symbol={symbol} onPick={s => { pick(s); scrollTo(0, 0) }}
            tool={tool} setTool={setTool} nDrawings={drawings.length} onUndo={() => setDrawings(d => d.slice(0, -1))} onClear={() => setDrawings(() => [])}
            levels={levels} ind={ind} setInd={setInd} st={st} setSt={setSt} settings={settings} setSettings={setSettings} /></div>}
          {mtab === 'info' && <div className="h-[70vh]"><RightSidebar info={info} quote={quotes[symbol]} candles={candles} tf={tf} a={market} s={structure} source={ready ? provider.sourceOf(symbol, tf) : ''} real={ready && provider.isReal(symbol)} /></div>}
          {mtab === 'trade' && <div className="h-[75vh]"><BottomPanel info={info} price={price} atr={lastAtr} trades={trades} setTrades={setTrades} plan={plan} setPlan={setPlan} onPick={pick} ready={ready} /></div>}
        </div>
      ) : (
      <div className="grid min-h-0 flex-1" style={{ gridTemplateColumns: cols }}>
        {layout.left && (
          <LeftSidebar watch={watch} setWatch={setWatch} quotes={quotes} symbol={symbol} onPick={pick}
            tool={tool} setTool={setTool} nDrawings={drawings.length} onUndo={() => setDrawings(d => d.slice(0, -1))} onClear={() => setDrawings(() => [])}
            levels={levels} ind={ind} setInd={setInd} st={st} setSt={setSt} settings={settings} setSettings={setSettings} />
        )}
        <main className="flex min-h-0 flex-col">
          <div className="relative min-h-[260px] flex-1">
            {candles.length && ready ? (
              <Chart candles={candles} info={info} tf={tf} chartType={chartType} levels={levels} fitBars={fitBars} ind={ind} st={st} settings={settings} structure={structure}
                drawings={drawings} tool={tool} onAddDrawing={d => setDrawings(l => [...l, d])} onErase={id => setDrawings(l => l.filter(x => x.id !== id))}
                onToolDone={() => setTool('none')} plan={plan} />
            ) : <div className="p-4 text-mute">{!ready ? 'Loading real price data…' : histDone && !candles.length ? provider.emptyNote(symbol, tf) : 'Loading chart…'}</div>}
          </div>
          {layout.bottom && (
            <div style={{ height: layout.bottomH }} className="relative shrink-0">
              <div className="absolute -top-1 left-0 right-0 z-20 h-2 cursor-row-resize hover:bg-accent/40" role="separator" aria-label="Resize bottom panel"
                onPointerDown={e => { drag.current = { y: e.clientY, h: layout.bottomH }; document.body.style.userSelect = 'none' }} />
              <BottomPanel info={info} price={price} atr={lastAtr} trades={trades} setTrades={setTrades} plan={plan} setPlan={setPlan} onPick={pick} ready={ready} />
            </div>
          )}
        </main>
        {layout.right && <RightSidebar info={info} quote={quotes[symbol]} candles={candles} tf={tf} a={market} s={structure} source={ready ? provider.sourceOf(symbol, tf) : ''} real={ready && provider.isReal(symbol)} />}
      </div>
      )}
    </div>
  )
}
