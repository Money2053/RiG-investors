import { useEffect, useState } from 'react'
import { useProgress, LevelBadge } from '../academy/components/Learn'
import { COURSES } from './courses'
import BackToSite from '../academy/components/BackToSite'

const readHash = () => location.hash.slice(1)

export default function LearnApp() {
  const [id, setId] = useState(readHash() || 'home')
  const [menu, setMenu] = useState(false)
  const prog = useProgress()
  useEffect(() => { const f = () => { setId(readHash() || 'home'); window.scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const go = (x: string) => { location.hash = x; setMenu(false) }
  const course = COURSES.find(c => id === c.id || id.startsWith(c.id + '-'))
  const li = course ? course.lessons.findIndex(l => l.id === id) : -1
  const lesson = course && li >= 0 ? course.lessons[li] : null
  const passed = (c: typeof COURSES[number]) => c.lessons.filter(l => (prog.quiz[l.quiz] ?? 0) >= 80).length

  const nav = (
    <nav className="grid gap-3" aria-label="Market courses">
      <button onClick={() => go('home')} className={`min-h-[40px] rounded-xl px-3 text-left text-[15px] font-semibold ${id === 'home' ? 'bg-gray-100' : 'hover:bg-gray-100'}`}>All market courses</button>
      {COURSES.map(c => (
        <div key={c.id}>
          <button onClick={() => go(c.id)} className="mb-1 px-3 text-left text-[12px] font-bold uppercase tracking-wide" style={{ color: c.color }}>{c.name}</button>
          {c.lessons.map(l => {
            const sc = prog.quiz[l.quiz]
            return (
              <button key={l.id} onClick={() => go(l.id)} aria-current={id === l.id ? 'page' : undefined} className={`flex min-h-[38px] w-full items-center gap-2 rounded-xl px-3 text-left text-[14px] ${id === l.id ? 'bg-gray-100 font-semibold' : 'text-gray-700 hover:bg-gray-100'}`}>
                <span className="w-[22px] shrink-0 text-gray-500">{l.n}</span><span className="flex-1">{l.title}</span>
                {sc != null && <span className={`h-2 w-2 rounded-full ${sc >= 80 ? 'bg-emerald-500' : 'bg-amber-500'}`} title={`Quiz ${sc}%`} />}
              </button>
            )
          })}
        </div>
      ))}
    </nav>
  )

  const Home = () => (
    <div>
      <div className="mb-2 text-[14px] font-semibold text-teal-700">RiG Investors · Education</div>
      <h1 className="text-[38px] font-bold leading-tight tracking-tight sm:text-[52px]">Understand the market</h1>
      <p className="mt-3 max-w-[62ch] text-[19px] leading-relaxed text-gray-600">Five courses on how markets actually work: the plumbing of trading, the economy that moves prices, the top five concepts of technical analysis, a full price action trading course, and the basics of long-term investing. Each lesson has a calculator or simulator and a quiz.</p>
      <div className="mt-8 grid gap-4">
        {COURSES.map(c => (
          <div key={c.id} className="grid gap-4 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div>
              <div className="text-[13px] font-bold uppercase tracking-wide" style={{ color: c.color }}>{c.lessons.length} lessons</div>
              <h2 className="mt-1 text-[26px] font-bold tracking-tight">{c.name}</h2>
              <p className="mt-2 text-[15px] text-gray-600">{c.sub}.</p>
              <div className="mt-3 flex flex-wrap items-center gap-3"><button onClick={() => go(c.lessons[0].id)} className="min-h-[44px] rounded-full px-6 font-semibold text-white" style={{ background: c.color }}>Start</button><span className="text-[14px] text-gray-500">{passed(c)} of {c.lessons.length} quizzes passed</span></div>
            </div>
            <ul className="grid content-start gap-0.5">
              {c.lessons.map(l => <li key={l.id}><button onClick={() => go(l.id)} className="flex min-h-[40px] w-full items-center gap-3 rounded-xl px-2 text-left hover:bg-gray-50"><span className="w-[20px] text-[13px] font-semibold text-gray-500">{l.n}</span><span className="flex-1 text-[15px] font-medium">{l.title}</span><LevelBadge level={l.level} /></button></li>)}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )

  return (
    <div className="min-h-full bg-white text-gray-900">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-gray-200 bg-white/90 px-4 py-2 backdrop-blur">
        <button className="min-h-[40px] rounded-lg border border-gray-300 px-3 text-[14px] lg:hidden" onClick={() => setMenu(!menu)} aria-expanded={menu}>Lessons</button>
        <BackToSite section="education" />
        <button onClick={() => go('home')} className="text-[16px] font-bold tracking-tight">Ri<span className="text-teal-600">G</span> · Understand the market</button>
        <span className="hidden truncate text-[14px] text-gray-500 sm:inline">{lesson ? `${course!.name} · Lesson ${lesson.n}: ${lesson.title}` : course ? course.name : 'All market courses'}</span>
      </header>
      <div className="mx-auto flex max-w-[1240px]">
        <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-[290px] shrink-0 overflow-y-auto border-r border-gray-100 p-4 lg:block">{nav}</aside>
        {menu && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setMenu(false)}><div className="h-full w-[300px] overflow-y-auto bg-white p-4" onClick={e => e.stopPropagation()}>{nav}</div></div>}
        <main className="min-w-0 flex-1 px-4 py-8 sm:px-8">
          {lesson ? <lesson.C key={lesson.id} /> : course ? (
            <div>
              <div className="text-[13px] font-bold uppercase tracking-wide" style={{ color: course.color }}>Course</div>
              <h1 className="text-[36px] font-bold tracking-tight">{course.name}</h1>
              <p className="mt-2 max-w-[60ch] text-[18px] text-gray-600">{course.sub}.</p>
              <ol className="mt-6 grid gap-2">{course.lessons.map(l => <li key={l.id}><button onClick={() => go(l.id)} className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl border border-gray-200 px-4 text-left hover:bg-gray-50"><span className="font-bold" style={{ color: course.color }}>{l.n}</span><span className="flex-1 text-[16px] font-semibold">{l.title}</span><LevelBadge level={l.level} />{prog.quiz[l.quiz] != null && <span className="text-[13px] font-semibold text-gray-500">{prog.quiz[l.quiz]}%</span>}</button></li>)}</ol>
            </div>
          ) : <Home />}
          {lesson && course && (
            <div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-gray-200 pt-6">
              <button className="min-h-[44px] text-[16px] font-semibold" style={{ color: course.color }} onClick={() => go(li > 0 ? course.lessons[li - 1].id : course.id)}>← {li > 0 ? course.lessons[li - 1].title : course.name}</button>
              {li < course.lessons.length - 1 ? <button className="min-h-[44px] text-[16px] font-semibold" style={{ color: course.color }} onClick={() => go(course.lessons[li + 1].id)}>{course.lessons[li + 1].title} →</button>
                : <button className="min-h-[44px] text-[16px] font-semibold" style={{ color: course.color }} onClick={() => go('home')}>All market courses →</button>}
            </div>
          )}
          <p className="mt-10 text-[13px] text-gray-400">RiG Investors Education. Education only, not financial advice. Rules, rates and tax details change: check official sources such as Skatteverket and your broker before acting.</p>
        </main>
      </div>
    </div>
  )
}
