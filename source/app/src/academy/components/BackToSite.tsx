/** Link back to the RiG Investors website. Hidden when the page is already shown inside the site. */
const embedded = (() => { try { return window.parent !== window && !!window.parent.document.getElementById('home') } catch { return false } })()

export default function BackToSite({ section, dark }: { section: string; dark?: boolean }) {
  if (embedded) return null
  return (
    <a href={`../index.html#${section}`} target="_self"
      className={`flex min-h-[32px] shrink-0 items-center gap-1 rounded-md px-2.5 text-[13px] font-semibold ${dark ? 'border border-line text-txt hover:border-accent' : 'border border-gray-300 text-gray-800 hover:bg-gray-50'}`}
      title="Back to the RiG Investors website">← RiG Investors</a>
  )
}
