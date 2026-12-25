import { useEffect, useRef } from 'react'
import { createChart, createSeriesMarkers, CandlestickSeries, ColorType, CrosshairMode, type IChartApi, type ISeriesApi, type Time, type ISeriesMarkersPluginApi } from 'lightweight-charts'
import type { Candle } from '../../types'

export const UP = '#16a34a', DOWN = '#dc2626', BLUE = '#2563eb', AMBER = '#d97706', MUTE = '#6b7280'

export interface Label { i: number; text: string; above: boolean; color?: string }
export interface Segment { from: number; to: number; price: number; text?: string; color?: string; dashed?: boolean; below?: boolean }
export interface Zone { from: number; to?: number; top: number; bottom: number; color?: string; text?: string }
export interface HLine { price: number; text?: string; color?: string; dashed?: boolean }
export interface Pin { i: number; price: number; color: string; shape: 'dot' | 'ring' | 'x'; text?: string }
export interface Path { points: { i: number; price: number }[]; color?: string; dashed?: boolean }

export interface Annotations { labels?: Label[]; segments?: Segment[]; zones?: Zone[]; lines?: HLine[]; pins?: Pin[]; paths?: Path[]; shade?: { from: number; to: number; color: string; text?: string }[] }

interface Props {
  candles: Candle[]; ann?: Annotations; height?: number; dark?: boolean
  onBarClick?: (i: number, high: boolean) => void
  interactive?: boolean; title?: string; showTime?: boolean; ariaLabel?: string
}

