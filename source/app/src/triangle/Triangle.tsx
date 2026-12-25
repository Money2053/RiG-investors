import { useEffect, useState, type ComponentType } from 'react'
import { useProgress, LevelBadge, type Level } from '../academy/components/Learn'
import { M1Intro, M2Structure, M2C1, M2C2, M2C3, M2Summary, M3T2, M4Assignments, M4Final } from './content'
import BackToSite from '../academy/components/BackToSite'

export const TRI_NAME = 'Triangle Theory'
export const TRI_SUB = 'Trading the A-B-C-D-E triangle: structure, three conditions and measured reversal zones'

interface Page { id: string; m: number; n: string; title: string; level: Level; quiz?: string; C: ComponentType }
const MODULES = [
  { m: 1, title: 'Foundations', blurb: 'Points A to E, supply and demand legs, projections and reversal zones.' },
  { m: 2, title: 'Triangle 1: descending triangle', blurb: 'Build the structure, validate it, and trade Conditions 1, 2 and 3.' },
  { m: 3, title: 'Triangle 2: the mirror structure', blurb: 'The D-C-B-A shape and Condition 1 on real charts.' },
  { m: 4, title: 'Assignments and assessment', blurb: 'Your charts, written answers, practice cases and the final quiz.' }
]
export const PAGES: Page[] = [
  { id: 't1-1', m: 1, n: '1.1', title: 'How triangle theory works', level: 'Beginner', quiz: 'q-tri-1', C: M1Intro },
  { id: 't2-1', m: 2, n: '2.1', title: 'Build the structure', level: 'Beginner', quiz: 'q-tri-2', C: M2Structure },
  { id: 't2-2', m: 2, n: '2.2', title: 'Condition 1: buy the breakdown', level: 'Intermediate', quiz: 'q-tri-c1', C: M2C1 },
  { id: 't2-3', m: 2, n: '2.3', title: 'Condition 2: sell at demand', level: 'Intermediate', quiz: 'q-tri-c2', C: M2C2 },
  { id: 't2-4', m: 2, n: '2.4', title: 'Condition 3: deep retracement buy', level: 'Advanced', quiz: 'q-tri-c3', C: M2C3 },
  { id: 't2-5', m: 2, n: '2.5', title: 'Compare, calculate, practise', level: 'Intermediate', quiz: 'q-tri-3', C: M2Summary },
  { id: 't3-1', m: 3, n: '3.1', title: 'Triangle 2: the mirror structure', level: 'Intermediate', quiz: 'q-tri-4', C: M3T2 },
  { id: 't4-1', m: 4, n: '4.1', title: 'Assignments', level: 'Intermediate', C: M4Assignments },
  { id: 't4-2', m: 4, n: '4.2', title: 'Final assessment', level: 'Advanced', quiz: 'q-tri-final', C: M4Final }
]

