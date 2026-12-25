import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useProgress, updateProgress, LevelBadge } from '../academy/components/Learn'
import BackToSite from '../academy/components/BackToSite'
import { COURSES, PROGRAM, courseOf, itemsOf, lesson, objectives, fmtMin, fmtHours, type Course, type Item } from './catalog'

// ---------- progress ----------
type Prog = ReturnType<typeof useProgress>
const PASS = 80
const isDone = (it: Item, p: Prog) => it.kind === 'quiz' ? (p.quiz[it.quiz!] ?? 0) >= PASS : !!p.done['edu:' + it.lesson]
const markDone = (lessonId: string, v = true) => updateProgress(s => ({ ...s, done: { ...s.done, ['edu:' + lessonId]: v } }))
function stats(c: Course, p: Prog) {
  const items = itemsOf(c); const done = items.filter(i => isDone(i, p)).length
  const quizzes = items.filter(i => i.kind === 'quiz'); const scored = quizzes.filter(q => p.quiz[q.quiz!] != null)
  const grade = quizzes.length ? Math.round(quizzes.reduce((a, q) => a + (p.quiz[q.quiz!] ?? 0), 0) / quizzes.length) : 0
  const next = items.find(i => !isDone(i, p))
  return { items, done, total: items.length, pct: Math.round(done / items.length * 100), quizzes, scored, grade, next, complete: done === items.length, started: done > 0 || scored.length > 0 }
}
const getName = () => { try { return localStorage.getItem('rig-edu:name') ?? '' } catch { return '' } }
const setNameStore = (v: string) => { try { localStorage.setItem('rig-edu:name', v) } catch { /* unavailable */ } }
const doneDate = (c: Course) => { try { return localStorage.getItem('rig-edu:done:' + c.id) } catch { return null } }

