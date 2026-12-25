import { useState } from 'react'
import { updateProgress, useProgress } from './Learn'
import { Panel } from './Exercises'

const FIELDS: { k: string; label: string; hint: string }[] = [
  { k: 'name', label: 'Strategy name', hint: 'e.g. Daily trend pullback' },
  { k: 'market', label: 'Instruments and timeframes', hint: 'Which markets, which timeframe for direction, which for entries' },
  { k: 'condition', label: 'Market condition', hint: 'Exactly what structure must be present, e.g. last two daily swings HH and HL, last break a BOS up' },
  { k: 'setup', label: 'Setup', hint: 'What must happen before you look for entry, e.g. a pullback to within 1 ATR of the last higher low' },
  { k: 'entry', label: 'Entry trigger', hint: 'A condition anyone could check, e.g. a daily close above the previous day\'s high; enter at the next open' },
  { k: 'stop', label: 'Stop loss', hint: 'Exact price rule, e.g. 0.25 ATR below the last higher low' },
  { k: 'target', label: 'Take profit', hint: 'e.g. 2R from entry' },
  { k: 'invalidation', label: 'Invalidation (no trade / exit)', hint: 'e.g. a daily close below the last higher low before entry cancels the setup' },
  { k: 'risk', label: 'Risk per trade', hint: 'e.g. 1% of account; maximum open positions' },
  { k: 'reasoning', label: 'Reasoning', hint: 'Why each condition should matter, in your own words' }
]

const EXAMPLE: Record<string, string> = {
  name: 'Daily trend pullback (educational example)',
  market: 'US and Swedish stocks; daily chart for direction and entry; weekly chart must not be making LH/LL.',
  condition: 'Daily structure bullish: the last structural break was a BOS up or CHoCH up, and the last two confirmed swings are a HH and a HL (3-bar swings).',
  setup: 'Price pulls back to within 1 ATR(14) above the last confirmed higher low and has not closed below it.',
  entry: 'A daily candle closes above the previous candle\'s high (bullish price-action confirmation). Enter at the next day\'s open.',
  stop: '0.25 ATR below the last higher low.',
  target: 'Fixed 2R (twice the distance from entry to stop).',
  invalidation: 'A daily close below the last higher low before entry cancels the setup. After entry, a CHoCH down closes the trade at the close.',
  risk: '1% of account per trade, one position per stock, maximum five open positions.',
  reasoning: 'Trading with the major structure puts the larger flow behind the trade. The higher low is where buyers defended before, so it gives a nearby, logical invalidation. The confirmation candle shows buyers returning before money is committed.'
}

export default function RuleBuilder() {
  const prog = useProgress()
  const [v, setV] = useState<Record<string, string>>(() => { try { return JSON.parse(prog.notes.rules || '{}') } catch { return {} } })
  const [msg, setMsg] = useState('')
  const save = (n: Record<string, string>) => { setV(n); updateProgress(p => ({ ...p, notes: { ...p.notes, rules: JSON.stringify(n) } })) }
  const filled = FIELDS.filter(f => (v[f.k] ?? '').trim().length > 5).length
  const text = FIELDS.map(f => `${f.label}: ${v[f.k] ?? ''}`).join('\n')
  const copy = async () => { try { await navigator.clipboard.writeText(text); setMsg('Copied.') } catch { setMsg('Copy was blocked. Select the text and copy it by hand.') } }
  return (
    <Panel title="Strategy rule builder" note="Write every condition so that two people reading it would mark the same trades. Your rules are saved in this browser.">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button className="min-h-[44px] rounded-full border border-gray-300 px-5 font-semibold" onClick={() => save(EXAMPLE)}>Load the trend-following example</button>
        <button className="min-h-[44px] rounded-full border border-gray-300 px-5 font-semibold" onClick={copy}>Copy as text</button>
        <button className="min-h-[44px] rounded-full border border-gray-300 px-5 font-semibold" onClick={() => save({})}>Clear</button>
        <span className="text-[14px] text-gray-600">{filled} of {FIELDS.length} documented {msg && `· ${msg}`}</span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {FIELDS.map(f => (
          <label key={f.k} className={`grid gap-1 text-[14px] font-semibold text-gray-800 ${f.k === 'reasoning' ? 'md:col-span-2' : ''}`}>{f.label}
            <textarea id={`rule-${f.k}`} rows={f.k === 'reasoning' ? 4 : 2} placeholder={f.hint} className="rounded-xl border border-gray-300 p-3 text-[15px] font-normal" value={v[f.k] ?? ''} onChange={e => save({ ...v, [f.k]: e.target.value })} />
          </label>
        ))}
      </div>
      <p className="mt-3 text-[14px] text-gray-600">This example is an educational framework for forming and testing a hypothesis. It is not a strategy that is known to be profitable.</p>
    </Panel>
  )
}

export const ruleFields = FIELDS.length
