import { useEffect, useState, type ComponentType } from 'react'
import { Lesson1, Lesson2, Lesson3, Lesson4 } from './content/ch1a'
import { Lesson5, Lesson6, Lesson7, Lesson8 } from './content/ch1b'
import { Part1, Part2, Part3, Part4, Assessment } from './content/ch2'
import { C2L1, C2L2, C2L3, C2L4, C2L5, C2L6 } from './content/ch2ind'
import { C3Robust, C4L1, C4L2, C4L3, C5L1, C5L2, C5Next } from './content/ch345'
import { Intro, COURSE_NAME, COURSE_SUB } from './content/intro'
import { LevelCtx, LevelBadge, useProgress, type Level } from './components/Learn'
import BackToSite from './components/BackToSite'

type Ch = 0 | 1 | 2 | 3 | 4 | 5
interface Page { id: string; ch: Ch; n: string; title: string; level: Level; quiz?: string; C: ComponentType }
export const CHAPTERS: { ch: Exclude<Ch, 0>; title: string; blurb: string; weeks: string }[] = [
  { ch: 1, title: 'Market analysis: read direction from price', blurb: '"Price tells the story. Indicators only help interpret it." Market behaviour, trends, structure, candles, support and resistance, impulse and correction, timeframes and a direction checklist.', weeks: 'Weeks 1–3' },
  { ch: 2, title: 'Indicators and market context', blurb: 'Moving averages, RSI, MACD, Bollinger Bands, ATR, volume, VWAP and volume profile, sessions and the economic calendar, what moves gold, and company basics.', weeks: 'Week 4' },
  { ch: 3, title: 'Strategy development and testing', blurb: 'Objective rules, backtesting, robustness checks, the testing workspace on real stocks, evaluation and strategy cards.', weeks: 'Weeks 5–7' },
  { ch: 4, title: 'Risk, psychology and journaling', blurb: 'Position sizing, losing streaks and loss limits, loss aversion and biases, the trading journal and review routines.', weeks: 'Weeks 8–9' },
  { ch: 5, title: 'Capstone: forward test and go live', blurb: 'Demo forward testing, go-live rules, the pre-trade checklist, the final assessment and what to learn next.', weeks: 'Weeks 10–12' }
]
export const PAGES: Page[] = [
  { id: 'intro', ch: 0, n: 'Intro', title: 'The big ideas and their history', level: 'Beginner', quiz: 'q-intro', C: Intro },
  { id: 'ch1-l1', ch: 1, n: '1.1', title: 'Understanding market behaviour', level: 'Beginner', quiz: 'q-l1', C: Lesson1 },
  { id: 'ch1-l2', ch: 1, n: '1.2', title: 'Identifying market trends', level: 'Beginner', quiz: 'q-l2', C: Lesson2 },
  { id: 'ch1-l3', ch: 1, n: '1.3', title: 'Market structure', level: 'Intermediate', quiz: 'q-l3', C: Lesson3 },
  { id: 'ch1-l4', ch: 1, n: '1.4', title: 'Candlestick behaviour', level: 'Beginner', quiz: 'q-l4', C: Lesson4 },
  { id: 'ch1-l5', ch: 1, n: '1.5', title: 'Support and resistance', level: 'Intermediate', quiz: 'q-l5', C: Lesson5 },
  { id: 'ch1-l6', ch: 1, n: '1.6', title: 'Impulse and correction', level: 'Intermediate', quiz: 'q-l6', C: Lesson6 },
  { id: 'ch1-l7', ch: 1, n: '1.7', title: 'Multi-timeframe analysis', level: 'Intermediate', quiz: 'q-l7', C: Lesson7 },
  { id: 'ch1-l8', ch: 1, n: '1.8', title: 'Direction assessment and practice', level: 'Advanced', quiz: 'q-l8', C: Lesson8 },
  { id: 'ch2-l1', ch: 2, n: '2.1', title: 'Indicators and moving averages', level: 'Intermediate', quiz: 'q-c2-1', C: C2L1 },
  { id: 'ch2-l2', ch: 2, n: '2.2', title: 'Momentum: RSI and MACD', level: 'Intermediate', quiz: 'q-c2-2', C: C2L2 },
  { id: 'ch2-l3', ch: 2, n: '2.3', title: 'Volatility: Bollinger Bands and ATR', level: 'Intermediate', quiz: 'q-c2-3', C: C2L3 },
  { id: 'ch2-l4', ch: 2, n: '2.4', title: 'Volume, VWAP and volume profile', level: 'Intermediate', quiz: 'q-c2-4', C: C2L4 },
  { id: 'ch2-l5', ch: 2, n: '2.5', title: 'Sessions, key levels and gold', level: 'Intermediate', quiz: 'q-c2-5', C: C2L5 },
  { id: 'ch2-l6', ch: 2, n: '2.6', title: 'Company basics and practice', level: 'Beginner', quiz: 'q-c2-6', C: C2L6 },
  { id: 'ch3-l1', ch: 3, n: '3.1', title: 'From observations to rules', level: 'Advanced', quiz: 'q-c3-1', C: Part1 },
  { id: 'ch3-l2', ch: 3, n: '3.2', title: 'Backtesting fundamentals', level: 'Advanced', quiz: 'q-c2-bt', C: Part2 },
  { id: 'ch3-l3', ch: 3, n: '3.3', title: 'Robustness checks', level: 'Advanced', quiz: 'q-c3-3', C: C3Robust },
  { id: 'ch3-l4', ch: 3, n: '3.4', title: 'Strategy testing workspace', level: 'Advanced', C: Part3 },
  { id: 'ch3-l5', ch: 3, n: '3.5', title: 'Evaluation, strategy cards and practice', level: 'Advanced', quiz: 'q-c3-5', C: Part4 },
  { id: 'ch4-l1', ch: 4, n: '4.1', title: 'Risk per trade and position sizing', level: 'Intermediate', quiz: 'q-c4-1', C: C4L1 },
  { id: 'ch4-l2', ch: 4, n: '4.2', title: 'Trading psychology', level: 'Intermediate', quiz: 'q-c4-2', C: C4L2 },
  { id: 'ch4-l3', ch: 4, n: '4.3', title: 'Journal, reviews and practice', level: 'Intermediate', quiz: 'q-c4-3', C: C4L3 },
  { id: 'ch5-l1', ch: 5, n: '5.1', title: 'Forward testing on demo', level: 'Advanced', quiz: 'q-c5-1', C: C5L1 },
  { id: 'ch5-l2', ch: 5, n: '5.2', title: 'Go-live rules and checklist', level: 'Advanced', quiz: 'q-c5-2', C: C5L2 },
  { id: 'ch5-l3', ch: 5, n: '5.3', title: 'Final assessment', level: 'Advanced', quiz: 'q-final', C: Assessment },
  { id: 'ch5-l4', ch: 5, n: '5.4', title: 'After the course', level: 'Advanced', C: C5Next }
]

