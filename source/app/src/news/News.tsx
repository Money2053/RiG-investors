import { useEffect, useMemo, useState, type ReactNode } from 'react'
import BackToSite from '../academy/components/BackToSite'
import { useNews, loadTech, type NewsItem, type CalEvent, type Region, type Tech } from './data'

type Tab = 'brief' | 'news' | 'calendar' | 'banks'
const TABS: [Tab, string][] = [['brief', 'Market brief'], ['news', 'Latest news'], ['calendar', 'Calendar'], ['banks', 'Central banks']]
const REGIONS: [Region | 'all', string][] = [['all', 'All'], ['us', 'USA'], ['se', 'Sweden'], ['in', 'India'], ['dk', 'Denmark'], ['global', 'Global']]
const RLABEL: Record<Region, string> = { us: 'USA', se: 'Sweden', in: 'India', dk: 'Denmark', global: 'Global' }
const FLAG: Record<Region, string> = { us: '🇺🇸', se: '🇸🇪', in: '🇮🇳', dk: '🇩🇰', global: '🌐' }
const cls = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(' ')
const DAY = 86400000
const todayIso = () => new Date().toISOString().slice(0, 10)
const daysUntil = (d: string) => Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(todayIso() + 'T12:00:00Z')) / DAY)
const fmtDay = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const ago = (ms: number) => {
  if (!ms) return ''
  const m = Math.max(1, Math.round((Date.now() - ms) / 60000))
  return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`
}

const Card = ({ title, children, right }: { title?: string; children: ReactNode; right?: ReactNode }) => (
  <section className="rounded-xl border border-[#e6dfcf] bg-white p-5 shadow-sm">
    {(title || right) && <div className="mb-3 flex flex-wrap items-center justify-between gap-2">{title && <h2 className="font-serif text-[20px] font-bold text-[#2b2418]">{title}</h2>}{right}</div>}
    {children}
  </section>
)
const Chip = ({ on, children, onClick }: { on: boolean; children: ReactNode; onClick: () => void }) => (
  <button onClick={onClick} className={cls('min-h-[34px] rounded-full border px-3 text-[13px] font-semibold', on ? 'border-[#0056d2] bg-[#0056d2] text-white' : 'border-[#d9d0bd] bg-white text-[#2b2418] hover:bg-[#faf6ec]')}>{children}</button>
)
const Mood = ({ m }: { m: NewsItem['mood'] }) => (
  <span className={cls('rounded px-1.5 py-0.5 text-[11px] font-bold uppercase', m === 'positive' && 'bg-emerald-50 text-emerald-700', m === 'negative' && 'bg-red-50 text-red-700', m === 'neutral' && 'bg-[#f1ece0] text-[#6b604c]')}>{m === 'positive' ? '▲ positive' : m === 'negative' ? '▼ negative' : '● neutral'}</span>
)

function NewsRow({ n }: { n: NewsItem }) {
  return (
    <li className="border-b border-[#efe9dc] py-3 last:border-0">
      <a href={n.url} target="_blank" rel="noopener noreferrer" className="text-[16px] font-semibold leading-snug text-[#1f2937] hover:text-[#0056d2] hover:underline">{n.title}</a>
      {n.summary && <p className="mt-1 text-[14px] leading-relaxed text-[#5b5140]">{n.summary}</p>}
      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-[#8a7f6a]">
        <span>{FLAG[n.region]} {n.feedLabel}</span>{n.source && <span>· {n.source}</span>}<span>· {ago(n.time)}</span>
        <Mood m={n.mood} />
        {n.topics.map(t => <span key={t} className="rounded bg-[#eef3fb] px-1.5 py-0.5 font-semibold text-[#0b4aa8]">{t}</span>)}
        {n.tickers.map(t => <span key={t} className="rounded bg-[#fff6db] px-1.5 py-0.5 font-mono font-semibold text-[#7a5b00]">{t}</span>)}
      </div>
    </li>
  )
}

/** Plain-language reading of a set of headlines. */
function readMood(items: NewsItem[]) {
  const pos = items.filter(n => n.mood === 'positive').length, neg = items.filter(n => n.mood === 'negative').length
  const tc = new Map<string, number>(); items.forEach(n => n.topics.forEach(t => tc.set(t, (tc.get(t) ?? 0) + 1)))
  const topics = [...tc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t)
  const net = pos - neg
  const tone = items.length < 3 ? 'too few headlines to judge' : net >= 3 ? 'clearly positive' : net >= 1 ? 'leaning positive' : net <= -3 ? 'clearly negative' : net <= -1 ? 'leaning negative' : 'mixed'
  return { pos, neg, total: items.length, tone, topics, net }
}

function TechLine({ t }: { t?: Tech }) {
  if (!t) return null
  const rsiNote = t.rsi >= 70 ? 'overbought' : t.rsi <= 30 ? 'oversold' : 'neutral'
  return (
    <span className="text-[12px] text-[#5b5140]">
      Trend <b className={t.trend === 'up' ? 'text-emerald-700' : t.trend === 'down' ? 'text-red-700' : ''}>{t.trend}</b> · RSI {t.rsi.toFixed(0)} ({rsiNote}) · 20 days <b className={t.chg20 >= 0 ? 'text-emerald-700' : 'text-red-700'}>{t.chg20 >= 0 ? '+' : ''}{t.chg20.toFixed(1)}%</b>
    </span>
  )
}

function earningsHint(t?: Tech) {
  if (!t) return 'Reports can move the price several percent in a day. Size positions down or wait for the report.'
  if (t.trend === 'up' && t.rsi >= 65) return 'Strong run into the report: expectations are high, so even a good report can disappoint. Protect profits.'
  if (t.trend === 'down' && t.rsi <= 40) return 'Weak into the report: a better-than-feared result can spark a relief bounce, but do not buy before confirmation.'
  if (t.trend === 'up') return 'Uptrend into the report. A beat would confirm it; a miss usually tests the 20-day average.'
  if (t.trend === 'down') return 'Downtrend into the report. Wait for the reaction before any long trade.'
  return 'No clear trend. Let the report decide the direction, then trade the breakout.'
}

function EventRow({ e, tech }: { e: CalEvent; tech: Map<string, Tech> }) {
  const d = daysUntil(e.date)
  const t = e.symbol ? tech.get(e.symbol.toUpperCase()) : undefined
  const icon = e.kind === 'earnings' ? '📊' : '🏛️'
  return (
    <li className={cls('flex gap-3 border-b border-[#efe9dc] py-3 last:border-0', e.past && 'opacity-50')}>
      <div className="w-[92px] shrink-0 text-[13px]">
        <div className="font-semibold text-[#2b2418]">{fmtDay(e.date).replace(/ \d{4}$/, '')}</div>
        <div className={cls('text-[12px] font-semibold', d <= 7 && d >= 0 ? 'text-[#b45309]' : 'text-[#8a7f6a]')}>{d === 0 ? 'today' : d === 1 ? 'tomorrow' : d > 0 ? `in ${d} days` : `${-d} days ago`}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-semibold text-[#1f2937]">{icon} {FLAG[e.region]} {e.title}{e.symbol && <span className="ml-1.5 font-mono text-[12px] text-[#7a5b00]">{e.symbol}</span>}{e.estimated && <span className="ml-1.5 rounded bg-[#f1ece0] px-1.5 py-0.5 text-[11px] font-semibold text-[#6b604c]" title="The company has not confirmed the next date yet. Estimated as one quarter after the last report.">estimated</span>}</div>
        {e.note && <p className="mt-0.5 text-[13px] leading-relaxed text-[#5b5140]">{e.note}</p>}
        {e.kind === 'earnings' && <div className="mt-0.5 flex flex-col gap-0.5"><TechLine t={t} /><span className="text-[13px] text-[#5b5140]">{earningsHint(t)}</span></div>}
      </div>
    </li>
  )
}

export default function NewsApp() {
  const { data, status, loading } = useNews()
  const hashTab = () => { const h = location.hash.replace(/^#\/?/, ''); return (TABS.find(([k]) => k === h)?.[0]) ?? null }
  const [tab, setTab] = useState<Tab>(() => hashTab() ?? 'brief')
  useEffect(() => { const f = () => { const t = hashTab(); if (t) setTab(t) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const [region, setRegion] = useState<Region | 'all'>('all')
  const [topic, setTopic] = useState('')
  const [mood, setMood] = useState<'' | NewsItem['mood']>('')
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<'' | 'earnings' | 'banks'>('')
  const [showPast, setShowPast] = useState(false)
  const [tech, setTech] = useState<Map<string, Tech>>(new Map())
  useEffect(() => { loadTech().then(setTech) }, [])

  const news = data?.news ?? []
  const events = data?.events ?? []
  const topics = useMemo(() => [...new Set(news.flatMap(n => n.topics))].sort(), [news])
  const filtered = news.filter(n => (region === 'all' || n.region === region) && (!topic || n.topics.includes(topic)) && (!mood || n.mood === mood) && (!q || (n.title + ' ' + n.summary + ' ' + n.tickers.join(' ')).toLowerCase().includes(q.toLowerCase())))
  const evs = events.filter(e => (showPast || !e.past) && (region === 'all' || e.region === region) && (!kind || (kind === 'earnings' ? e.kind === 'earnings' : e.kind !== 'earnings')) && (!q || (e.title + ' ' + (e.symbol ?? '')).toLowerCase().includes(q.toLowerCase())))
  const byMonth = useMemo(() => {
    const m = new Map<string, CalEvent[]>()
    for (const e of evs) { const k = new Date(e.date + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); m.set(k, [...(m.get(k) ?? []), e]) }
    return [...m.entries()]
  }, [evs])
  const next14 = events.filter(e => !e.past && daysUntil(e.date) <= 30)
  const nextFomc = events.find(e => e.kind === 'fomc' && !e.past)

  const RegionChips = (
    <div className="flex flex-wrap gap-2">{REGIONS.map(([k, l]) => <Chip key={k} on={region === k} onClick={() => setRegion(k)}>{k !== 'all' && FLAG[k as Region]} {l}</Chip>)}</div>
  )

  return (
    <div className="min-h-screen bg-[#faf6ec] font-[Inter,sans-serif] text-[#2b2418]">
      <div className="mx-auto max-w-[1100px] px-4 pt-3"><BackToSite section="news" /></div>
      <header className="border-b border-[#e6dfcf] bg-white">
        <div className="mx-auto max-w-[1100px] px-4 py-5">
          <h1 className="font-serif text-[30px] font-bold">Market news &amp; calendar</h1>
          <p className="mt-1 text-[15px] text-[#5b5140]">Live headlines for the USA, Sweden and India, quarterly report dates for every stock we follow, and Fed, Riksbank and RBI announcements, each with a plain-language reading.</p>
          {data && <p className="mt-1 text-[12px] text-[#8a7f6a]">Source: {data.source} · updated {new Date(data.asof).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })} · refreshes every 5 minutes</p>}
          <nav className="mt-4 flex gap-1 overflow-x-auto" role="tablist">
            {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cls('min-h-[40px] shrink-0 rounded-t-lg px-4 text-[14px] font-semibold', tab === k ? 'bg-[#faf6ec] text-[#0056d2]' : 'text-[#5b5140] hover:bg-[#faf6ec]')}>{l}</button>)}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1100px] flex-col gap-4 px-4 py-5">
        {(loading || status) && !data && <Card><p className="text-[15px] text-[#5b5140]">{status || 'Loading…'}</p></Card>}

        {data && tab === 'brief' && <>
          <div className="grid gap-4 md:grid-cols-3">
            {(['us', 'se', 'in'] as Region[]).map(r => {
              const items = news.filter(n => n.region === r && Date.now() - n.time < 4 * DAY)
              const m = readMood(items)
              return (
                <Card key={r} title={`${FLAG[r]} ${RLABEL[r]}`}>
                  <p className="text-[15px]">News tone: <b className={m.net > 0 ? 'text-emerald-700' : m.net < 0 ? 'text-red-700' : ''}>{m.tone}</b></p>
                  <p className="mt-1 text-[13px] text-[#5b5140]">{m.pos} positive, {m.neg} negative of {m.total} headlines in the last 4 days.{m.topics.length > 0 && <> Main themes: {m.topics.join(', ')}.</>}</p>
                  <ul className="mt-2">{items.slice(0, 3).map(n => <li key={n.id} className="py-1 text-[14px] leading-snug"><a className="hover:text-[#0056d2] hover:underline" href={n.url} target="_blank" rel="noopener noreferrer">{n.title}</a></li>)}</ul>
                </Card>
              )
            })}
          </div>
          <Card title="Coming up: next 30 days" right={<button className="text-[14px] font-semibold text-[#0056d2]" onClick={() => setTab('calendar')}>Full calendar →</button>}>
            {next14.length ? <ul>{next14.slice(0, 12).map(e => <EventRow key={e.id} e={e} tech={tech} />)}</ul> : <p className="text-[14px] text-[#5b5140]">No reports or rate decisions in the next 30 days. That usually means the market moves on macro data and news flow. {nextFomc && <>Next Fed decision: <b>{fmtDay(nextFomc.date)}</b>.</>}</p>}
          </Card>
          <Card title="How to use this">
            <ul className="list-disc space-y-1 pl-5 text-[14px] leading-relaxed text-[#5b5140]">
              <li><b>Before a report</b>, check the stock's trend and RSI in the calendar. Big moves happen on report day; reduce size or wait if you are not trading the event on purpose.</li>
              <li><b>Rate decisions</b> (Fed, Riksbank, RBI) move whole markets and currencies. Avoid opening new positions in the hour before the statement.</li>
              <li><b>News tone</b> is counted from words in the headlines. It shows the mood, not the future; always confirm with price action on the chart.</li>
            </ul>
          </Card>
        </>}

        {data && tab === 'news' && <Card>
          <div className="flex flex-col gap-3">
            {RegionChips}
            <div className="flex flex-wrap gap-2">
              <Chip on={!topic} onClick={() => setTopic('')}>All topics</Chip>
              {topics.map(t => <Chip key={t} on={topic === t} onClick={() => setTopic(topic === t ? '' : t)}>{t}</Chip>)}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['', 'positive', 'negative', 'neutral'] as const).map(m => <Chip key={m} on={mood === m} onClick={() => setMood(m)}>{m || 'Any tone'}</Chip>)}
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search headlines or a ticker" className="min-h-[36px] min-w-[200px] flex-1 rounded-lg border border-[#d9d0bd] px-3 text-[14px]" />
            </div>
          </div>
          <p className="mt-3 text-[13px] text-[#8a7f6a]">{filtered.length} headlines</p>
          <ul>{filtered.map(n => <NewsRow key={n.id} n={n} />)}</ul>
        </Card>}

        {data && tab === 'calendar' && <Card>
          <div className="flex flex-col gap-3">
            {RegionChips}
            <div className="flex flex-wrap items-center gap-2">
              <Chip on={!kind} onClick={() => setKind('')}>Everything</Chip>
              <Chip on={kind === 'earnings'} onClick={() => setKind('earnings')}>📊 Quarterly reports</Chip>
              <Chip on={kind === 'banks'} onClick={() => setKind('banks')}>🏛️ Rate decisions</Chip>
              <label className="ml-1 flex items-center gap-1.5 text-[13px]"><input type="checkbox" checked={showPast} onChange={e => setShowPast(e.target.checked)} /> show past</label>
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Find a company or ticker" className="min-h-[36px] min-w-[200px] flex-1 rounded-lg border border-[#d9d0bd] px-3 text-[14px]" />
            </div>
          </div>
          {byMonth.map(([m, list]) => (
            <div key={m} className="mt-4">
              <h3 className="sticky top-0 bg-white py-1 text-[13px] font-bold uppercase tracking-wide text-[#8a7f6a]">{m} · {list.length}</h3>
              <ul>{list.map(e => <EventRow key={e.id} e={e} tech={tech} />)}</ul>
            </div>
          ))}
          {!byMonth.length && <p className="mt-4 text-[14px] text-[#5b5140]">Nothing matches these filters.</p>}
          {data.missing.length > 0 && <p className="mt-4 text-[12px] text-[#8a7f6a]">No date published yet for: {data.missing.join(', ')}. They appear here as soon as the company or the data source announces the date.</p>}
        </Card>}

        {data && tab === 'banks' && <>
          <Card title="Rate decision dates">
            <p className="mb-2 text-[14px] text-[#5b5140]">Official schedules from federalreserve.gov (FOMC, decision on the second meeting day) and riksbank.se. The Reserve Bank of India announces its policy dates in its press releases below.</p>
            <ul>{events.filter(e => e.kind !== 'earnings' && (showPast || !e.past)).map(e => <EventRow key={e.id} e={e} tech={tech} />)}</ul>
            <label className="mt-2 flex items-center gap-1.5 text-[13px]"><input type="checkbox" checked={showPast} onChange={e => setShowPast(e.target.checked)} /> show past meetings</label>
          </Card>
          {([['fed', '🇺🇸 Federal Reserve press releases'], ['rb', '🇸🇪 Riksbank (Sweden)'], ['rbi', '🇮🇳 Reserve Bank of India']] as const).map(([f, t]) => (
            <Card key={f} title={t}><ul>{news.filter(n => n.feed === f).slice(0, 8).map(n => <NewsRow key={n.id} n={n} />)}</ul></Card>
          ))}
        </>}

        <p className="pb-6 text-center text-[12px] text-[#8a7f6a]">Headlines link to the original publishers. Dates come from public sources and can change; confirm with the company before trading. Education only, not investment advice.</p>
      </main>
    </div>
  )
}
