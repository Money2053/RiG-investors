import type { Candle, Quote, SymbolInfo, Timeframe } from '../types'
import type { Analysis } from '../lib/analysis'
import type { Structure } from '../lib/structure'
import { fmt } from '../lib/storage'
import { Section, Stat } from './ui'

interface Props { info: SymbolInfo; quote?: Quote; candles: Candle[]; tf: Timeframe; a: Analysis; s: Structure; source: string; real: boolean }

export default function RightSidebar({ info, quote, candles, tf, a, s, source, real }: Props) {
  const last = candles[candles.length - 1]
  const hi = Math.max(...candles.slice(-50).map(c => c.high)), lo = Math.min(...candles.slice(-50).map(c => c.low))
  const chg = quote?.change ?? 0
  return (
    <aside className="flex h-full flex-col overflow-y-auto border-l border-line bg-panel">
      <div className="border-b border-line p-3">
        <div className="text-[12px] text-mute">{info.name} · {info.cls}</div>
        <div className="mt-0.5 flex items-baseline gap-2">
          <span className="text-[26px] font-semibold tabular-nums">{quote ? fmt(quote.price, info.decimals) : '–'}</span>
          <span className="text-[12px] text-mute">{info.currency}</span>
        </div>
        <div className={`text-[14px] font-semibold tabular-nums ${chg >= 0 ? 'text-up' : 'text-down'}`}>
          {quote ? `${chg >= 0 ? '+' : ''}${fmt(quote.price - quote.prevClose, info.decimals)} (${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%) ${real ? 'last session' : 'today'}` : ''}
        </div>
        <div className={`mt-1 text-[11px] ${real ? 'text-up' : 'text-warn'}`}>{source}</div>
      </div>
      <Section title="Market information">
        <div className="grid grid-cols-2 gap-2">
          <Stat label={real ? 'Volume, last session' : 'Volume today'} value={quote && quote.volume ? quote.volume.toLocaleString('en-US') : 'n/a'} />
          <Stat label={`Bar volume (${tf})`} value={last && last.volume ? last.volume.toLocaleString('en-US') : 'n/a'} />
          <Stat label="50-bar high" value={fmt(hi, info.decimals)} />
          <Stat label="50-bar low" value={fmt(lo, info.decimals)} />
          <Stat label="ATR 14" value={a.atr != null ? fmt(a.atr, info.decimals) : '–'} />
          <Stat label="RSI 14" value={a.rsi != null ? a.rsi.toFixed(1) : '–'} tone={a.rsi != null ? (a.rsi > 55 ? 'up' : a.rsi < 45 ? 'down' : undefined) : undefined} />
        </div>
      </Section>
      <Section title="Trend analysis">
        <div className="flex items-baseline justify-between">
          <span className={`text-[20px] font-semibold ${a.bias === 'Bullish' ? 'text-up' : a.bias === 'Bearish' ? 'text-down' : 'text-txt'}`}>{a.bias}</span>
          <span className="text-mute">{a.score}% bullish votes</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-down/60" role="img" aria-label={`${a.score}% of signals bullish`}>
          <div className="h-full bg-up" style={{ width: a.score + '%' }} />
        </div>
        <div className="mt-2 text-[12px] text-mute">Structure: <b className="text-txt">{s.trend === 'up' ? 'Uptrend' : s.trend === 'down' ? 'Downtrend' : 'Unclear'}</b>{s.lastEvent ? ` · last ${s.lastEvent.kind} ${s.lastEvent.bull ? 'up' : 'down'}` : ''}</div>
      </Section>
      <Section title="Signals">
        <ul className="grid gap-1">
          {a.signals.map(x => (
            <li key={x.name} className="flex items-center gap-2 rounded bg-panel2 px-2 py-1.5">
              <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${x.bull === true ? 'bg-up' : x.bull === false ? 'bg-down' : 'bg-mute'}`} />
              <span className="flex-1">{x.name}</span>
              <span className={`text-right ${x.bull === true ? 'text-up' : x.bull === false ? 'text-down' : 'text-mute'}`}>{x.detail}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-mute">Signals are rule-based readings of the chart, not trade recommendations.</p>
      </Section>
      <Section title="Key levels" defaultOpen={false}>
        <ul className="grid gap-1">
          {s.levels.map(l => <li key={l.price} className="flex justify-between"><span>S/R ({l.touches} touches)</span><span className="tabular-nums">{fmt(l.price, info.decimals)}</span></li>)}
          {s.zones.map((z, i) => <li key={i} className="flex justify-between"><span className="capitalize">{z.kind.replace('fvg-bull', 'Bullish FVG').replace('fvg-bear', 'Bearish FVG')}</span><span className="tabular-nums">{fmt(z.bottom, info.decimals)}–{fmt(z.top, info.decimals)}</span></li>)}
          {!s.levels.length && !s.zones.length && <li className="text-mute">No levels found.</li>}
        </ul>
      </Section>
    </aside>
  )
}
