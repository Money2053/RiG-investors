import { useEffect, useRef, useState } from 'react'
import {
  createChart, createSeriesMarkers, CandlestickSeries, LineSeries, BarSeries, HistogramSeries,
  ColorType, CrosshairMode, PriceScaleMode, LineStyle,
  type IChartApi, type ISeriesApi, type SeriesType, type Time, type ISeriesMarkersPluginApi, type IPriceLine
} from 'lightweight-charts'
import type { Candle, ChartType, IndicatorState, StructureState, ChartSettings, Drawing, DrawTool, Point, RiskPlan, Timeframe, SymbolInfo } from '../types'
import { TF_SECONDS } from '../types'
import { ema, sma, rsi, macd, bollinger, atr, vwap, vwapRolling, type Series } from '../lib/indicators'
import type { Structure } from '../lib/structure'
import { volumeProfile } from '../lib/volumeProfile'
import type { SheetLevels } from '../data/levels'

const C = { bg: '#0b0e14', grid: '#161b25', text: '#7d8596', up: '#26a69a', down: '#ef5350', accent: '#2962ff', warn: '#f5a623' }
const EMA_COLORS: Record<string, string> = { ema9: '#f5d742', ema20: '#2962ff', ema50: '#ff9800', ema100: '#e040fb', ema200: '#ffffff' }
const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.618]

interface Props {
  candles: Candle[]; info: SymbolInfo; tf: Timeframe; chartType: ChartType
  ind: IndicatorState; st: StructureState; settings: ChartSettings; structure: Structure
  drawings: Drawing[]; tool: DrawTool; onAddDrawing: (d: Drawing) => void; onErase: (id: string) => void; onToolDone: () => void
  plan: RiskPlan; onCrosshair?: (c: Candle | null) => void
  levels?: SheetLevels | null
  fitBars?: number
}

const T = (t: number) => t as Time
const toLine = (d: Candle[], s: Series) => d.map((c, i) => (s[i] == null ? { time: T(c.time) } : { time: T(c.time), value: s[i] as number }))

