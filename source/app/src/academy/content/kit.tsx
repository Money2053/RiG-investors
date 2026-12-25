import type { ReactNode } from 'react'
import figs from './figs.json'

/** An illustration from the course's figure set (static SVG with its caption). */
export function Fig({ k }: { k: keyof typeof figs }) {
  return <div className="figwrap my-5" dangerouslySetInnerHTML={{ __html: figs[k] }} />
}

export function Origins({ title, children, quotes, why }: { title: string; children: ReactNode; quotes: { q: string; who: ReactNode }[]; why: string }) {
  return (
    <section className="mb-10 grid gap-5 rounded-3xl bg-gray-50 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div>
        <div className="text-[13px] font-bold uppercase tracking-wide text-gray-500">Where it comes from</div>
        <h2 className="mb-3 mt-1 text-[24px] font-bold tracking-tight">{title}</h2>
        <div className="space-y-3 text-[16px] leading-relaxed text-gray-800">{children}</div>
      </div>
      <div className="grid content-start gap-3">
        {quotes.map(x => (
          <blockquote key={x.q} className="m-0 rounded-2xl bg-white p-4">
            <p className="m-0 text-[17px] font-semibold leading-snug">"{x.q}"</p>
            <cite className="mt-2 block text-[14px] not-italic text-gray-500">{x.who}</cite>
          </blockquote>
        ))}
        <p className="text-[14px] text-gray-600">{why}</p>
      </div>
    </section>
  )
}

export interface Session { n: string; title: string; time: string; steps: ReactNode[] }
export function Sessions({ items, intro }: { items: Session[]; intro?: ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-2 text-[26px] font-bold tracking-tight">Practical sessions</h2>
      {intro && <p className="mb-4 max-w-[70ch] text-[16px] text-gray-600">{intro}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {items.map(s => (
          <div key={s.n} className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-baseline justify-between gap-2"><h3 className="m-0 text-[18px] font-bold">{s.n} {s.title}</h3><span className="whitespace-nowrap text-[14px] font-semibold text-blue-700">{s.time}</span></div>
            <ol className="ml-5 mt-2 list-decimal space-y-1 text-[15px] text-gray-800">{s.steps.map((x, i) => <li key={i}>{x}</li>)}</ol>
          </div>
        ))}
      </div>
    </section>
  )
}

export function Next({ items }: { items: [string, string][] }) {
  return (
    <section className="mb-10">
      <h2 className="mb-3 text-[26px] font-bold tracking-tight">Where to go next</h2>
      <div className="grid gap-3 md:grid-cols-3">
        {items.map(([t, d]) => <div key={t} className="rounded-2xl bg-gray-900 p-4 text-gray-300"><b className="block text-[16px] text-white">{t}</b><span className="text-[15px]">{d}</span></div>)}
      </div>
    </section>
  )
}

export function Basics({ items }: { items: [string, ReactNode][] }) {
  return (
    <section className="mb-10 rounded-3xl border border-gray-200 p-5 sm:p-7">
      <h2 className="mb-3 text-[22px] font-bold tracking-tight">Basics to know first</h2>
      <ul className="ml-5 list-disc space-y-2 text-[16px] leading-relaxed text-gray-800">{items.map(([t, d]) => <li key={t}><b>{t}:</b> {d}</li>)}</ul>
    </section>
  )
}