// ---------- routing ----------
const OLD: Record<string, string> = { ch1: 'ch1-l1', ch2: 'ch2-l1', ch3: 'ch3-l1', ch4: 'ch4-l1', ch5: 'ch5-l1', 'ch2-p1': 'ch3-l1', 'ch2-p2': 'ch3-l2', 'ch2-p3': 'ch3-l4', 'ch2-p4': 'ch3-l5', 'ch2-p5': 'ch5-l3' }
type Route = { page: 'program' } | { page: 'mdone'; c: Course; m: number } | { page: 'course'; c: Course } | { page: 'grades'; c: Course } | { page: 'cert'; c: Course } | { page: 'item'; c: Course; it: Item }
function parse(h: string): Route {
  h = decodeURIComponent(h.replace(/^#\/?/, '')); h = OLD[h] ?? h
  const [a, b] = h.split('/')
  if (a === 'done') { const [, cid, mi] = h.split('/'); const c = COURSES.find(x => x.id === cid); if (c && c.modules[+mi]) return { page: 'mdone', c, m: +mi } }
  const byId = (id: string) => COURSES.find(c => c.id === id) ?? (id === 'course' || id === 'academy' ? COURSES.find(c => c.id === 'rtt') : id === 'triangle' ? COURSES.find(c => c.id === 'tri') : undefined)
  if (a === 'course' && b && byId(b)) return { page: 'course', c: byId(b)! }
  if (a === 'grades' && b && byId(b)) return { page: 'grades', c: byId(b)! }
  if (a === 'cert' && b && byId(b)) return { page: 'cert', c: byId(b)! }
  if (byId(a) && !b) return { page: 'course', c: byId(a)! }
  const c = courseOf(a)
  if (c) { const items = itemsOf(c); const it = items.find(i => i.key === (b === 'q' ? a + '/q' : a)) ?? items.find(i => i.lesson === a)!; return { page: 'item', c, it } }
  return { page: 'program' }
}
/** The site page that holds this app in an iframe, if any (same origin). */
const site = (() => { try { const w = window.parent; return w !== window && w.document.getElementById('education') ? w : null } catch { return null } })()
/** Go to a page. Inside the site the parent's address changes (#edu-...), so the browser's Back button returns here step by step. */
const go = (h: string) => {
  const cur = location.hash.replace(/^#\/?/, '')
  if (h === cur) return
  if (site) site.location.hash = 'edu-' + h
  else location.hash = h
}
/** Back: the previous page you were on, or the program page if you arrived here directly. */
const back = () => {
  let st: string[] = []; try { st = JSON.parse(sessionStorage.getItem('rig-edu:trail') || '[]') } catch { /* unavailable */ }
  if (st.length > 1) history.back(); else go('')
}
/** Records each page visited in this tab, so Back knows whether there is somewhere to go back to. */
function trail(h: string) {
  try {
    const st: string[] = JSON.parse(sessionStorage.getItem('rig-edu:trail') || '[]')
    if (st[st.length - 2] === h) st.pop(); else if (st[st.length - 1] !== h) st.push(h)
    sessionStorage.setItem('rig-edu:trail', JSON.stringify(st.slice(-100)))
  } catch { /* unavailable */ }
}
const setLast = (c: Course, key: string) => { try { localStorage.setItem('rig-edu:last:' + c.id, key); localStorage.setItem('rig-edu:lastcourse', c.id) } catch { /* unavailable */ } }
const getLast = (c: Course) => { try { return localStorage.getItem('rig-edu:last:' + c.id) } catch { return null } }
const courseNo = (c: Course) => COURSES.indexOf(c) + 1

/** Where Resume should go: the item you were last on (if not finished), else the first unfinished one. */
function resumeKey(c: Course, p: Prog) {
  const items = itemsOf(c); const last = getLast(c); const li = items.find(i => i.key === last)
  return li && !isDone(li, p) ? li.key : (items.find(i => !isDone(i, p)) ?? items[0]).key
}

// ---------- small pieces ----------
const Bar = ({ pct, color = '#0056d2', h = 8 }: { pct: number; color?: string; h?: number }) => (
  <div className="w-full overflow-hidden rounded-full bg-gray-200" style={{ height: h }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full transition-all" style={{ width: pct + '%', background: color }} /></div>
)
const Check = ({ on }: { on: boolean }) => on
  ? <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white" aria-label="Completed">✓</span>
  : <span className="h-5 w-5 shrink-0 rounded-full border-2 border-gray-300" aria-label="Not completed" />
const KindIcon = ({ k }: { k: Item['kind'] }) => k === 'quiz'
  ? <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-amber-100 text-[13px] font-bold text-amber-800" title="Graded quiz">?</span>
  : <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-100 text-[13px] text-blue-800" title="Lesson">▤</span>
const kindLabel = (it: Item) => it.kind === 'quiz' ? `Graded quiz · ${it.qn} questions · ${fmtMin(it.min)}` : `Lesson · ${fmtMin(it.min)}`
const Chip = ({ children }: { children: ReactNode }) => <span className="rounded-full bg-gray-100 px-3 py-1 text-[14px] font-medium text-gray-800">{children}</span>
const Btn = ({ children, onClick, color = '#0056d2', outline }: { children: ReactNode; onClick: () => void; color?: string; outline?: boolean }) => (
  <button onClick={onClick} className={`min-h-[46px] rounded-md px-6 text-[16px] font-semibold ${outline ? 'border-2 bg-white' : 'text-white'} hover:opacity-90`} style={outline ? { borderColor: color, color } : { background: color }}>{children}</button>
)
function Stat({ k, v }: { k: string; v: ReactNode }) { return <div className="px-5 py-4"><div className="text-[18px] font-bold text-gray-900">{v}</div><div className="text-[14px] text-gray-600">{k}</div></div> }

// ---------- program home ----------
function ProgramPage() {
  const p = useProgress()
  const all = COURSES.map(c => ({ c, s: stats(c, p) }))
  const items = all.reduce((a, x) => a + x.s.total, 0), done = all.reduce((a, x) => a + x.s.done, 0)
  const cur = all.find(x => !x.s.complete)
  const totalMin = COURSES.reduce((a, c) => a + c.min, 0)
  return (
    <div>
      <section className="bg-[#f2f5fa]">
        <div className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8">
          <div className="text-[14px] font-semibold text-gray-600">RiG Investors · Education</div>
          <h1 className="mt-2 max-w-[22ch] text-[36px] font-bold leading-tight tracking-tight text-gray-900 sm:text-[46px]">{PROGRAM.name}</h1>
          <p className="mt-3 max-w-[64ch] text-[18px] leading-relaxed text-gray-700">{PROGRAM.sub}</p>
          <div className="mt-2 text-[15px] text-gray-600">Instructor: <b className="text-gray-900">RiG Investors</b></div>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            {cur ? <Btn onClick={() => { let lc: string | null = null; try { lc = localStorage.getItem('rig-edu:lastcourse') } catch { /* */ } const c2 = all.find(x => x.c.id === lc && !x.s.complete && x.s.started) ?? cur; go(resumeKey(c2.c, p)) }}>{done ? 'Continue learning' : 'Start course 1'}</Btn> : <Btn onClick={() => go('cert/' + COURSES[COURSES.length - 1].id)}>View your certificates</Btn>}
            {done > 0 && cur && <span className="text-[15px] text-gray-700">Next: <b>Course {courseNo(cur.c)}, {cur.c.name}</b> · {cur.s.next!.title}</span>}
          </div>
          {done > 0 && <div className="mt-5 max-w-[520px]"><div className="mb-1 flex justify-between text-[14px] text-gray-700"><span>Program progress</span><span>{done} of {items} items · {Math.round(done / items * 100)}%</span></div><Bar pct={Math.round(done / items * 100)} /></div>}
        </div>
        <div className="mx-auto max-w-[1120px] px-5 pb-8 sm:px-8">
          <div className="grid grid-cols-2 divide-gray-200 rounded-lg border border-gray-200 bg-white shadow-sm sm:grid-cols-5 sm:divide-x">
            <Stat k="course series" v={`${COURSES.length} courses`} /><Stat k="Beginner to Advanced" v="All levels" /><Stat k="of lessons and quizzes" v={fmtHours(totalMin).replace('About ', '~')} /><Stat k="learn at your own pace" v="Flexible schedule" /><Stat k="for each course you finish" v="Certificate" />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="rounded-lg border border-gray-200 p-6">
            <h2 className="text-[22px] font-bold">What you'll learn</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">{PROGRAM.outcomes.map(o => <li key={o} className="flex gap-3 text-[15px] text-gray-800"><span className="font-bold text-emerald-700">✓</span>{o}</li>)}</ul>
          </section>
          <section className="rounded-lg border border-gray-200 p-6">
            <h2 className="text-[22px] font-bold">Skills you'll gain</h2>
            <div className="mt-4 flex flex-wrap gap-2">{PROGRAM.skills.map(s => <Chip key={s}>{s}</Chip>)}</div>
          </section>
        </div>

        <h2 className="mt-12 text-[26px] font-bold tracking-tight">Courses in this program</h2>
        <p className="mt-1 text-[16px] text-gray-600">Take them in this order. Each course builds on the ones before it.</p>
        <ol className="mt-6 grid gap-4">
          {all.map(({ c, s }, i) => (
            <li key={c.id} className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="grid gap-4 md:grid-cols-[56px_minmax(0,1fr)_220px] md:items-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full text-[20px] font-bold text-white" style={{ background: c.color }}>{i + 1}</div>
                <div>
                  <div className="text-[13px] font-semibold uppercase tracking-wide text-gray-500">Course {i + 1} · {c.level} · {c.modules.length} modules · {fmtHours(c.min).toLowerCase()}</div>
                  <button onClick={() => go('course/' + c.id)} className="mt-1 text-left text-[21px] font-bold tracking-tight text-gray-900 hover:underline">{c.name}</button>
                  <p className="mt-1 text-[15px] text-gray-600">{c.tagline}.</p>
                  {s.started && <div className="mt-3 max-w-[420px]"><div className="mb-1 flex justify-between text-[13px] text-gray-600"><span>{s.complete ? 'Completed' : 'In progress'}</span><span>{s.pct}%</span></div><Bar pct={s.pct} color={s.complete ? '#047857' : c.color} h={6} /></div>}
                </div>
                <div className="flex flex-wrap gap-2 md:justify-end">
                  <Btn outline color={c.color} onClick={() => go('course/' + c.id)}>View course</Btn>
                  {s.started && !s.complete && <Btn color={c.color} onClick={() => go(resumeKey(c, p))}>Resume</Btn>}
                  {s.complete && <Btn color="#047857" onClick={() => go('cert/' + c.id)}>Certificate</Btn>}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <h2 className="mt-12 text-[26px] font-bold tracking-tight">How it works</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[['Learn', 'Short lessons with annotated real charts, calculators and simulators.'], ['Practise', 'Every lesson has exercises. Do them before you move on.'], ['Pass the quizzes', `Each graded quiz needs ${PASS}% to pass. Retake it as often as you like.`], ['Earn a certificate', 'Finish every lesson and pass every quiz to complete a course.']].map(([t, d], i) => (
            <li key={t} className="rounded-lg bg-gray-50 p-5"><div className="text-[14px] font-bold text-[#0056d2]">Step {i + 1}</div><div className="mt-1 text-[18px] font-bold">{t}</div><p className="mt-1 text-[15px] text-gray-600">{d}</p></li>
          ))}
        </ol>
        <p className="mt-8 text-[13px] text-gray-500">Progress, quiz scores and certificates are saved in this browser only. Certificates are a record of completion from RiG Investors, not an accredited qualification. Education only, not financial advice.</p>
      </div>
    </div>
  )
}

// ---------- course landing page ----------
function CoursePage({ c }: { c: Course }) {
  const p = useProgress(); const s = stats(c, p)
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]))
  const toggle = (i: number) => setOpen(o => { const n = new Set(o); n.has(i) ? n.delete(i) : n.add(i); return n })
  const n = courseNo(c); const lessons = c.modules.reduce((a, m) => a + m.lessons.length, 0)
  return (
    <div>
      <section className="bg-[#f2f5fa]">
        <div className="mx-auto max-w-[1120px] px-5 py-8 sm:px-8">
          <nav className="text-[14px] text-gray-600" aria-label="Breadcrumb"><button className="hover:underline" onClick={() => go('')}>{PROGRAM.name}</button> › <span className="text-gray-900">Course {n}</span></nav>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[13px] font-semibold ring-1 ring-gray-200" style={{ color: c.color }}>Course {n} of {COURSES.length} in the program</div>
          <h1 className="mt-3 max-w-[24ch] text-[34px] font-bold leading-tight tracking-tight text-gray-900 sm:text-[44px]">{c.name}</h1>
          <p className="mt-2 max-w-[60ch] text-[18px] text-gray-700">{c.tagline}.</p>
          <div className="mt-2 text-[15px] text-gray-600">Instructor: <b className="text-gray-900">RiG Investors</b></div>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            {s.complete ? <Btn color="#047857" onClick={() => go('cert/' + c.id)}>View certificate</Btn> : <Btn color={c.color} onClick={() => go(resumeKey(c, p))}>{s.started ? 'Resume course' : 'Start course'}</Btn>}
            {s.started && <button className="text-[15px] font-semibold hover:underline" style={{ color: c.color }} onClick={() => go('grades/' + c.id)}>Grades</button>}
          </div>
          {s.started && <div className="mt-5 max-w-[520px]"><div className="mb-1 flex justify-between text-[14px] text-gray-700"><span>Your progress</span><span>{s.done} of {s.total} items · {s.pct}%</span></div><Bar pct={s.pct} color={s.complete ? '#047857' : c.color} /></div>}
        </div>
        <div className="mx-auto max-w-[1120px] px-5 pb-8 sm:px-8">
          <div className="grid grid-cols-2 rounded-lg border border-gray-200 bg-white shadow-sm sm:grid-cols-5 sm:divide-x sm:divide-gray-200">
            <Stat k={`${lessons} lessons`} v={`${c.modules.length} modules`} /><Stat k="level" v={c.level} /><Stat k="of lessons and quizzes" v={fmtHours(c.min)} /><Stat k="suggested pace" v={c.pace.split(' at ')[0]} /><Stat k="when you finish" v="Certificate" />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="grid content-start gap-8">
            <section className="rounded-lg border border-gray-200 p-6">
              <h2 className="text-[22px] font-bold">What you'll learn</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">{c.outcomes.map(o => <li key={o} className="flex gap-3 text-[15px] text-gray-800"><span className="font-bold text-emerald-700">✓</span>{o}</li>)}</ul>
            </section>
            <section>
              <h2 className="text-[22px] font-bold">About this course</h2>
              <p className="mt-3 max-w-[70ch] text-[16px] leading-relaxed text-gray-700">{c.description}</p>
              {c.note && <p className="mt-3 max-w-[70ch] rounded-lg bg-amber-50 p-4 text-[15px] leading-relaxed text-amber-900">{c.note}</p>}
              {c.credit && <p className="mt-3 text-[14px] text-gray-500">{c.credit}</p>}
            </section>
            <section>
              <h2 className="text-[22px] font-bold">There are {c.modules.length} modules in this course</h2>
              <div className="mt-4 divide-y divide-gray-200 rounded-lg border border-gray-200">
                {c.modules.map((m, i) => {
                  const lessonsN = m.items.filter(x => x.kind === 'lesson').length, quizN = m.items.filter(x => x.kind === 'quiz').length
                  const mDone = m.items.filter(x => isDone(x, p)).length
                  return (
                    <div key={i}>
                      <button onClick={() => toggle(i)} aria-expanded={open.has(i)} className="flex w-full items-start gap-4 p-5 text-left hover:bg-gray-50">
                        <div className="flex-1">
                          <div className="text-[13px] font-semibold uppercase tracking-wide text-gray-500">Module {i + 1} · {fmtMin(m.min)}{mDone ? ` · ${mDone} of ${m.items.length} done` : ''}</div>
                          <div className="mt-1 text-[19px] font-bold text-gray-900">{m.title}</div>
                          <p className="mt-1 text-[15px] text-gray-600">{m.blurb}</p>
                          <div className="mt-2 text-[14px] text-gray-500">What's included: {lessonsN} {lessonsN === 1 ? 'lesson' : 'lessons'}{quizN ? `, ${quizN} graded ${quizN === 1 ? 'quiz' : 'quizzes'}` : ''}</div>
                        </div>
                        <span className="mt-1 text-[22px] text-gray-500">{open.has(i) ? '−' : '+'}</span>
                      </button>
                      {open.has(i) && (
                        <ul className="px-5 pb-5">
                          {m.items.map(it => (
                            <li key={it.key}>
                              <button onClick={() => go(it.key)} className="flex w-full items-start gap-3 rounded-md px-2 py-2.5 text-left hover:bg-gray-50">
                                <KindIcon k={it.kind} />
                                <span className="flex-1"><span className="block text-[15px] font-semibold text-gray-900">{it.title}</span><span className="block text-[13px] text-gray-500">{kindLabel(it)}</span>
                                  {it.kind === 'lesson' && objectives(it.lesson).length > 0 && <span className="mt-1 block text-[13px] text-gray-600">{objectives(it.lesson).slice(0, 3).join(' · ')}</span>}
                                </span>
                                <Check on={isDone(it, p)} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          </div>
          <aside className="grid content-start gap-6">
            <section className="rounded-lg border border-gray-200 p-6">
              <h2 className="text-[18px] font-bold">Skills you'll gain</h2>
              <div className="mt-3 flex flex-wrap gap-2">{c.skills.map(x => <Chip key={x}>{x}</Chip>)}</div>
            </section>
            <section className="rounded-lg border border-gray-200 p-6 text-[15px] text-gray-700">
              <h2 className="text-[18px] font-bold text-gray-900">Details to know</h2>
              <dl className="mt-3 grid gap-3">
                <div><dt className="font-semibold text-gray-900">Recommended before this course</dt><dd>{c.prereq}</dd></div>
                <div><dt className="font-semibold text-gray-900">Suggested pace</dt><dd>{c.pace}</dd></div>
                <div><dt className="font-semibold text-gray-900">Assessment</dt><dd>{s.quizzes.length} graded quizzes, {PASS}% to pass each</dd></div>
                <div><dt className="font-semibold text-gray-900">Certificate</dt><dd>When every lesson is done and every quiz passed</dd></div>
              </dl>
            </section>
            <section className="rounded-lg border border-gray-200 p-6">
              <h2 className="text-[18px] font-bold">In this program</h2>
              <ol className="mt-3 grid gap-1 text-[15px]">{COURSES.map((x, k) => <li key={x.id}><button onClick={() => go('course/' + x.id)} className={`w-full rounded px-2 py-1.5 text-left hover:bg-gray-50 ${x === c ? 'font-bold' : 'text-gray-700'}`}>{k + 1}. {x.name}</button></li>)}</ol>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}

// ---------- course player ----------
function Player({ c, it }: { c: Course; it: Item }) {
  const p = useProgress(); const s = stats(c, p)
  const items = s.items; const idx = items.findIndex(x => x.key === it.key)
  const L = lesson(it.lesson)!
  const [menu, setMenu] = useState(false)
  const mi = c.modules.findIndex(m => m.items.includes(it))
  const mod = c.modules[mi]; const mIdx = mod.items.indexOf(it)
  const mDone = mod.items.filter(x => isDone(x, p)).length
  const [openMods, setOpenMods] = useState<Set<number>>(() => new Set([mi]))
  useEffect(() => { setOpenMods(o => o.has(mi) ? o : new Set([...o, mi])) }, [mi])
  const [toc, setToc] = useState<{ id: string; text: string }[]>([])
  useEffect(() => {
    setMenu(false); setLast(c, it.key)
    const t1 = setTimeout(() => {
      const hs = [...document.querySelectorAll('#lesson-body h2')] as HTMLElement[]
      setToc(hs.map((h, i) => { if (!h.id) h.id = 'sec-' + i; h.style.scrollMarginTop = '120px'; return { id: h.id, text: h.textContent || '' } }))
      if (it.kind === 'quiz') document.getElementById(it.quiz!)?.scrollIntoView({ block: 'start' })
    }, 250)
    if (it.kind !== 'quiz') window.scrollTo(0, 0)
    return () => clearTimeout(t1)
  }, [it.key])
  const next = items[idx + 1], prev = items[idx - 1]
  const lessonItem = items.find(x => x.kind === 'lesson' && x.lesson === it.lesson)!
  const done = isDone(lessonItem, p)
  const quizItem = items.find(x => x.kind === 'quiz' && x.lesson === it.lesson)
  const finishCourse = () => { if (stats(c, p).complete) { try { if (!localStorage.getItem('rig-edu:done:' + c.id)) localStorage.setItem('rig-edu:done:' + c.id, new Date().toISOString().slice(0, 10)) } catch { /* unavailable */ } } go('grades/' + c.id) }
  const goNext = () => {
    if (it.kind === 'lesson') markDone(it.lesson)
    if (!next) return finishCourse()
    const nm = c.modules.findIndex(m => m.items.includes(next))
    if (nm !== mi) go(`done/${c.id}/${mi}`)    // a short "module complete" stop before the next module
    else go(next.key)
  }
  const toggleMod = (k: number) => setOpenMods(o => { const n = new Set(o); n.has(k) ? n.delete(k) : n.add(k); return n })

  const side = (
    <nav aria-label={`${c.name} contents`} className="text-[14px]">
      <button onClick={() => go('course/' + c.id)} className="text-left text-[13px] font-semibold text-gray-600 hover:underline">← Course {courseNo(c)} overview</button>
      <div className="mt-2 text-[17px] font-bold leading-snug text-gray-900">{c.name}</div>
      <div className="mt-2"><Bar pct={s.pct} color={c.color} h={6} /><div className="mt-1 text-[12px] text-gray-600">{s.done} of {s.total} items complete</div></div>
      <div className="mt-4 grid gap-1">
        {c.modules.map((m, k) => {
          const md = m.items.filter(x => isDone(x, p)).length, open = openMods.has(k)
          return (
            <div key={k} className="rounded-lg">
              <button onClick={() => toggleMod(k)} aria-expanded={open} className={`flex w-full items-start gap-2 rounded-md px-2 py-2 text-left hover:bg-gray-50 ${k === mi ? 'bg-gray-50' : ''}`}>
                <span className="mt-0.5 w-3 text-gray-500">{open ? '▾' : '▸'}</span>
                <span className="flex-1"><span className="block text-[12px] font-bold uppercase tracking-wide text-gray-500">Module {k + 1} · {md}/{m.items.length}</span><span className="block font-semibold leading-snug text-gray-900">{m.title}</span></span>
                {md === m.items.length && <Check on />}
              </button>
              {open && <ul className="mb-2 ml-3 border-l border-gray-200 pl-2">{m.items.map(x => (
                <li key={x.key}><button onClick={() => go(x.key)} aria-current={x.key === it.key ? 'page' : undefined} className={`flex w-full items-start gap-2 rounded-md px-2 py-2 text-left ${x.key === it.key ? 'bg-blue-50' : 'hover:bg-gray-50'}`}>
                  <Check on={isDone(x, p)} />
                  <span className="flex-1"><span className={`block leading-snug ${x.key === it.key ? 'font-semibold text-gray-900' : 'text-gray-800'}`}>{x.title}</span><span className="block text-[12px] text-gray-500">{x.kind === 'quiz' ? `Graded quiz · ${fmtMin(x.min)}${p.quiz[x.quiz!] != null ? ` · best ${p.quiz[x.quiz!]}%` : ''}` : `Lesson · ${fmtMin(x.min)}`}</span></span>
                </button></li>
              ))}</ul>}
            </div>
          )
        })}
      </div>
      <div className="mt-5 grid gap-1 border-t border-gray-200 pt-4"><button onClick={() => go('grades/' + c.id)} className="rounded px-2 py-2 text-left font-semibold hover:bg-gray-50">Grades</button><button onClick={() => go('cert/' + c.id)} className="rounded px-2 py-2 text-left font-semibold hover:bg-gray-50">Certificate</button></div>
    </nav>
  )
  return (
    <div className="mx-auto flex max-w-[1400px]">
      <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-[300px] shrink-0 overflow-y-auto border-r border-gray-200 p-5 lg:block">{side}</aside>
      {menu && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setMenu(false)}><div className="h-full w-[min(330px,88vw)] overflow-y-auto bg-white p-5" onClick={e => e.stopPropagation()}><button onClick={() => setMenu(false)} className="mb-3 min-h-[40px] rounded-md border border-gray-300 px-3 text-[14px] font-semibold">Close ✕</button>{side}</div></div>}
      <main className="min-w-0 flex-1">
        <div className="sticky top-[57px] z-10 border-b border-gray-200 bg-white/95 px-4 py-2 backdrop-blur sm:px-8">
          <div className="flex items-center gap-2 text-[13px] text-gray-600">
            <button className="min-h-[38px] shrink-0 rounded-md border border-gray-300 px-3 font-semibold text-gray-800 lg:hidden" onClick={() => setMenu(true)}>☰ Contents</button>
            <span className="min-w-0 flex-1 truncate"><b className="text-gray-900">Module {mi + 1} of {c.modules.length}:</b> {mod.title}</span>
            <span className="shrink-0 tabular-nums">{mIdx + 1} / {mod.items.length}</span>
          </div>
          <div className="mt-1.5 flex gap-1" aria-hidden="true">{mod.items.map(x => <span key={x.key} className="h-1.5 flex-1 rounded-full" style={{ background: x.key === it.key ? c.color : isDone(x, p) ? '#059669' : '#e5e7eb' }} />)}</div>
        </div>
        <div className="px-4 pt-5 sm:px-8">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-gray-600">
            <span className={`rounded-full px-2.5 py-0.5 font-semibold ${it.kind === 'quiz' ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-800'}`}>{it.kind === 'quiz' ? `Graded quiz · ${PASS}% to pass` : `Lesson · ${fmtMin(it.min)}`}</span>
            <LevelBadge level={L.level} />
            <span>Item {idx + 1} of {items.length} in the course · {mDone} of {mod.items.length} done in this module</span>
          </div>
          {it.kind === 'lesson' && toc.length > 2 && (
            <details className="mt-4 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2">
              <summary className="cursor-pointer py-1 text-[14px] font-semibold text-gray-800">In this lesson: {toc.length} sections</summary>
              <ol className="mb-2 mt-1 grid gap-1 pl-5 text-[14px] text-gray-700" style={{ listStyle: 'decimal' }}>{toc.map(t => <li key={t.id}><button className="text-left hover:underline" onClick={() => document.getElementById(t.id)?.scrollIntoView({ block: 'start', behavior: 'smooth' })}>{t.text}</button></li>)}</ol>
            </details>
          )}
        </div>
        <div id="lesson-body" className="px-4 py-6 sm:px-8"><L.C key={L.id} /></div>
        <div className="sticky bottom-0 z-10 border-t border-gray-200 bg-white/95 px-3 py-2.5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-2">
            {prev ? <button onClick={() => go(prev.key)} aria-label="Previous item" className="min-h-[44px] shrink-0 rounded-md px-3 text-[15px] font-semibold text-gray-700 hover:bg-gray-100">←<span className="hidden sm:inline"> Previous</span></button> : <span className="w-[44px]" />}
            <div className="min-w-0 flex-1 text-center text-[13px] sm:text-[14px]">
              {it.kind === 'lesson'
                ? (done ? <span className="font-semibold text-emerald-700">✓ Completed</span> : <button onClick={() => markDone(it.lesson)} className="min-h-[40px] rounded-md border-2 border-gray-300 px-3 font-semibold text-gray-800 hover:bg-gray-50">Mark complete</button>)
                : (isDone(it, p) ? <span className="font-semibold text-emerald-700">✓ Passed · {p.quiz[it.quiz!]}%</span> : <span className="text-gray-600">{p.quiz[it.quiz!] != null ? `Best ${p.quiz[it.quiz!]}%, need ${PASS}%` : 'Submit the quiz to record a grade'}</span>)}
              {quizItem && it.kind === 'lesson' && <button onClick={() => { markDone(it.lesson); go(quizItem.key) }} className="ml-2 hidden min-h-[40px] rounded-md px-3 font-semibold text-gray-700 hover:bg-gray-100 md:inline">Take the quiz</button>}
            </div>
            <button onClick={goNext} className="min-h-[44px] max-w-[55%] shrink-0 truncate rounded-md px-4 text-[15px] font-semibold text-white" style={{ background: c.color }} title={next ? `Next: ${next.title}` : 'Finish course'}>
              {next ? <><span className="sm:hidden">Next →</span><span className="hidden sm:inline">Next: {next.title} →</span></> : 'Finish course →'}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}

// ---------- module complete ----------
function ModuleDone({ c, m }: { c: Course; m: number }) {
  const p = useProgress()
  const mod = c.modules[m], nextMod = c.modules[m + 1]
  const left = mod.items.filter(x => !isDone(x, p))
  const quizzes = mod.items.filter(x => x.kind === 'quiz')
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return (
    <div className="mx-auto max-w-[760px] px-5 py-10 sm:px-8">
      <div className="text-[14px] font-semibold" style={{ color: c.color }}>Course {courseNo(c)} · {c.name}</div>
      <h1 className="mt-2 text-[30px] font-bold tracking-tight sm:text-[38px]">{left.length ? `Module ${m + 1} almost done` : `Module ${m + 1} complete ✓`}</h1>
      <p className="mt-2 text-[17px] text-gray-700">{mod.title}</p>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-gray-50 p-4"><div className="text-[13px] text-gray-600">Items done</div><div className="text-[24px] font-bold">{mod.items.length - left.length} / {mod.items.length}</div></div>
        <div className="rounded-lg bg-gray-50 p-4"><div className="text-[13px] text-gray-600">Quizzes passed</div><div className="text-[24px] font-bold">{quizzes.filter(q => isDone(q, p)).length} / {quizzes.length}</div></div>
        <div className="col-span-2 rounded-lg bg-gray-50 p-4 sm:col-span-1"><div className="text-[13px] text-gray-600">Course progress</div><div className="text-[24px] font-bold">{stats(c, p).pct}%</div></div>
      </div>
      {left.length > 0 && (
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <div className="font-semibold text-amber-900">Still to do in this module</div>
          <ul className="mt-2 grid gap-1">{left.slice(0, 6).map(x => <li key={x.key}><button onClick={() => go(x.key)} className="text-left text-[15px] text-amber-900 underline">{x.title}</button></li>)}{left.length > 6 && <li className="text-[14px] text-amber-900">and {left.length - 6} more</li>}</ul>
        </div>
      )}
      {nextMod ? (
        <div className="mt-6 rounded-lg border border-gray-200 p-5">
          <div className="text-[13px] font-semibold uppercase tracking-wide text-gray-500">Up next · Module {m + 2} of {c.modules.length} · {fmtMin(nextMod.min)}</div>
          <div className="mt-1 text-[20px] font-bold">{nextMod.title}</div>
          <p className="mt-1 text-[15px] text-gray-600">{nextMod.blurb}</p>
          <div className="mt-4 flex flex-wrap gap-3"><Btn color={c.color} onClick={() => go(nextMod.items[0].key)}>Start Module {m + 2}</Btn><Btn outline color={c.color} onClick={() => go('course/' + c.id)}>Course overview</Btn></div>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap gap-3"><Btn color={c.color} onClick={() => go('grades/' + c.id)}>See your grades</Btn><Btn outline color={c.color} onClick={() => go('course/' + c.id)}>Course overview</Btn></div>
      )}
    </div>
  )
}

// ---------- grades ----------
function GradesPage({ c }: { c: Course }) {
  const p = useProgress(); const s = stats(c, p)
  const left = s.items.filter(i => !isDone(i, p))
  return (
    <div className="mx-auto max-w-[980px] px-5 py-8 sm:px-8">
      <nav className="text-[14px] text-gray-600" aria-label="Breadcrumb"><button className="hover:underline" onClick={() => go('')}>{PROGRAM.name}</button> › <button className="hover:underline" onClick={() => go('course/' + c.id)}>Course {courseNo(c)}: {c.name}</button> › <span className="text-gray-900">Grades</span></nav>
      <h1 className="mt-3 text-[32px] font-bold tracking-tight">Grades</h1>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-gray-200 p-5"><div className="text-[14px] text-gray-600">Course progress</div><div className="mt-1 text-[28px] font-bold">{s.pct}%</div><Bar pct={s.pct} color={c.color} h={6} /></div>
        <div className="rounded-lg border border-gray-200 p-5"><div className="text-[14px] text-gray-600">Quizzes passed</div><div className="mt-1 text-[28px] font-bold">{s.quizzes.filter(q => isDone(q, p)).length} of {s.quizzes.length}</div></div>
        <div className="rounded-lg border border-gray-200 p-5"><div className="text-[14px] text-gray-600">Average quiz score</div><div className="mt-1 text-[28px] font-bold">{s.scored.length ? s.grade + '%' : '–'}</div><div className="text-[13px] text-gray-500">Not-yet-taken quizzes count as 0</div></div>
      </div>
      {s.complete
        ? <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-emerald-50 p-5"><div><div className="text-[18px] font-bold text-emerald-900">You completed {c.name}</div><div className="text-[15px] text-emerald-800">Every lesson done and every quiz passed.</div></div><Btn color="#047857" onClick={() => go('cert/' + c.id)}>View certificate</Btn></div>
        : <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-gray-50 p-5"><div className="text-[15px] text-gray-700">{left.length} {left.length === 1 ? 'item' : 'items'} left to complete the course.</div><Btn color={c.color} onClick={() => go(s.next!.key)}>Continue: {s.next!.title}</Btn></div>}
      <table className="mt-6 w-full border-collapse text-left text-[15px]">
        <thead><tr className="border-b-2 border-gray-200 text-[13px] uppercase tracking-wide text-gray-500"><th className="py-2 pr-3">Graded item</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Best score</th><th className="hidden py-2 sm:table-cell">Weight</th></tr></thead>
        <tbody>{s.quizzes.map(q => {
          const sc = p.quiz[q.quiz!]; const ok = (sc ?? 0) >= PASS
          return (
            <tr key={q.key} className="border-b border-gray-100">
              <td className="py-3 pr-3"><button onClick={() => go(q.key)} className="text-left font-semibold hover:underline">{q.title}</button><div className="text-[13px] text-gray-500">Module {c.modules.findIndex(m => m.items.includes(q)) + 1} · {q.qn} questions</div></td>
              <td className="py-3 pr-3">{sc == null ? <span className="text-gray-500">Not started</span> : ok ? <span className="font-semibold text-emerald-700">Passed</span> : <span className="font-semibold text-amber-700">Try again</span>}</td>
              <td className="py-3 pr-3">{sc == null ? '–' : sc + '%'}</td>
              <td className="hidden py-3 sm:table-cell">{Math.round(100 / s.quizzes.length)}%</td>
            </tr>
          )
        })}</tbody>
      </table>
    </div>
  )
}

// ---------- certificate ----------
function CertPage({ c }: { c: Course }) {
  const p = useProgress(); const s = stats(c, p)
  const [name, setName] = useState(getName)
  useEffect(() => { if (s.complete) { try { if (!localStorage.getItem('rig-edu:done:' + c.id)) localStorage.setItem('rig-edu:done:' + c.id, new Date().toISOString().slice(0, 10)) } catch { /* unavailable */ } } }, [s.complete, c.id])
  const date = doneDate(c) ?? new Date().toISOString().slice(0, 10)
  const nice = new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <div className="mx-auto max-w-[980px] px-5 py-8 sm:px-8">
      <nav className="text-[14px] text-gray-600 print:hidden" aria-label="Breadcrumb"><button className="hover:underline" onClick={() => go('')}>{PROGRAM.name}</button> › <button className="hover:underline" onClick={() => go('course/' + c.id)}>Course {courseNo(c)}: {c.name}</button> › <span className="text-gray-900">Certificate</span></nav>
      {!s.complete ? (
        <div className="mt-6 rounded-lg border border-gray-200 p-6">
          <h1 className="text-[28px] font-bold">Certificate not yet earned</h1>
          <p className="mt-2 text-[16px] text-gray-700">Finish every lesson and pass every graded quiz with {PASS}% or more. You have completed {s.done} of {s.total} items.</p>
          <div className="mt-4 max-w-[480px]"><Bar pct={s.pct} color={c.color} /></div>
          <div className="mt-5"><Btn color={c.color} onClick={() => go(s.next!.key)}>Continue: {s.next!.title}</Btn></div>
        </div>
      ) : (
        <>
          <label className="mt-4 flex flex-wrap items-center gap-3 text-[15px] font-semibold text-gray-700 print:hidden">Name on the certificate
            <input value={name} onChange={e => { setName(e.target.value); setNameStore(e.target.value) }} placeholder="Your full name" className="min-h-[42px] w-[280px] rounded-md border border-gray-300 px-3 font-normal" />
            <button onClick={() => print()} className="min-h-[42px] rounded-md bg-gray-900 px-4 text-white">Print or save as PDF</button>
          </label>
          <div className="mt-6 aspect-[1.414] w-full rounded-lg border-[10px] p-[5%] shadow-sm print:mt-0 print:shadow-none" style={{ borderColor: c.color }}>
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center justify-between"><div className="text-[22px] font-bold tracking-tight">Ri<span style={{ color: c.color }}>G</span> Investors</div><div className="text-[13px] uppercase tracking-[.2em] text-gray-500">Education</div></div>
              <div className="text-center">
                <div className="text-[13px] uppercase tracking-[.3em] text-gray-500">Certificate of completion</div>
                <div className="mt-4 text-[clamp(26px,4.5vw,48px)] font-bold tracking-tight">{name || 'Your name'}</div>
                <div className="mt-3 text-[16px] text-gray-600">has completed</div>
                <div className="mt-2 text-[clamp(22px,3.4vw,36px)] font-bold" style={{ color: c.color }}>{c.name}</div>
                <div className="mt-2 text-[15px] text-gray-600">Course {courseNo(c)} of the {PROGRAM.name} · {c.modules.length} modules · average quiz score {s.grade}%</div>
              </div>
              <div className="flex items-end justify-between text-[14px] text-gray-600"><div><div className="font-semibold text-gray-900">{nice}</div><div>Date completed</div></div><div className="text-right"><div className="font-semibold text-gray-900">RiG Investors</div><div>Instructor</div></div></div>
            </div>
          </div>
          <p className="mt-4 text-[13px] text-gray-500 print:hidden">A record of completion from RiG Investors, not an accredited qualification.</p>
        </>
      )}
    </div>
  )
}

// ---------- app ----------
export default function Edu() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const f = () => {
      setHash(location.hash); const h = location.hash.replace(/^#\/?/, ''); trail(h)
      // a link inside a lesson changed only this frame: keep the site's address in step
      try { if (site && site.location.hash !== '#edu-' + h) site.history.replaceState(null, '', '#edu-' + h) } catch { /* */ }
    }
    trail(location.hash.replace(/^#\/?/, ''))
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f)
  }, [])
  const r = useMemo(() => parse(hash), [hash])
  useEffect(() => { if (r.page !== 'item') window.scrollTo(0, 0) }, [hash])
  const title = r.page === 'program' ? PROGRAM.name : r.c.name
  useEffect(() => { document.title = `${title} · RiG Education` }, [title])
  return (
    <div className="min-h-full bg-white text-gray-900">
      <header className="sticky top-0 z-20 flex h-[57px] items-center gap-3 border-b border-gray-200 bg-white px-4 print:hidden sm:px-6">
        {r.page !== 'program' ? <button onClick={back} className="min-h-[40px] shrink-0 rounded-md border border-gray-300 px-3 text-[14px] font-semibold text-gray-800 hover:bg-gray-50" aria-label="Back to the previous page">← Back</button> : <BackToSite section="education" />}
        <button onClick={() => go('')} className="shrink-0 text-[17px] font-bold tracking-tight">Ri<span className="text-[#0056d2]">G</span> Education</button>
        <span className="hidden text-gray-300 sm:inline">|</span>
        <span className="hidden min-w-0 truncate text-[14px] text-gray-600 sm:inline">{r.page === 'program' ? `${COURSES.length}-course program` : `Course ${courseNo(r.c)}: ${r.c.name}`}</span>
        {r.page !== 'program' && <button onClick={() => go('')} className="ml-auto shrink-0 text-[14px] font-semibold text-[#0056d2] hover:underline">All courses</button>}
      </header>
      {r.page === 'program' && <ProgramPage />}
      {r.page === 'course' && <CoursePage key={r.c.id} c={r.c} />}
      {r.page === 'item' && <Player c={r.c} it={r.it} />}
      {r.page === 'grades' && <GradesPage c={r.c} />}
      {r.page === 'cert' && <CertPage c={r.c} />}
      {r.page === 'mdone' && <ModuleDone key={r.c.id + r.m} c={r.c} m={r.m} />}
    </div>
  )
}
