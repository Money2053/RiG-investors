/** Points students from a lesson to the site's Trading Journal tab. */
export default function JournalLink({ children }: { children?: string }) {
  const open = () => {
    try { const p = window.parent; if (p !== window && p.document.getElementById('journal')) { p.location.hash = 'journal'; return } } catch { /* not embedded */ }
    location.href = 'journal.html'
  }
  return (
    <div className="my-6 flex flex-wrap items-center gap-3 rounded-2xl bg-[#f7f3ea] p-5 ring-1 ring-[#e6dfcf]">
      <div className="flex-1 text-[15px] text-[#2b2418]"><b className="font-serif text-[17px]">Keep your real journal in the Trading Journal.</b><br />{children ?? 'It saves every trade with your checklist, emotions and mistakes, adds daily pages and weekly reviews, and works out your win rate, expectancy and equity curve for you.'}</div>
      <button onClick={open} className="min-h-[44px] rounded-lg bg-[#0056d2] px-5 text-[15px] font-semibold text-white">Open the Trading Journal</button>
    </div>
  )
}
