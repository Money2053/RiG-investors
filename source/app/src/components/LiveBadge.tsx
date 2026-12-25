import { useEffect, useState } from 'react'
import { liveStatus, onLiveStatus, startLive, liveRow, LIVE_SYMBOL } from '../data/live'

const fmt = (p: number) => p.toLocaleString('en-US', { minimumFractionDigits: p < 10 ? 4 : 2, maximumFractionDigits: p < 10 ? 4 : 2 })

/** Shows whether live prices are flowing for this symbol, with the last price and trade time. */
export default function LiveBadge({ symbol }: { symbol: string }) {
  const [, force] = useState(0)
  useEffect(() => { startLive(); return onLiveStatus(() => force(x => x + 1)) }, [])
  const s = liveStatus()
  const r = liveRow(symbol)
  if (s.status === 'live' && r) {
    const gold = symbol.toUpperCase() === LIVE_SYMBOL
    const today = new Date().toISOString().slice(0, 10)
    const closed = !gold && r.day && r.day < today
    const when = gold ? `${r.time} UTC` : `${r.time} exchange time`
    return (
      <span className={`mr-2 flex items-center gap-1.5 rounded px-2 py-0.5 text-[12px] font-semibold ${closed ? 'bg-panel2 text-mute' : 'bg-up/15 text-up'}`} title={`Last trade ${when}. Google Finance prices can be delayed up to 20 minutes. Checked every 30 seconds.`}>
        {!closed && <span className="relative inline-flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-up opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-up" /></span>}
        {closed ? 'MARKET CLOSED' : 'LIVE'} {fmt(r.price)} <span className="font-normal opacity-80">{closed ? `last trade ${r.time}` : r.time.slice(11)}</span>
      </span>)
  }
  if (s.status === 'connecting' || (s.status === 'live' && !r)) return <span className="mr-2 text-[12px] text-mute">{s.status === 'live' ? 'No live price for this symbol' : 'Connecting live prices…'}</span>
  return <span className="mr-2 max-w-[260px] truncate rounded bg-warn/15 px-2 py-0.5 text-[12px] text-warn" title={s.error}>Live off: {s.status === 'error' ? `feed error (${s.error})` : s.error}</span>
}