export default function Chart(p: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const chart = useRef<IChartApi | null>(null)
  const main = useRef<ISeriesApi<SeriesType> | null>(null)
  const markers = useRef<ISeriesMarkersPluginApi<Time> | null>(null)
  const extra = useRef<ISeriesApi<SeriesType>[]>([])
  const planLines = useRef<IPriceLine[]>([])
  const indKey = useRef('')
  const lastLen = useRef(0); const lastFirst = useRef(0); const lastKey = useRef(''); const lastCandles = useRef<Candle[]>([]); const lastType = useRef<ChartType | null>(null)
  const pending = useRef<Point | null>(null)
  const mouse = useRef<{ x: number; y: number } | null>(null)
  const downAt = useRef<{ x: number; y: number } | null>(null)
  const props = useRef(p); props.current = p
  const raf = useRef(0)
  const [legend, setLegend] = useState<Candle | null>(null)
  const [, bump] = useState(0)

  // ---------- coordinate helpers (time <-> logical index, works beyond the last bar) ----------
  const timeToIdx = (t: number) => {
    const d = props.current.candles; if (!d.length) return 0
    const step = TF_SECONDS[props.current.tf]
    if (t >= d[d.length - 1].time) return d.length - 1 + (t - d[d.length - 1].time) / step
    if (t <= d[0].time) return (t - d[0].time) / step
    let lo = 0, hi = d.length - 1
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (d[m].time <= t) lo = m; else hi = m }
    return lo + (t - d[lo].time) / Math.max(1, d[hi].time - d[lo].time)
  }
  const idxToTime = (x: number) => {
    const d = props.current.candles; const step = TF_SECONDS[props.current.tf]
    if (x >= d.length - 1) return d[d.length - 1].time + (x - (d.length - 1)) * step
    if (x <= 0) return d[0].time + x * step
    const i = Math.floor(x); return d[i].time + (x - i) * (d[i + 1].time - d[i].time)
  }
  const X = (idx: number) => chart.current?.timeScale().logicalToCoordinate(idx as any) ?? null
  const Y = (price: number) => main.current?.priceToCoordinate(price) ?? null
  const XT = (t: number) => X(timeToIdx(t))

  // ---------- create the chart once ----------
  useEffect(() => {
    const ch = createChart(box.current!, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: C.bg }, textColor: C.text, fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12, panes: { separatorColor: '#232a36', separatorHoverColor: '#2962ff55' } },
      grid: { vertLines: { color: C.grid }, horzLines: { color: C.grid } },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: '#232a36' },
      timeScale: { borderColor: '#232a36', rightOffset: 12, timeVisible: true, secondsVisible: false }
    })
    chart.current = ch
    const redraw = () => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(draw) }
    ch.timeScale().subscribeVisibleLogicalRangeChange(redraw)
    ch.subscribeCrosshairMove(param => {
      redraw()
      const d = props.current.candles
      if (!param.time) { setLegend(null); props.current.onCrosshair?.(null); return }
      const c = d.find(x => x.time === (param.time as number)) ?? null
      setLegend(c); props.current.onCrosshair?.(c)
    })
    let wasEmpty = true
    const ro = new ResizeObserver(() => {
      const el = box.current!; const empty = el.clientWidth < 10 || el.clientHeight < 10
      if (!empty) {
        const panes = ch.panes(); const extraH = Math.min(110, Math.floor(el.clientHeight * 0.2))
        for (let k = 1; k < panes.length; k++) panes[k].setHeight(extraH)
        if (wasEmpty) { const n = props.current.candles.length; if (n) ch.timeScale().setVisibleLogicalRange({ from: n - (props.current.fitBars ?? 160), to: n + 10 }) }
      }
      wasEmpty = empty; redraw()
    })
    ro.observe(box.current!)
    return () => { ro.disconnect(); ch.remove(); chart.current = null; main.current = null }
  }, [])

  // ---------- settings ----------
  useEffect(() => {
    const ch = chart.current!; const s = p.settings
    ch.applyOptions({
      grid: { vertLines: { visible: s.grid, color: C.grid }, horzLines: { visible: s.grid, color: C.grid } },
      crosshair: { mode: s.magnet ? CrosshairMode.Magnet : CrosshairMode.Normal },
      timeScale: { timeVisible: !['1D', '1W'].includes(p.tf), shiftVisibleRangeOnNewBar: s.autoScroll }
    })
    ch.priceScale('right').applyOptions({ mode: s.log ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal })
  }, [p.settings, p.tf])

  // ---------- main series + data ----------
  useEffect(() => {
    const ch = chart.current!; const d = p.candles; if (!d.length) return
    const fmt = { type: 'price' as const, precision: p.info.decimals, minMove: 1 / 10 ** p.info.decimals }
    const fresh = lastType.current !== p.chartType || !main.current
    if (fresh) {
      if (main.current) { markers.current?.detach(); ch.removeSeries(main.current); planLines.current = [] }
      if (p.chartType === 'candles') main.current = ch.addSeries(CandlestickSeries, { upColor: C.up, downColor: C.down, borderVisible: false, wickUpColor: C.up, wickDownColor: C.down, priceFormat: fmt })
      else if (p.chartType === 'bars') main.current = ch.addSeries(BarSeries, { upColor: C.up, downColor: C.down, thinBars: false, priceFormat: fmt })
      else main.current = ch.addSeries(LineSeries, { color: '#2962ff', lineWidth: 2, priceFormat: fmt })
      markers.current = createSeriesMarkers(main.current, [])
      lastType.current = p.chartType
    }
    const rows = p.chartType === 'line' ? d.map(c => ({ time: T(c.time), value: c.close })) : d.map(c => ({ time: T(c.time), open: c.open, high: c.high, low: c.low, close: c.close }))
    // a new symbol or timeframe always replaces all bars (two symbols can share the same first date and length)
    const dataKey = p.info.symbol + '|' + p.tf
    // incremental only when the older bars are the very same objects as last time (a live tick or one new bar)
    const prevD = lastCandles.current, j = Math.min(d.length, prevD.length) - 2
    const incremental = !fresh && dataKey === lastKey.current && d.length >= prevD.length && d.length - prevD.length <= 1 && j >= 0 && d[j] === prevD[j] && d[0] === prevD[0]
    if (incremental) main.current!.update(rows[rows.length - 1] as any)
    else { main.current!.setData(rows as any); main.current!.applyOptions({ priceFormat: fmt }); if (d.length !== lastLen.current || d[0].time !== lastFirst.current) ch.timeScale().scrollToRealTime() }
    if (!incremental && (lastFirst.current !== d[0].time || dataKey !== lastKey.current)) { const n = d.length; ch.timeScale().setVisibleLogicalRange({ from: n - (p.fitBars ?? 160), to: n + 10 }) }
    lastLen.current = d.length; lastFirst.current = d[0].time; lastKey.current = dataKey; lastCandles.current = d
    redrawSoon()
  }, [p.candles, p.chartType, p.info, p.tf])

  // ---------- keep the sheet levels inside the price scale so every line and number is on screen ----------
  useEffect(() => {
    const s = main.current; if (!s) return
    const on = p.ind.levels && p.levels
    const vals = on ? (['short', 'mid', 'long'] as const).flatMap(k => [p.levels!.terms[k].support, p.levels!.terms[k].resistance]).filter((v): v is number => v != null) : []
    s.applyOptions({ autoscaleInfoProvider: (orig: () => any) => { const r = orig(); if (!r || !vals.length) return r; return { ...r, priceRange: { minValue: Math.min(r.priceRange.minValue, ...vals) * 0.99, maxValue: Math.max(r.priceRange.maxValue, ...vals) * 1.01 } } } } as any)
    redrawSoon()
  }, [p.levels, p.ind.levels, p.chartType, p.candles.length > 0])

  // ---------- indicators ----------
  useEffect(() => {
    const ch = chart.current!; const d = p.candles; if (!d.length || !main.current) return
    const hasVol = d.some(c => c.volume > 0)
    const i = { ...p.ind, volume: p.ind.volume && hasVol, vwap: p.ind.vwap && hasVol }; const key = JSON.stringify(i) + p.tf
    const cl = d.map(c => c.close)
    const lines: { s: Series; color: string; pane: number; width?: number; style?: LineStyle; title?: string }[] = []
    for (const k of ['ema9', 'ema20', 'ema50', 'ema100', 'ema200'] as const) if (i[k]) lines.push({ s: ema(cl, Number(k.slice(3))), color: EMA_COLORS[k], pane: 0, width: 1 })
    if (i.sma) lines.push({ s: sma(cl, i.smaLen), color: '#90caf9', pane: 0, width: 1, style: LineStyle.Dashed })
    if (i.vwap) { const intra = !['1D', '1W'].includes(p.tf); lines.push({ s: intra ? vwap(d, true) : vwapRolling(d, 20), color: '#f5a623', pane: 0, width: 2 }) }
    if (i.bb) { const b = bollinger(cl); lines.push({ s: b.up, color: '#5c6bc0', pane: 0, width: 1 }, { s: b.mid, color: '#5c6bc088', pane: 0, width: 1, style: LineStyle.Dotted }, { s: b.lo, color: '#5c6bc0', pane: 0, width: 1 }) }
    let pane = 1
    const rsiPane = i.rsi ? pane++ : -1, macdPane = i.macd ? pane++ : -1, atrPane = i.atr ? pane++ : -1
    if (i.rsi) lines.push({ s: rsi(cl), color: '#b388ff', pane: rsiPane, width: 1, title: 'RSI 14' })
    let mac: ReturnType<typeof macd> | null = null
    if (i.macd) { mac = macd(cl); lines.push({ s: mac.line, color: '#2962ff', pane: macdPane, width: 1, title: 'MACD' }, { s: mac.signal, color: '#ff9800', pane: macdPane, width: 1, title: 'Signal' }) }
    if (i.atr) lines.push({ s: atr(d), color: '#26a69a', pane: atrPane, width: 1, title: 'ATR 14' })

    if (key !== indKey.current) {
      for (const s of extra.current) ch.removeSeries(s)
      extra.current = []
      for (let k = ch.panes().length - 1; k >= 1; k--) ch.removePane(k)
      if (i.volume) {
        const v = ch.addSeries(HistogramSeries, { priceScaleId: 'vol', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false }, 0)
        ch.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } })
        extra.current.push(v)
      }
      for (const l of lines) extra.current.push(ch.addSeries(LineSeries, { color: l.color, lineWidth: (l.width ?? 1) as any, lineStyle: l.style ?? LineStyle.Solid, priceLineVisible: false, lastValueVisible: l.pane > 0, crosshairMarkerVisible: false, title: l.title ?? '' }, l.pane))
      if (mac) extra.current.push(ch.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false }, macdPane))
      const panes = ch.panes()
      const eh = Math.min(110, Math.floor((box.current?.clientHeight ?? 500) * 0.2)); for (let k = 1; k < panes.length; k++) panes[k].setHeight(eh)
      if (i.rsi) { const rs = extra.current[(i.volume ? 1 : 0) + lines.findIndex(l => l.title === 'RSI 14')]; rs.createPriceLine({ price: 70, color: '#ef535088', lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false, title: '' }); rs.createPriceLine({ price: 30, color: '#26a69a88', lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: false, title: '' }) }
      indKey.current = key
    }
    let k = 0
    if (i.volume) extra.current[k++].setData(d.map(c => ({ time: T(c.time), value: c.volume, color: c.close >= c.open ? '#26a69a55' : '#ef535055' })) as any)
    for (const l of lines) extra.current[k++].setData(toLine(d, l.s) as any)
    if (mac) extra.current[k++].setData(d.map((c, j) => (mac!.hist[j] == null ? { time: T(c.time) } : { time: T(c.time), value: mac!.hist[j] as number, color: (mac!.hist[j] as number) >= 0 ? '#26a69a99' : '#ef535099' })) as any)
  }, [p.candles, p.ind, p.tf, p.chartType])

  // ---------- markers (swing labels, sweeps) ----------
  useEffect(() => {
    if (!markers.current) return
    const d = p.candles, s = p.structure, m: any[] = []
    if (p.st.swings) for (const w of s.swings.slice(-40)) m.push({ time: T(d[w.i].time), position: w.high ? 'aboveBar' : 'belowBar', shape: 'circle', size: 0.1, color: w.label === 'HH' || w.label === 'HL' ? C.up : C.down, text: w.label })
    if (p.st.sweeps) for (const w of s.sweeps.slice(-8)) m.push({ time: T(d[w.i].time), position: w.bull ? 'belowBar' : 'aboveBar', shape: w.bull ? 'arrowUp' : 'arrowDown', color: C.warn, text: 'Sweep' })
    m.sort((a, b) => (a.time as number) - (b.time as number))
    markers.current.setMarkers(m)
  }, [p.structure, p.st.swings, p.st.sweeps, p.chartType])

  // ---------- risk plan price lines ----------
  useEffect(() => {
    const s = main.current; if (!s) return
    for (const l of planLines.current) s.removePriceLine(l)
    planLines.current = []
    if (p.plan.show && p.plan.entry > 0) {
      const add = (price: number, color: string, title: string) => price > 0 && planLines.current.push(s.createPriceLine({ price, color, lineWidth: 2, lineStyle: LineStyle.Solid, axisLabelVisible: true, title }))
      add(p.plan.entry, '#2962ff', 'Entry'); add(p.plan.stop, C.down, 'Stop'); add(p.plan.target, C.up, 'Target')
    }
    redrawSoon()
  }, [p.plan, p.chartType])

  // Only a change of tool (or symbol) cancels a half-finished drawing. Live ticks and new
  // drawings arrays must not, or the second click of a two-point tool is lost.
  useEffect(() => { pending.current = null; downAt.current = null; redrawSoon() }, [p.tool, p.info.symbol])
  useEffect(() => { redrawSoon() }, [p.drawings, p.structure, p.st, p.levels, p.ind.levels, p.ind.vp, p.ind.vpRows])

  function redrawSoon() { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(draw) }

  // ---------- overlay ----------
  function draw() {
    const cv = canvas.current, ch = chart.current, el = box.current
    if (!cv || !ch || !el || !main.current) return
    const P = props.current, d = P.candles; if (!d.length) return
    const dpr = window.devicePixelRatio || 1
    const W = el.clientWidth, H = el.clientHeight
    if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px' }
    const g = cv.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H)
    const pw = ch.timeScale().width(), ph = ch.panes()[0]?.getHeight() ?? H
    g.save(); g.beginPath(); g.rect(0, 0, pw, ph); g.clip()
    g.font = '11px Inter, system-ui, sans-serif'
    const S = P.structure
    const barW = Math.max(1, (X(1) ?? 1) - (X(0) ?? 0))

    // sessions
    if (P.st.sessions && TF_SECONDS[P.tf] <= 3600) {
      const range = ch.timeScale().getVisibleLogicalRange()
      if (range) {
        const a = Math.max(0, Math.floor(range.from)), b = Math.min(d.length - 1, Math.ceil(range.to))
        const sess = [{ n: 'Asia', from: 0, to: 8, c: '#f5a62314' }, { n: 'London', from: 7, to: 16, c: '#2962ff14' }, { n: 'New York', from: 13, to: 21, c: '#26a69a14' }]
        for (let i = a; i <= b; i++) {
          const h = new Date(d[i].time * 1000).getUTCHours(); const x = X(i); if (x == null) continue
          sess.forEach((s, k) => { if (h >= s.from && h < s.to) { g.fillStyle = s.c; g.fillRect(x - barW / 2, 0, barW + 0.5, ph); g.fillStyle = s.c.slice(0, 7) + 'cc'; g.fillRect(x - barW / 2, k * 3, barW + 0.5, 3) } })
        }
        g.fillStyle = '#7d8596'; g.fillText('Session strips (top): Asia · London · New York', 8, ph - 8)
      }
    }
    // zones: supply / demand (solid boxes) and fair value gaps (dashed: green = bullish, red = bearish)
    const zc: Record<string, [string, string, string]> = { demand: ['#26a69a22', '#26a69a', 'Demand'], supply: ['#ef535022', '#ef5350', 'Supply'], 'fvg-bull': ['#22c55e26', '#4ade80', 'Bullish FVG ▲'], 'fvg-bear': ['#ef44441f', '#f87171', 'Bearish FVG ▼'] }
    const usedLabels: { x: number; y: number }[] = []
    const label = (txt: string, x: number, y: number, col: string) => {
      while (usedLabels.some(u => Math.abs(u.x - x) < 110 && Math.abs(u.y - y) < 12)) y += 12
      usedLabels.push({ x, y }); const w = g.measureText(txt).width
      g.fillStyle = '#0b0e14b0'; g.fillRect(x - 2, y - 10, w + 4, 13); g.fillStyle = col; g.fillText(txt, x, y)
    }
    for (const z of S.zones) {
      const isF = z.kind.startsWith('fvg')
      if (!isF && !P.st.sd) continue
      if (isF && !P.st.fvg) continue
      const x1 = X(z.from), x2 = z.to != null ? X(z.to) : pw, y1 = Y(z.top), y2 = Y(z.bottom)
      if (x1 == null || x2 == null || y1 == null || y2 == null) continue
      const [fill, stroke, lab] = zc[z.kind]
      const bx = Math.max(0, x1), h = Math.max(1, y2 - y1)
      if (isF && z.origTop != null && z.origBottom != null && (z.origTop !== z.top || z.origBottom !== z.bottom)) {
        // the part already filled: faint outline only
        const oy1 = Y(z.origTop), oy2 = Y(z.origBottom)
        if (oy1 != null && oy2 != null) { g.strokeStyle = stroke + '40'; g.setLineDash([2, 3]); g.lineWidth = 1; g.strokeRect(bx, oy1, x2 - bx, oy2 - oy1); g.setLineDash([]) }
      }
      g.fillStyle = fill; g.fillRect(bx, y1, x2 - bx, h)
      g.strokeStyle = stroke + (isF ? 'aa' : '66'); g.lineWidth = 1; if (isF) g.setLineDash([5, 3])
      g.strokeRect(bx, y1, x2 - bx, h); g.setLineDash([])
      const dec = P.info.decimals
      const txt = isF ? `${lab} ${z.bottom.toFixed(dec)}–${z.top.toFixed(dec)}` : lab
      const lx = Math.min(pw - g.measureText(txt).width - 8, bx + 4)
      label(txt, lx, h >= 14 ? y1 + 11 : (z.kind === 'fvg-bear' || z.kind === 'supply' ? y1 - 3 : y2 + 11), stroke)
    }
    // support / resistance
    if (P.st.sr) for (const l of S.levels) {
      const y = Y(l.price); if (y == null) continue
      g.strokeStyle = '#d1d4dc55'; g.setLineDash([2, 4]); g.lineWidth = 1
      g.beginPath(); g.moveTo(0, y); g.lineTo(pw, y); g.stroke(); g.setLineDash([])
      g.fillStyle = '#d1d4dc99'; g.fillText(`S/R ×${l.touches}`, 6, y - 4)
    }
    // sheet support / resistance (owner's sheet, exact values) with the 2% buy / sell zones
    if (P.ind.levels && P.levels) {
      const dash: Record<string, number[]> = { short: [], mid: [6, 4], long: [2, 3] }, lab = { short: 'Short', mid: 'Mid', long: 'Long' } as const
      const dec = P.info.decimals
      for (const k of ['long', 'mid', 'short'] as const) {
        const t = P.levels.terms[k]
        const one = (price: number | null, buy: boolean) => {
          if (price == null) return
          const y = Y(price), yz = Y(buy ? price * 1.02 : price * 0.98); if (y == null || yz == null) return
          g.fillStyle = buy ? '#26a69a1c' : '#ef53501c'; g.fillRect(0, Math.min(y, yz), pw, Math.abs(yz - y))
          g.strokeStyle = buy ? '#26a69a' : '#ef5350'; g.lineWidth = k === 'short' ? 1.5 : 1; g.setLineDash(dash[k])
          g.beginPath(); g.moveTo(0, y); g.lineTo(pw, y); g.stroke(); g.setLineDash([])
          const txt = pw < 700 ? `${lab[k]} ${buy ? 'S' : 'R'} ${price.toFixed(dec)}` : `${lab[k]} ${buy ? 'support' : 'resistance'} ${price.toFixed(dec)}`
          const w = g.measureText(txt).width, off = pw < 700 ? (k === 'mid' ? 1 : k === 'long' ? 2 : 0) * Math.min(110, (pw - 60) / 3) : (k === 'mid' ? 150 : k === 'long' ? 300 : 0), xx = Math.max(4, pw - w - 60 - off)
          g.fillStyle = '#0b0e14cc'; g.fillRect(xx - 3, (buy ? y + 2 : y - 15), w + 6, 13)
          g.fillStyle = buy ? '#26a69a' : '#ef5350'; g.fillText(txt, xx, buy ? y + 12 : y - 5)
        }
        one(t.support, true); one(t.resistance, false)
      }
      const calls = (['short', 'mid', 'long'] as const).filter(k => ['Buy call', 'Sell call', 'Buy and sell levels within 2%'].includes(P.levels!.terms[k].signal)).map(k => `${lab[k]}: ${P.levels!.terms[k].signal}`)
      g.font = '600 11px Inter, system-ui, sans-serif'; g.fillStyle = calls.some(c => c.includes('Sell')) ? '#ef5350' : calls.length ? '#26a69a' : '#7d8596'
      g.fillText(`Sheet levels ${P.levels.retrieved}${calls.length ? ' · ' + calls.join(' · ') : ' · no call'}`, 8, ph - 24); g.font = '11px Inter, system-ui, sans-serif'
    }
    // volume profile of the visible bars
    if (P.ind.vp) {
      const range = ch.timeScale().getVisibleLogicalRange()
      const vp = range ? volumeProfile(d, range.from, range.to, P.ind.vpRows || 24) : null
      if (vp) {
        const maxV = Math.max(...vp.rows.map(r => r.vol)), maxW = pw * 0.22, x0 = pw - maxW - 4
        for (const r of vp.rows) {
          const y1 = Y(r.hi), y2 = Y(r.lo); if (y1 == null || y2 == null || !maxV) continue
          const h = Math.max(1, y2 - y1 - 1), wu = r.up / maxV * maxW, wd = r.down / maxV * maxW
          g.fillStyle = r.inValue ? '#26a69a66' : '#26a69a2a'; g.fillRect(x0 + maxW - wu - wd, y1, wu, h)
          g.fillStyle = r.inValue ? '#ef535066' : '#ef53502a'; g.fillRect(x0 + maxW - wd, y1, wd, h)
        }
        const dec = P.info.decimals
        for (const [price, name, col] of [[vp.poc, 'POC', '#ffd54f'], [vp.vah, 'VAH', '#4fc3f7'], [vp.val, 'VAL', '#4fc3f7']] as const) {
          const y = Y(price); if (y == null) continue
          g.strokeStyle = col; g.lineWidth = name === 'POC' ? 1.5 : 1; g.setLineDash(name === 'POC' ? [] : [4, 3])
          g.beginPath(); g.moveTo(x0 - 40, y); g.lineTo(pw, y); g.stroke(); g.setLineDash([])
          g.fillStyle = col; g.fillText(`${name} ${price.toFixed(dec)}`, x0 - 40, y - 3)
        }
      } else if (range) { g.fillStyle = '#f5a623'; g.fillText('Volume profile: no volume data for these bars', 8, ph - 40) }
    }
    // BOS / CHoCH
    if (P.st.bos) for (const e of S.events.slice(-14)) {
      const x1 = X(e.from), x2 = X(e.to), y = Y(e.price); if (x1 == null || x2 == null || y == null) continue
      const col = e.bull ? C.up : C.down
      g.strokeStyle = col; g.lineWidth = e.kind === 'CHoCH' ? 1.5 : 1; g.setLineDash(e.kind === 'CHoCH' ? [] : [5, 4])
      g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); g.setLineDash([])
      g.fillStyle = col; g.font = e.kind === 'CHoCH' ? '600 11px Inter' : '11px Inter'
      g.textAlign = 'center'; g.fillText(e.kind, (x1 + x2) / 2, e.bull ? y - 4 : y + 12); g.textAlign = 'left'; g.font = '11px Inter, system-ui, sans-serif'
    }
    // risk plan boxes
    if (P.plan.show && P.plan.entry > 0) {
      const x = X(d.length - 1); const ye = Y(P.plan.entry), ys = Y(P.plan.stop), yt = Y(P.plan.target)
      if (x != null && ye != null && ys != null && yt != null) {
        g.fillStyle = '#ef535022'; g.fillRect(x, Math.min(ye, ys), pw - x, Math.abs(ys - ye))
        g.fillStyle = '#26a69a22'; g.fillRect(x, Math.min(ye, yt), pw - x, Math.abs(yt - ye))
        const r = Math.abs(P.plan.target - P.plan.entry) / Math.max(1e-9, Math.abs(P.plan.entry - P.plan.stop))
        g.fillStyle = '#d1d4dc'; g.fillText(`R:R 1:${r.toFixed(2)}`, x + 6, ye - 6)
      }
    }
    // user drawings
    const drawOne = (dr: Drawing, preview = false) => {
      const ax = XT(dr.a.time), ay = Y(dr.a.price)
      const bx = dr.b ? XT(dr.b.time) : null, by = dr.b ? Y(dr.b.price) : null
      g.strokeStyle = preview ? '#2962ffaa' : '#2962ff'; g.lineWidth = 1.5; g.fillStyle = '#2962ff'
      if (dr.type === 'hline') { if (ay == null) return; g.beginPath(); g.moveTo(0, ay); g.lineTo(pw, ay); g.stroke(); g.fillText(dr.a.price.toFixed(P.info.decimals), 6, ay - 4); return }
      if (ax == null || ay == null || bx == null || by == null) return
      if (dr.type === 'trend') { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); for (const [x, y] of [[ax, ay], [bx, by]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill() } }
      if (dr.type === 'rect') { g.strokeRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)); g.fillStyle = '#2962ff14'; g.fillRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)) }
      if (dr.type === 'zone') { const top = Math.min(ay, by), h = Math.abs(by - ay); g.fillStyle = '#f5a62326'; g.fillRect(Math.min(ax, bx), top, pw - Math.min(ax, bx), h); g.strokeStyle = '#f5a623aa'; g.strokeRect(Math.min(ax, bx), top, pw - Math.min(ax, bx), h); g.fillStyle = '#f5a623'; g.fillText(dr.a.price > dr.b!.price ? 'Zone' : 'Zone', Math.min(ax, bx) + 4, top + 12) }
      if (dr.type === 'long' || dr.type === 'short') {
        // position tool: first point = entry, second point sets the stop distance and the box width; target = 2R
        const long = dr.type === 'long', e = dr.a.price, risk = Math.abs(dr.a.price - dr.b!.price) || e * 0.01
        const stop = long ? e - risk : e + risk, target = long ? e + 2 * risk : e - 2 * risk
        const x1 = Math.min(ax, bx), x2 = Math.max(ax, bx) - x1 < 24 ? pw : Math.max(ax, bx), ys = Y(stop), yt = Y(target)
        if (ys == null || yt == null) return
        g.fillStyle = '#ef535030'; g.fillRect(x1, Math.min(ay, ys), x2 - x1, Math.abs(ys - ay))
        g.fillStyle = '#26a69a30'; g.fillRect(x1, Math.min(ay, yt), x2 - x1, Math.abs(yt - ay))
        g.strokeStyle = preview ? '#2962ffaa' : '#2962ff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x1, ay); g.lineTo(x2, ay); g.stroke()
        const d = P.info.decimals, pc = (v: number) => `${((v / e - 1) * 100).toFixed(2)}%`
        g.font = '600 11px Inter, system-ui, sans-serif'
        g.fillStyle = '#26a69a'; g.fillText(`Target ${target.toFixed(d)} (${pc(target)})`, x1 + 4, long ? yt + 13 : yt - 5)
        g.fillStyle = '#ef5350'; g.fillText(`Stop ${stop.toFixed(d)} (${pc(stop)})`, x1 + 4, long ? ys - 5 : ys + 13)
        g.fillStyle = '#d1d4dc'; g.fillText(`${long ? 'Long' : 'Short'} · entry ${e.toFixed(d)} · R:R 1:2`, x1 + 4, long ? ay - 5 : ay + 13)
        g.font = '11px Inter, system-ui, sans-serif'
        return
      }
      if (dr.type === 'fib') {
        const p0 = dr.a.price, p1 = dr.b!.price
        for (const f of FIB) {
          const price = p1 + (p0 - p1) * f; const y = Y(price); if (y == null) continue
          g.strokeStyle = f === 0.5 || f === 0.618 ? '#f5a623' : f > 1 ? '#26a69a' : '#2962ffcc'; g.lineWidth = 1
          g.beginPath(); g.moveTo(Math.min(ax, bx), y); g.lineTo(pw, y); g.stroke()
          g.fillStyle = g.strokeStyle as string; g.fillText(`${f.toFixed(3)}  ${price.toFixed(P.info.decimals)}`, Math.min(ax, bx) + 4, y - 3)
        }
        g.setLineDash([3, 3]); g.strokeStyle = '#7d8596'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([])
      }
    }
    for (const dr of P.drawings) drawOne(dr)
    const m = mouse.current
    if (P.tool !== 'none' && m) {
      const pt = toPoint(m.x, m.y)
      if (pending.current && pt) drawOne({ id: 'pv', type: P.tool as any, a: pending.current, b: pt }, true)
      else if (P.tool === 'hline' && pt) drawOne({ id: 'pv', type: 'hline', a: pt }, true)
      g.strokeStyle = '#7d859688'; g.setLineDash([4, 4]); g.lineWidth = 1
      g.beginPath(); g.moveTo(m.x, 0); g.lineTo(m.x, ph); g.moveTo(0, m.y); g.lineTo(pw, m.y); g.stroke(); g.setLineDash([])
    }
    g.restore()
  }

  function toPoint(x: number, y: number): Point | null {
    const ch = chart.current, s = main.current; if (!ch || !s) return null
    const lg = ch.timeScale().coordinateToLogical(x); let price = s.coordinateToPrice(y)
    if (lg == null || price == null) return null
    const P = props.current
    if (P.settings.magnet) {
      const i = Math.round(lg as number); const c = P.candles[i]
      if (c) { let best = price as number, bd = 12; for (const v of [c.open, c.high, c.low, c.close]) { const yy = s.priceToCoordinate(v); if (yy != null && Math.abs(yy - y) < bd) { bd = Math.abs(yy - y); best = v } } price = best as any }
    }
    return { time: Math.round(idxToTime(lg as number)), price: price as number }
  }

  function distTo(dr: Drawing, x: number, y: number) {
    const ax = XT(dr.a.time) ?? -1e9, ay = Y(dr.a.price) ?? -1e9
    if (dr.type === 'hline') return Math.abs(y - ay)
    const bx = XT(dr.b!.time) ?? -1e9, by = Y(dr.b!.price) ?? -1e9
    if (dr.type === 'long' || dr.type === 'short') {
      const e = dr.a.price, risk = Math.abs(e - dr.b!.price) || e * 0.01, long = dr.type === 'long'
      const ys = Y(long ? e - risk : e + risk) ?? ay, yt = Y(long ? e + 2 * risk : e - 2 * risk) ?? ay
      const x1 = Math.min(ax, bx), x2 = Math.max(ax, bx) - x1 < 24 ? 1e9 : Math.max(ax, bx)
      return x >= x1 && x <= x2 && y >= Math.min(ys, yt) - 4 && y <= Math.max(ys, yt) + 4 ? 0 : 1e9
    }
    if (dr.type === 'trend') { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)); return Math.hypot(x - (ax + t * dx), y - (ay + t * dy)) }
    const x1 = Math.min(ax, bx), x2 = dr.type === 'rect' ? Math.max(ax, bx) : 1e9, y1 = Math.min(ay, by), y2 = Math.max(ay, by)
    return x >= x1 && x <= x2 && y >= y1 - 4 && y <= y2 + 4 ? 0 : 1e9
  }

  const local = (e: React.PointerEvent) => { const r = canvas.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const finish = (pt: Point) => {
    const P = props.current; if (!pending.current) return
    const a = pending.current
    if (a.time === pt.time && a.price === pt.price) return
    P.onAddDrawing({ id: Math.random().toString(36).slice(2, 9), type: P.tool as any, a, b: pt })
    pending.current = null; downAt.current = null; bump(x => x + 1); P.onToolDone()
  }
  // Two ways to draw a two-point tool: press, drag and release; or click the start, then click the end.
  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    const { x, y } = local(e); mouse.current = { x, y }
    const P = props.current
    if (P.tool === 'erase') {
      let best: Drawing | null = null, bd = 8
      for (const dr of P.drawings) { const dd = distTo(dr, x, y); if (dd < bd) { bd = dd; best = dr } }
      if (best) P.onErase(best.id)
      return
    }
    const pt = toPoint(x, y); if (!pt) return
    if (P.tool === 'hline') { P.onAddDrawing({ id: Math.random().toString(36).slice(2, 9), type: 'hline', a: pt }); P.onToolDone(); return }
    if (pending.current) { finish(pt); return }
    pending.current = pt; downAt.current = { x, y }
    try { canvas.current!.setPointerCapture(e.pointerId) } catch { /* ignore */ }
    bump(x => x + 1); redrawSoon()
  }
  const onMove = (e: React.PointerEvent) => { mouse.current = local(e); redrawSoon() }
  const onUp = (e: React.PointerEvent) => {
    const d0 = downAt.current; if (!d0 || !pending.current) return
    const { x, y } = local(e); downAt.current = null
    if (Math.hypot(x - d0.x, y - d0.y) < 6) return // a click: wait for the second click
    const pt = toPoint(x, y); if (pt) finish(pt)
  }

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { pending.current = null; props.current.onToolDone(); redrawSoon() } }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [])

  const L = legend ?? p.candles[p.candles.length - 1]
  const hasVolume = p.candles.some(c => c.volume > 0)
  const f = (v: number) => v?.toFixed(p.info.decimals)
  return (
    <div className="relative h-full w-full">
      <div ref={box} className="absolute inset-0" />
      <canvas ref={canvas} className="absolute left-0 top-0" style={{ zIndex: 5, pointerEvents: p.tool === 'none' ? 'none' : 'auto', touchAction: 'none', cursor: p.tool === 'erase' ? 'not-allowed' : 'crosshair' }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp}
        onPointerLeave={() => { if (!downAt.current) { mouse.current = null; redrawSoon() } }} />
      {L && (
        <div className="pointer-events-none absolute left-2 top-1 z-10 flex flex-wrap gap-x-3 text-[12px] text-mute">
          <span className="font-semibold text-txt">{p.info.symbol} · {p.tf}</span>
          <span>O <b className={L.close >= L.open ? 'text-up' : 'text-down'}>{f(L.open)}</b></span>
          <span>H <b className={L.close >= L.open ? 'text-up' : 'text-down'}>{f(L.high)}</b></span>
          <span>L <b className={L.close >= L.open ? 'text-up' : 'text-down'}>{f(L.low)}</b></span>
          <span>C <b className={L.close >= L.open ? 'text-up' : 'text-down'}>{f(L.close)}</b></span>
          <span>Vol <b className="text-txt">{hasVolume ? L.volume.toLocaleString('en-US') : 'n/a'}</b></span>
          {p.ind.vwap && hasVolume && <span style={{ color: '#f5a623' }}>VWAP {['1D', '1W'].includes(p.tf) ? '20 (rolling)' : '(session)'}</span>}
          {(p.ind.volume || p.ind.vwap) && !hasVolume && <span className="text-warn">No volume data for this market, so Volume and VWAP can't be shown</span>}
        </div>
      )}
      {p.tool !== 'none' && <div className="absolute bottom-10 left-1/2 z-10 -translate-x-1/2 rounded-md bg-accent px-3 py-1 text-[12px] font-medium text-white shadow">{hint(p.tool, !!pending.current)} · Esc to cancel</div>}
    </div>
  )
}

function hint(t: DrawTool, second: boolean) {
  if (t === 'erase') return 'Click a drawing to delete it'
  if (t === 'hline') return 'Click to place a horizontal line'
  if (t === 'long' || t === 'short') return second ? `Click the stop level (target is set at 2× the risk)` : `Click the entry price of the ${t} position`
  const n = { trend: 'trendline', fib: 'Fibonacci', rect: 'rectangle', zone: 'support/resistance zone' }[t as 'trend']
  return second ? `Click the second point of the ${n}` : `Click the first point of the ${n}`
}
