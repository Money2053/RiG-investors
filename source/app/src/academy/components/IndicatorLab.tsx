import { useEffect, useMemo, useRef, useState } from 'react'
import { createChart, LineSeries, HistogramSeries, ColorType, LineStyle, type Time } from 'lightweight-charts'
import MiniChart, { BLUE, UP, DOWN, AMBER } from './MiniChart'
import { useReal, toCandles, fmtDate } from '../lib/real'
import { sma, ema, rsi, macd, bollinger, atr, vwap, type Series } from '../../lib/indicators'
import { Panel } from './Exercises'

type Ind = 'ma' | 'ema' | 'rsi' | 'macd' | 'bb' | 'atr' | 'vwap'
const LABEL: Record<Ind, string> = { ma: 'SMA 20 / 50 / 200', ema: 'EMA 9 / 21', rsi: 'RSI 14', macd: 'MACD 12-26-9', bb: 'Bollinger Bands 20, 2', atr: 'ATR 14', vwap: 'VWAP (anchored)' }

function Lower({ times, lines, hist, levels, title }: { times: number[]; lines: { s: Series; color: string }[]; hist?: Series; levels?: number[]; title: string }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const ch = createChart(box.current!, { autoSize: true, layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#6b7280', fontFamily: 'Inter, system-ui, sans-serif' }, grid: { vertLines: { color: '#f1f3f5' }, horzLines: { color: '#f1f3f5' } }, rightPriceScale: { borderVisible: false }, timeScale: { borderVisible: false, rightOffset: 3 }, handleScroll: false, handleScale: false })
    if (hist) { const h = ch.addSeries(HistogramSeries, { priceLineVisible: false, lastValueVisible: false }); h.setData(times.map((t, i) => (hist[i] == null ? { time: t as Time } : { time: t as Time, value: hist[i] as number, color: (hist[i] as number) >= 0 ? '#16a34a88' : '#dc262688' })) as any) }
    lines.forEach((l, k) => {
      const s = ch.addSeries(LineSeries, { color: l.color, lineWidth: 2, priceLineVisible: false, lastValueVisible: true })
      s.setData(times.map((t, i) => (l.s[i] == null ? { time: t as Time } : { time: t as Time, value: l.s[i] as number })) as any)
      if (k === 0) for (const v of levels ?? []) s.createPriceLine({ price: v, color: '#9ca3af', lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: true, title: '' })
    })
    ch.timeScale().fitContent()
    return () => ch.remove()
  }, [times, lines, hist, levels])
  return <div><div className="mb-1 text-[13px] font-semibold text-gray-600">{title}</div><div ref={box} className="h-[150px] w-full" role="img" aria-label={title} /></div>
}

export default function IndicatorLab({ initial = 'ma', allowed }: { initial?: Ind; allowed?: Ind[] }) {
  const real = useReal()
  const [ind, setInd] = useState<Ind>(initial)
  const [sym, setSym] = useState('MSFT')
  const opts = allowed ?? (Object.keys(LABEL) as Ind[])
  const data = useMemo(() => {
    if (!real) return null
    const st = real.stocks.find(s => s.s === sym) ?? real.stocks[0]
    const all = toCandles(st), cl = all.map(c => c.close)
    const N = 160, off = all.length - N
    const cut = (s: Series) => s.slice(off)
    const d = all.slice(off), times = d.map(c => c.time)
    const path = (s: Series, color: string, dashed = false) => ({ points: cut(s).map((v, i) => (v == null ? null : { i, price: v as number })).filter(Boolean) as { i: number; price: number }[], color, dashed })
    return { st, d, times, cl, off, cut, path, all }
  }, [real, sym])
  if (!data) return <Panel title="Indicator lab">Loading real price history…</Panel>
  const { st, d, times, cl, cut, path, all } = data
  let paths: any[] = [], lower: JSX.Element | null = null, note = ''
  if (ind === 'ma') { paths = [path(sma(cl, 20), BLUE), path(sma(cl, 50), AMBER), path(sma(cl, 200), '#111827')]; note = 'Blue SMA 20, orange SMA 50, black SMA 200. The 200-day line needs 200 days of history, so it starts late.' }
  if (ind === 'ema') { paths = [path(ema(cl, 9), BLUE), path(ema(cl, 21), AMBER)]; note = 'Blue EMA 9 reacts faster than orange EMA 21 because it weights recent closes more.' }
  if (ind === 'bb') { const b = bollinger(cl); paths = [path(b.up, BLUE), path(b.mid, '#9ca3af', true), path(b.lo, BLUE)]; note = 'Bands at 2 standard deviations around the 20-day average. Narrow bands mean quiet markets; wide bands, volatile ones.' }
  if (ind === 'vwap') { const v = vwap(all.slice(data.off), false); paths = [{ points: v.map((x, i) => (x == null ? null : { i, price: x })).filter(Boolean), color: AMBER }]; note = st.rows[0][5] ? 'VWAP anchored to the first bar shown: the average price paid, weighted by volume, since then.' : 'This stock has no volume in the data, so its VWAP equals a plain average of typical prices. Pick a US stock from the top 20 for a true VWAP.' }
  if (ind === 'rsi') { lower = <Lower times={times} title="RSI 14 (dashed lines at 70 and 30)" lines={[{ s: cut(rsi(cl)), color: '#7c3aed' }]} levels={[70, 30]} />; note = 'RSI above 70 is conventionally called overbought and below 30 oversold, but in strong trends it can stay there for a long time.' }
  if (ind === 'macd') { const m = macd(cl); lower = <Lower times={times} title="MACD line (blue), signal line (orange), histogram" lines={[{ s: cut(m.line), color: BLUE }, { s: cut(m.signal), color: AMBER }]} hist={cut(m.hist)} levels={[0]} />; note = 'The histogram is the MACD line minus its signal line: above zero when short-term momentum is stronger than its recent average.' }
  if (ind === 'atr') { lower = <Lower times={times} title="ATR 14 (average daily range, in price units)" lines={[{ s: cut(atr(all)), color: '#0891b2' }]} />; note = 'ATR rises when daily ranges widen. It says how much a stock typically moves, not which way.' }
  return (
    <Panel title="Indicator lab" note="Real daily data. Compare what each indicator shows with what price structure already told you.">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select value={sym} onChange={e => setSym(e.target.value)} aria-label="Stock" className="min-h-[44px] rounded-xl border border-gray-300 bg-white px-3 text-[15px]">
          {real!.stocks.map(s => <option key={s.s} value={s.s}>{s.s} · {s.n}</option>)}
        </select>
        <div className="inline-flex flex-wrap rounded-xl bg-gray-100 p-1" role="group" aria-label="Indicator">
          {opts.map(k => <button key={k} aria-pressed={ind === k} onClick={() => setInd(k)} className={`min-h-[40px] rounded-lg px-3 text-[14px] font-medium ${ind === k ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}>{LABEL[k]}</button>)}
        </div>
      </div>
      <MiniChart candles={d} ann={{ paths }} height={300} title={`${st.n} (${st.s}), daily, ${fmtDate(d[0].time)} to ${fmtDate(d[d.length - 1].time)}`} />
      {lower && <div className="mt-2">{lower}</div>}
      <p className="mt-2 text-[15px] text-gray-700">{note}</p>
    </Panel>
  )
}

export { UP, DOWN }