function Home({ go }: { go: (id: string) => void }) {
  const prog = useProgress()
  return (
    <div>
      <div className="mb-2 text-[14px] font-semibold text-violet-700">RiG Investors · second course</div>
      <h1 className="text-[38px] font-bold leading-tight tracking-tight text-gray-900 sm:text-[52px]">{TRI_NAME}</h1>
      <p className="mt-2 max-w-[44ch] text-[22px] font-semibold leading-snug text-gray-800">{TRI_SUB}.</p>
      <p className="mt-4 max-w-[62ch] text-[18px] leading-relaxed text-gray-600">A focused method course, separate from Read, Test, Trade. Four modules, built from the class notes and assignment charts, with interactive triangles, a zone calculator and practice cases.</p>
      <button onClick={() => go('t1-1')} className="mt-6 min-h-[48px] rounded-full bg-violet-600 px-7 text-[17px] font-semibold text-white hover:bg-violet-700">Start the course</button>
      <div className="mt-8 grid gap-4">
        {MODULES.map(mo => {
          const pages = PAGES.filter(p => p.m === mo.m)
          return (
            <div key={mo.m} className="grid gap-4 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div>
                <div className="text-[13px] font-bold uppercase tracking-wide text-gray-500">Module {mo.m}</div>
                <h2 className="mt-1 text-[24px] font-bold tracking-tight">{mo.title}</h2>
                <p className="mt-2 text-[15px] text-gray-600">{mo.blurb}</p>
              </div>
              <ul className="grid content-start gap-0.5">
                {pages.map(p => (
                  <li key={p.id}><button onClick={() => go(p.id)} className="flex min-h-[40px] w-full items-center gap-3 rounded-xl px-2 text-left hover:bg-gray-50">
                    <span className="w-[34px] shrink-0 text-[13px] font-semibold text-gray-500">{p.n}</span><span className="flex-1 text-[15px] font-medium">{p.title}</span><LevelBadge level={p.level} />
                    {p.quiz && prog.quiz[p.quiz] != null && <span className={`text-[13px] font-semibold ${prog.quiz[p.quiz] >= 80 ? 'text-emerald-700' : 'text-amber-700'}`}>{prog.quiz[p.quiz]}%</span>}
                  </button></li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
      <p className="mt-6 text-[14px] text-gray-500">Education only, not financial advice. Practise on a demo account first. Progress and written answers are saved in this browser only.</p>
    </div>
  )
}

const readHash = () => location.hash.slice(1)

export default function Triangle() {
  const [id, setId] = useState(readHash() || 'home')
  const [menu, setMenu] = useState(false)
  const prog = useProgress()
  useEffect(() => { const f = () => { setId(readHash() || 'home'); window.scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const go = (x: string) => { location.hash = x; setMenu(false) }
  const i = PAGES.findIndex(p => p.id === id), page = PAGES[i]
  const nav = (
    <nav className="grid gap-3" aria-label="Triangle Theory lessons">
      <button onClick={() => go('home')} className={`min-h-[40px] rounded-xl px-3 text-left text-[15px] font-semibold ${id === 'home' ? 'bg-violet-50 text-violet-700' : 'hover:bg-gray-100'}`}>Course home</button>
      {MODULES.map(mo => (
        <div key={mo.m}>
          <div className="mb-1 px-3 text-[12px] font-bold uppercase tracking-wide text-gray-500">Module {mo.m}: {mo.title}</div>
          {PAGES.filter(p => p.m === mo.m).map(p => {
            const sc = p.quiz ? prog.quiz[p.quiz] : undefined
            return (
              <button key={p.id} onClick={() => go(p.id)} aria-current={id === p.id ? 'page' : undefined} className={`flex min-h-[38px] w-full items-center gap-2 rounded-xl px-3 text-left text-[14px] ${id === p.id ? 'bg-violet-50 font-semibold text-violet-700' : 'text-gray-700 hover:bg-gray-100'}`}>
                <span className="w-[28px] shrink-0 text-gray-500">{p.n}</span><span className="flex-1">{p.title}</span>
                {sc != null && <span className={`h-2 w-2 rounded-full ${sc >= 80 ? 'bg-emerald-500' : 'bg-amber-500'}`} title={`Quiz ${sc}%`} />}
              </button>
            )
          })}
        </div>
      ))}
    </nav>
  )
  return (
    <div className="min-h-full bg-white text-gray-900">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-gray-200 bg-white/90 px-4 py-2 backdrop-blur">
        <button className="min-h-[40px] rounded-lg border border-gray-300 px-3 text-[14px] lg:hidden" onClick={() => setMenu(!menu)} aria-expanded={menu}>Lessons</button>
        <BackToSite section="triangle" />
        <button onClick={() => go('home')} className="text-[16px] font-bold tracking-tight">Ri<span className="text-violet-600">G</span> · {TRI_NAME}</button>
        <span className="hidden truncate text-[14px] text-gray-500 sm:inline">{page ? `Module ${page.m} · Lesson ${page.n}: ${page.title}` : 'Course home'}</span>
      </header>
      <div className="mx-auto flex max-w-[1240px]">
        <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-[290px] shrink-0 overflow-y-auto border-r border-gray-100 p-4 lg:block">{nav}</aside>
        {menu && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setMenu(false)}><div className="h-full w-[300px] overflow-y-auto bg-white p-4" onClick={e => e.stopPropagation()}>{nav}</div></div>}
        <main className="min-w-0 flex-1 px-4 py-8 sm:px-8">
          {page ? <page.C key={page.id} /> : <Home go={go} />}
          {page && (
            <div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-gray-200 pt-6">
              <button className="min-h-[44px] text-[16px] font-semibold text-violet-700" onClick={() => go(i > 0 ? PAGES[i - 1].id : 'home')}>← {i > 0 ? `${PAGES[i - 1].n} ${PAGES[i - 1].title}` : 'Course home'}</button>
              {i < PAGES.length - 1 && <button className="min-h-[44px] text-[16px] font-semibold text-violet-700" onClick={() => go(PAGES[i + 1].id)}>{PAGES[i + 1].n} {PAGES[i + 1].title} →</button>}
            </div>
          )}
          <p className="mt-10 text-[13px] text-gray-400">Triangle Theory · RiG Investors. Education only, not financial advice. Example charts are from the course's class notes and assignments. Charts by TradingView Lightweight Charts.</p>
        </main>
      </div>
    </div>
  )
}
