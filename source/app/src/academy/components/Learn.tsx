import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

// ---------- progress (this browser only) ----------
const KEY = 'rig-academy:v1'
type Progress = { quiz: Record<string, number>; done: Record<string, boolean>; notes: Record<string, string>; tests: { at: string; summary: string }[] }
const empty: Progress = { quiz: {}, done: {}, notes: {}, tests: [] }
function read(): Progress { try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { ...empty } } }
let state = read(); const subs = new Set<() => void>()
export function updateProgress(f: (p: Progress) => Progress) { state = f(state); try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* unavailable */ } subs.forEach(s => s()) }
export function useProgress() { const [, set] = useState(0); useEffect(() => { const f = () => set(x => x + 1); subs.add(f); return () => { subs.delete(f) } }, []); return state }

// ---------- level filter ----------
export type Level = 'Beginner' | 'Intermediate' | 'Advanced'
export const LevelCtx = createContext<Level | 'All'>('All')
const ORDER: Level[] = ['Beginner', 'Intermediate', 'Advanced']
export function LevelBadge({ level }: { level: Level }) {
  const c = level === 'Beginner' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : level === 'Intermediate' ? 'bg-blue-50 text-blue-700 ring-blue-200' : 'bg-amber-50 text-amber-800 ring-amber-200'
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-semibold ring-1 ${c}`}>{level}</span>
}

// ---------- layout pieces ----------
export function LessonHeader({ n, title, level, intro, objectives }: { n: string; title: string; level: Level; intro: ReactNode; objectives: string[] }) {
  return (
    <header className="mb-8">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-[14px] font-semibold text-blue-700">{n}<LevelBadge level={level} /></div>
      <h1 className="text-[32px] font-bold leading-tight tracking-tight text-gray-900 sm:text-[40px]">{title}</h1>
      <div className="mt-3 max-w-[70ch] text-[18px] leading-relaxed text-gray-600">{intro}</div>
      <div className="mt-5 rounded-2xl bg-gray-50 p-5">
        <div className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-gray-500">By the end of this lesson you can</div>
        <ul className="grid gap-1.5 text-[15px] text-gray-800">{objectives.map(o => <li key={o} className="flex gap-2"><span className="text-blue-600">✓</span>{o}</li>)}</ul>
      </div>
    </header>
  )
}

export interface ConceptProps {
  id: string; title: string; level: Level
  definition: ReactNode; why: ReactNode; chart?: ReactNode; scenario: ReactNode; exercise: ReactNode; mistakes: string[]
}

/** Every concept: definition, why it matters, a chart, a real-world scenario, a practical exercise and common mistakes. */
export function Concept(p: ConceptProps) {
  const filter = useContext(LevelCtx)
  const prog = useProgress()
  if (filter !== 'All' && ORDER.indexOf(p.level) > ORDER.indexOf(filter)) return null
  const done = !!prog.done[p.id]
  return (
    <section id={p.id} className="mb-10 scroll-mt-20 rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[24px] font-bold tracking-tight text-gray-900">{p.title}</h2>
        <LevelBadge level={p.level} />
      </div>
      <Block label="Definition" tone="blue">{p.definition}</Block>
      <Block label="Why it matters">{p.why}</Block>
      {p.chart && <div className="my-5 rounded-2xl border border-gray-100 bg-white p-3">{p.chart}</div>}
      <Block label="Real-world scenario">{p.scenario}</Block>
      <Block label="Practical exercise" tone="green">{p.exercise}</Block>
      <Block label="Common mistakes" tone="red"><ul className="ml-4 list-disc space-y-1">{p.mistakes.map(m => <li key={m}>{m}</li>)}</ul></Block>
      <label className="mt-3 flex min-h-[44px] w-fit cursor-pointer items-center gap-2 text-[15px] text-gray-700">
        <input type="checkbox" className="h-5 w-5 accent-blue-600" checked={done} onChange={e => updateProgress(s => ({ ...s, done: { ...s.done, [p.id]: e.target.checked } }))} />
        I've done the exercise
      </label>
    </section>
  )
}

export function Block({ label, children, tone }: { label: string; children: ReactNode; tone?: 'blue' | 'green' | 'red' }) {
  const c = tone === 'blue' ? 'border-blue-200 bg-blue-50/60' : tone === 'green' ? 'border-emerald-200 bg-emerald-50/60' : tone === 'red' ? 'border-red-200 bg-red-50/50' : 'border-gray-200 bg-gray-50/60'
  return (
    <div className={`my-3 rounded-2xl border p-4 text-[16px] leading-relaxed text-gray-800 ${c}`}>
      <div className="mb-1 text-[13px] font-bold uppercase tracking-wide text-gray-500">{label}</div>
      <div className="space-y-2">{children}</div>
    </div>
  )
}

export function Callout({ children, title }: { children: ReactNode; title?: string }) {
  return <div className="my-6 rounded-2xl bg-gray-900 p-5 text-[17px] leading-relaxed text-gray-100">{title && <div className="mb-1 text-[13px] font-bold uppercase tracking-wide text-blue-300">{title}</div>}{children}</div>
}

export function Section({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return <section id={id} className="mb-10 scroll-mt-20"><h2 className="mb-4 text-[26px] font-bold tracking-tight text-gray-900">{title}</h2>{children}</section>
}

// ---------- quiz ----------
export interface Q { q: string; options: string[]; answer: number; why: string }

export function Quiz({ id, title = 'Knowledge check', questions }: { id: string; title?: string; questions: Q[] }) {
  const [pick, setPick] = useState<(number | null)[]>(() => questions.map(() => null))
  const [checked, setChecked] = useState(false)
  const prog = useProgress()
  const score = questions.reduce((a, q, i) => a + (pick[i] === q.answer ? 1 : 0), 0)
  const submit = () => { setChecked(true); updateProgress(s => ({ ...s, quiz: { ...s.quiz, [id]: Math.max(s.quiz[id] ?? 0, Math.round(score / questions.length * 100)) } })) }
  const best = prog.quiz[id]
  return (
    <section id={id} className="mb-10 scroll-mt-20 rounded-3xl bg-gray-900 p-5 text-gray-100 sm:p-7">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[24px] font-bold tracking-tight">{title}</h2>
        <span className="text-[14px] text-gray-400">{questions.length} questions{best != null ? ` · best score ${best}%` : ''}</span>
      </div>
      <ol className="space-y-5">
        {questions.map((q, i) => (
          <li key={i}>
            <p className="mb-2 text-[17px] font-semibold">{i + 1}. {q.q}</p>
            <div className="grid gap-2">
              {q.options.map((o, k) => {
                const sel = pick[i] === k, right = checked && k === q.answer, wrong = checked && sel && k !== q.answer
                return (
                  <label key={k} className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-[15px] ${right ? 'border-emerald-400 bg-emerald-900/40' : wrong ? 'border-red-400 bg-red-900/30' : sel ? 'border-blue-400 bg-blue-900/30' : 'border-gray-700 hover:border-gray-500'}`}>
                    <input type="radio" name={`${id}-${i}`} className="h-4 w-4 accent-blue-500" checked={sel} disabled={checked} onChange={() => setPick(p => p.map((x, j) => (j === i ? k : x)))} />
                    {o}
                  </label>
                )
              })}
            </div>
            {checked && <p className={`mt-2 text-[15px] ${pick[i] === q.answer ? 'text-emerald-300' : 'text-red-300'}`}>{pick[i] === q.answer ? 'Correct. ' : 'Not quite. '}<span className="text-gray-300">{q.why}</span></p>}
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {!checked ? (
          <button className="min-h-[44px] rounded-full bg-blue-500 px-6 font-semibold text-white disabled:opacity-40" disabled={pick.some(p => p == null)} onClick={submit}>Check answers</button>
        ) : (
          <>
            <span className="text-[20px] font-bold">{score} / {questions.length}</span>
            <span className="text-gray-400">{score / questions.length >= 0.8 ? 'Passed. Move on to the next lesson.' : 'Below 80%. Re-read the concepts you missed, then try again.'}</span>
            <button className="min-h-[44px] rounded-full border border-gray-600 px-5 font-semibold" onClick={() => { setChecked(false); setPick(questions.map(() => null)) }}>Try again</button>
          </>
        )}
      </div>
    </section>
  )
}