const OLD: Record<string, string> = { ch1: 'ch1-l1', ch2: 'ch2-l1', ch3: 'ch3-l1', ch4: 'ch4-l1', ch5: 'ch5-l1', 'ch2-p1': 'ch3-l1', 'ch2-p2': 'ch3-l2', 'ch2-p3': 'ch3-l4', 'ch2-p4': 'ch3-l5', 'ch2-p5': 'ch5-l3' }
function readHash() { const h = location.hash.slice(1); return OLD[h] ?? h }

function Home({ go }: { go: (id: string) => void }) {
  const prog = useProgress()
  return (
    <div>
      <div className="mb-2 text-[14px] font-semibold text-blue-700">RiG Investors · {COURSE_NAME}</div>
      <h1 className="max-w-[20ch] text-[38px] font-bold leading-tight tracking-tight text-gray-900 sm:text-[52px]">{COURSE_NAME}</h1>
      <p className="mt-2 max-w-[40ch] text-[22px] font-semibold leading-snug text-gray-800">{COURSE_SUB}.</p>
      <p className="mt-4 max-w-[62ch] text-[19px] leading-relaxed text-gray-600">Start with the introduction, then take the five chapters in order. Each lesson has charts, exercises and a quiz. This is an educational platform, not a signal service: you learn to develop, test and question your own ideas.</p>
      <button onClick={() => go('intro')} className="mt-8 flex w-full flex-wrap items-center justify-between gap-4 rounded-3xl bg-blue-600 p-6 text-left text-white shadow-sm hover:bg-blue-700">
        <span><span className="block text-[13px] font-bold uppercase tracking-wide text-blue-100">Start here · Introduction</span><span className="mt-1 block text-[24px] font-bold tracking-tight">The big ideas and their history</span><span className="mt-1 block text-[15px] text-blue-50">The five-stage trading process, six ideas the course is built on, and a timeline of who discovered them.</span></span>
        <span className="rounded-full bg-white px-5 py-2.5 text-[15px] font-semibold text-blue-700">Begin →</span>
      </button>
      <div className="mt-4 grid gap-4">
        {CHAPTERS.map(c => {
          const pages = PAGES.filter(p => p.ch === c.ch)
          const done = pages.filter(p => p.quiz && (prog.quiz[p.quiz] ?? 0) >= 80).length, quizzes = pages.filter(p => p.quiz).length
          return (
            <div key={c.ch} className="grid gap-4 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div>
                <div className="text-[13px] font-bold uppercase tracking-wide text-gray-500">Chapter {c.ch} · {c.weeks}</div>
                <h2 className="mt-1 text-[24px] font-bold tracking-tight">{c.title}</h2>
                <p className="mt-2 text-[15px] text-gray-600">{c.blurb}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button onClick={() => go(pages[0].id)} className="min-h-[44px] rounded-full bg-blue-600 px-6 font-semibold text-white">Start chapter {c.ch}</button>
                  {quizzes > 0 && <span className="text-[14px] text-gray-500">{done} of {quizzes} quizzes passed</span>}
                </div>
              </div>
              <ul className="grid content-start gap-0.5">
                {pages.map(p => (
                  <li key={p.id}><button onClick={() => go(p.id)} className="flex min-h-[40px] w-full items-center gap-3 rounded-xl px-2 text-left hover:bg-gray-50">
                    <span className="w-[34px] shrink-0 text-[13px] font-semibold text-gray-500">{p.n}</span><span className="flex-1 text-[15px] font-medium">{p.title}</span>
                    {p.quiz && prog.quiz[p.quiz] != null && <span className={`text-[13px] font-semibold ${prog.quiz[p.quiz] >= 80 ? 'text-emerald-700' : 'text-amber-700'}`}>{prog.quiz[p.quiz]}%</span>}
                  </button></li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {([['Beginner', 'Price movement, trends, candlesticks and company basics.', 'Lessons 1.1, 1.2, 1.4, 2.6'], ['Intermediate', 'Structure, support and resistance, timeframes, indicators, risk and journaling.', 'Most of Chapters 1, 2 and 4'], ['Advanced', 'Rules, testing, robustness, going live.', 'Lesson 1.8, Chapters 3 and 5']] as const).map(([l, t, w]) => (
          <div key={l} className="rounded-3xl bg-gray-50 p-5"><LevelBadge level={l} /><p className="mt-2 text-[15px] text-gray-800">{t}</p><p className="mt-1 text-[13px] text-gray-500">{w}</p></div>
        ))}
      </div>
      <p className="mt-6 text-[14px] text-gray-500">Each concept has a definition, why it matters, a chart, a real-world scenario, a practical exercise and common mistakes. Your progress is saved in this browser only.</p>
    </div>
  )
}

export default function Academy() {
  const [id, setId] = useState(readHash() || 'home')
  const [level, setLevel] = useState<Level | 'All'>('All')
  const [menu, setMenu] = useState(false)
  const prog = useProgress()
  useEffect(() => { const f = () => { setId(readHash() || 'home'); window.scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const go = (x: string) => { location.hash = x; setMenu(false) }
  const i = PAGES.findIndex(p => p.id === id); const page = PAGES[i]
  const nav = (
    <nav aria-label="Course" className="grid gap-4">
      <button onClick={() => go('home')} className={`min-h-[40px] rounded-xl px-3 text-left text-[15px] font-semibold ${id === 'home' ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-100'}`}>Course home</button>
      <button onClick={() => go('intro')} aria-current={id === 'intro' ? 'page' : undefined} className={`flex min-h-[38px] w-full items-center gap-2 rounded-xl px-3 text-left text-[14px] ${id === 'intro' ? 'bg-blue-50 font-semibold text-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}><span className="w-[28px] shrink-0 text-gray-500">★</span><span className="flex-1">Introduction: the big ideas</span>{prog.quiz['q-intro'] != null && <span className={`h-2 w-2 rounded-full ${prog.quiz['q-intro'] >= 80 ? 'bg-emerald-500' : 'bg-amber-500'}`} />}</button>
      {CHAPTERS.map(c => (
        <div key={c.ch}>
          <div className="mb-1 px-3 text-[12px] font-bold uppercase tracking-wide text-gray-500">Chapter {c.ch}: {c.title.split(':')[0]}</div>
          {PAGES.filter(p => p.ch === c.ch).map(p => {
            const score = p.quiz ? prog.quiz[p.quiz] : undefined
            return (
              <button key={p.id} onClick={() => go(p.id)} aria-current={id === p.id ? 'page' : undefined} className={`flex min-h-[38px] w-full items-center gap-2 rounded-xl px-3 text-left text-[14px] ${id === p.id ? 'bg-blue-50 font-semibold text-blue-700' : 'text-gray-700 hover:bg-gray-100'}`}>
                <span className="w-[28px] shrink-0 text-gray-500">{p.n}</span><span className="flex-1">{p.title}</span>
                {score != null && <span className={`h-2 w-2 rounded-full ${score >= 80 ? 'bg-emerald-500' : 'bg-amber-500'}`} title={`Quiz ${score}%`} />}
              </button>
            )
          })}
        </div>
      ))}
      <label className="grid gap-1 px-3 text-[13px] font-semibold text-gray-600">Show concepts up to
        <select value={level} onChange={e => setLevel(e.target.value as any)} className="min-h-[40px] rounded-xl border border-gray-300 bg-white px-2 text-[14px] font-normal">
          <option value="All">All levels</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option>
        </select>
      </label>
    </nav>
  )
  return (
    <LevelCtx.Provider value={level}>
      <div className="min-h-full bg-white text-gray-900">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-gray-200 bg-white/90 px-4 py-2 backdrop-blur">
          <button className="min-h-[40px] rounded-lg border border-gray-300 px-3 text-[14px] lg:hidden" onClick={() => setMenu(!menu)} aria-expanded={menu}>Lessons</button>
          <BackToSite section="course" />
          <button onClick={() => go('home')} className="text-[16px] font-bold tracking-tight">Ri<span className="text-blue-600">G</span> · {COURSE_NAME}</button>
          <span className="hidden truncate text-[14px] text-gray-500 sm:inline">{page ? (page.ch === 0 ? `Introduction: ${page.title}` : `Chapter ${page.ch} · Lesson ${page.n}: ${page.title}`) : COURSE_NAME}</span>
        </header>
        <div className="mx-auto flex max-w-[1240px]">
          <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-[290px] shrink-0 overflow-y-auto border-r border-gray-100 p-4 lg:block">{nav}</aside>
          {menu && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setMenu(false)}><div className="h-full w-[300px] overflow-y-auto bg-white p-4" onClick={e => e.stopPropagation()}>{nav}</div></div>}
          <main className="min-w-0 flex-1 px-4 py-8 sm:px-8">
            {page ? <page.C key={page.id} /> : <Home go={go} />}
            {page && (
              <div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-gray-200 pt-6">
                {i > 0 ? <button className="min-h-[44px] text-[16px] font-semibold text-blue-700" onClick={() => go(PAGES[i - 1].id)}>← {PAGES[i - 1].ch === 0 ? 'Introduction' : PAGES[i - 1].n + ' ' + PAGES[i - 1].title}</button> : <button className="min-h-[44px] text-[16px] font-semibold text-blue-700" onClick={() => go('home')}>← Course home</button>}
                {i < PAGES.length - 1 && <button className="min-h-[44px] text-[16px] font-semibold text-blue-700" onClick={() => go(PAGES[i + 1].id)}>{PAGES[i + 1].n} {PAGES[i + 1].title} →</button>}
              </div>
            )}
            <p className="mt-10 text-[13px] text-gray-400">Education only, not financial advice. Real charts use daily prices from Google Finance via the RiG Investors sheet. Charts by TradingView Lightweight Charts.</p>
          </main>
        </div>
      </div>
    </LevelCtx.Provider>
  )
}