export default function MiniChart({ candles, ann, height = 300, onBarClick, interactive = false, title, showTime = false, ariaLabel }: Props) {
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null)
  const chart = useRef<IChartApi | null>(null), series = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const mk = useRef<ISeriesMarkersPluginApi<Time> | null>(null)
  const st = useRef({ candles, ann }); st.current = { candles, ann }
  const raf = useRef(0)

  useEffect(() => {
    const ch = createChart(box.current!, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#6b7280', fontFamily: 'Inter, system-ui, sans-serif', fontSize: 12 },
      grid: { vertLines: { color: '#f1f3f5' }, horzLines: { color: '#f1f3f5' } },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.12, bottom: 0.1 } },
      timeScale: { borderVisible: false, timeVisible: showTime, secondsVisible: false, rightOffset: 3 },
      handleScroll: interactive, handleScale: interactive
    })
    series.current = ch.addSeries(CandlestickSeries, { upColor: UP, downColor: DOWN, borderVisible: false, wickUpColor: UP, wickDownColor: DOWN, priceLineVisible: false, lastValueVisible: false })
    mk.current = createSeriesMarkers(series.current, [])
    chart.current = ch
    const redraw = () => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(draw) }
    ch.timeScale().subscribeVisibleLogicalRangeChange(redraw)
    const ro = new ResizeObserver(() => { ch.timeScale().fitContent(); redraw() }); ro.observe(box.current!)
    return () => { ro.disconnect(); ch.remove(); chart.current = null }
  }, [])

  useEffect(() => {
    const s = series.current; if (!s) return
    s.setData(candles.map(c => ({ time: c.time as Time, open: c.open, high: c.high, low: c.low, close: c.close })))
    const m = (ann?.labels ?? []).filter(l => candles[l.i]).map(l => ({ time: candles[l.i].time as Time, position: l.above ? 'aboveBar' as const : 'belowBar' as const, shape: 'circle' as const, size: 0.1, color: l.color ?? (l.text === 'HH' || l.text === 'HL' ? UP : l.text === 'LH' || l.text === 'LL' ? DOWN : BLUE), text: l.text }))
    m.sort((a, b) => (a.time as number) - (b.time as number))
    mk.current?.setMarkers(m)
    chart.current?.timeScale().fitContent()
    cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(draw)
  }, [candles, ann])

  function draw() {
    const c = cv.current, ch = chart.current, s = series.current, el = box.current
    if (!c || !ch || !s || !el) return
    const { ann: A, candles: d } = st.current
    const dpr = window.devicePixelRatio || 1, W = el.clientWidth, H = el.clientHeight
    c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px'
    const g = c.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H)
    const pw = ch.timeScale().width(); g.save(); g.beginPath(); g.rect(0, 0, pw, H - 28); g.clip()
    const Xi = (i: number) => ch.timeScale().logicalToCoordinate(i as any)
    const X = (v: number) => { const i = Math.floor(v), f = v - i, a = Xi(i); if (a == null) return null; if (!f) return a; const b = Xi(i + 1); return b == null ? a : a + (b - a) * f }
    const Y = (p: number) => s.priceToCoordinate(p)
    g.font = '600 12px Inter, system-ui, sans-serif'
    const label = (t: string, x: number, y: number, col: string, align: CanvasTextAlign = 'center') => {
      g.textAlign = align; const w = g.measureText(t).width + 8
      const bx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x
      g.fillStyle = 'rgba(255,255,255,0.88)'; g.fillRect(bx, y - 12, w, 16); g.fillStyle = col; g.fillText(t, x + (align === 'left' ? 4 : align === 'right' ? -4 : 0), y)
    }
    for (const sh of A?.shade ?? []) {
      const x1 = X(sh.from - 0.5), x2 = X(sh.to + 0.5); if (x1 == null || x2 == null) continue
      g.fillStyle = sh.color; g.fillRect(x1, 0, x2 - x1, H)
      if (sh.text) label(sh.text, (x1 + x2) / 2, 16, MUTE)
    }
    for (const z of A?.zones ?? []) {
      const x1 = X(z.from - 0.4), x2 = z.to != null ? X(z.to + 0.4) : pw, y1 = Y(z.top), y2 = Y(z.bottom)
      if (x1 == null || x2 == null || y1 == null || y2 == null) continue
      const col = z.color ?? BLUE
      g.fillStyle = col + '1f'; g.fillRect(x1, y1, x2 - x1, y2 - y1); g.strokeStyle = col + '88'; g.lineWidth = 1; g.strokeRect(x1, y1, x2 - x1, y2 - y1)
      if (z.text) label(z.text, x1, y1 - 5, col, 'left')
    }
    for (const l of A?.lines ?? []) {
      const y = Y(l.price); if (y == null) continue
      g.strokeStyle = l.color ?? MUTE; g.lineWidth = 1.5; g.setLineDash(l.dashed === false ? [] : [6, 5])
      g.beginPath(); g.moveTo(0, y); g.lineTo(pw, y); g.stroke(); g.setLineDash([])
      if (l.text) label(l.text, pw - 6, y - 5, l.color ?? MUTE, 'right')
    }
    for (const p of A?.paths ?? []) {
      g.strokeStyle = p.color ?? BLUE; g.lineWidth = 1.6; g.setLineDash(p.dashed ? [5, 4] : []); g.globalAlpha = 0.75
      g.beginPath(); p.points.forEach((q, k) => { const x = X(q.i), y = Y(q.price); if (x == null || y == null) return; k ? g.lineTo(x, y) : g.moveTo(x, y) }); g.stroke(); g.setLineDash([]); g.globalAlpha = 1
    }
    for (const sg of A?.segments ?? []) {
      const x1 = X(sg.from), x2 = X(sg.to), y = Y(sg.price); if (x1 == null || x2 == null || y == null) continue
      const col = sg.color ?? BLUE
      g.strokeStyle = col; g.lineWidth = 1.8; g.setLineDash(sg.dashed === false ? [] : [6, 4])
      g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); g.setLineDash([])
      if (sg.text) label(sg.text, (x1 + x2) / 2, sg.below ? y + 16 : y - 5, col)
    }
    for (const p of A?.pins ?? []) {
      const x = X(p.i), y = Y(p.price); if (x == null || y == null) continue
      g.strokeStyle = p.color; g.fillStyle = p.color; g.lineWidth = 2.5
      if (p.shape === 'dot') { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill() }
      if (p.shape === 'ring') { g.beginPath(); g.arc(x, y, 8, 0, 7); g.stroke() }
      if (p.shape === 'x') { g.beginPath(); g.moveTo(x - 6, y - 6); g.lineTo(x + 6, y + 6); g.moveTo(x + 6, y - 6); g.lineTo(x - 6, y + 6); g.stroke() }
      if (p.text) label(p.text, x, y - 12, p.color)
    }
    g.restore()
  }

  const onClick = (e: React.MouseEvent) => {
    if (!onBarClick || !chart.current || !series.current) return
    const r = box.current!.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top
    const lg = chart.current.timeScale().coordinateToLogical(x); if (lg == null) return
    const i = Math.round(lg as number); const c = st.current.candles[i]; if (!c) return
    const yh = series.current.priceToCoordinate(c.high) ?? 0, yl = series.current.priceToCoordinate(c.low) ?? 0
    onBarClick(i, Math.abs(y - yh) < Math.abs(y - yl))
  }

  return (
    <figure className="m-0">
      {title && <figcaption className="mb-1 text-[13px] font-semibold text-gray-700">{title}</figcaption>}
      <div className="relative w-full" style={{ height }} role="img" aria-label={ariaLabel ?? title ?? 'Candlestick chart'}>
        <div ref={box} className="absolute inset-0" />
        <canvas ref={cv} className="pointer-events-none absolute left-0 top-0" style={{ zIndex: 3 }} />
        {onBarClick && <div className="absolute inset-0 cursor-crosshair" style={{ zIndex: 4 }} onClick={onClick} />}
      </div>
    </figure>
  )
}
