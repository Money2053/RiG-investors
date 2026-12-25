import { useMemo, useState, type ReactNode } from 'react'
import { Panel } from '../academy/components/Exercises'

const n0 = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 0 })
const n2 = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
const pct = (v: number, d = 1) => `${v >= 0 ? '' : '−'}${Math.abs(v).toFixed(d)}%`

function Num({ label, value, set, step = 1, suffix }: { label: string; value: number; set: (v: number) => void; step?: number; suffix?: string }) {
  return (
    <label className="grid gap-1 text-[14px] font-semibold text-gray-700">{label}{suffix ? <span className="font-normal text-gray-500"> ({suffix})</span> : null}
      <input type="number" step={step} value={Number.isFinite(value) ? value : ''} onChange={e => set(parseFloat(e.target.value))} className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-[16px] font-normal" />
    </label>
  )
}
const Out = ({ k, v, tone }: { k: string; v: ReactNode; tone?: string }) => (
  <div className="rounded-2xl bg-gray-50 p-4"><div className="text-[13px] font-bold uppercase tracking-wide text-gray-500">{k}</div><div className={`mt-1 text-[22px] font-bold tabular-nums ${tone ?? ''}`}>{v}</div></div>
)
const Bars = ({ rows, unit = '' }: { rows: { label: string; v: number; color: string }[]; unit?: string }) => {
  const mx = Math.max(...rows.map(r => Math.abs(r.v)), 1e-9)
  return (
    <div className="grid gap-2">
      {rows.map(r => (
        <div key={r.label} className="grid grid-cols-[minmax(0,140px)_minmax(0,1fr)_auto] items-center gap-3 text-[14px]">
          <span className="text-gray-700">{r.label}</span>
          <div className="h-5 rounded bg-gray-100"><div className="h-full rounded" style={{ width: `${Math.abs(r.v) / mx * 100}%`, background: r.color }} /></div>
          <span className="tabular-nums font-semibold">{n0(r.v)}{unit}</span>
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- How markets work
/** A small limit order book: see how market and limit orders fill. */
export function OrderBook() {
  const asks = [[100.20, 300], [100.15, 500], [100.10, 200], [100.05, 400]] as [number, number][]
  const bids = [[100.00, 600], [99.95, 300], [99.90, 800], [99.85, 500]] as [number, number][]
  const [side, setSide] = useState<'buy' | 'sell'>('buy'); const [type, setType] = useState<'market' | 'limit'>('market')
  const [qty, setQty] = useState(800); const [lim, setLim] = useState(100.05)
  const res = useMemo(() => {
    const book = side === 'buy' ? [...asks].sort((a, b) => a[0] - b[0]) : [...bids].sort((a, b) => b[0] - a[0])
    let left = qty, cost = 0; const fills: [number, number][] = []
    for (const [p, q] of book) {
      if (left <= 0) break
      if (type === 'limit' && (side === 'buy' ? p > lim : p < lim)) break
      const f = Math.min(left, q); fills.push([p, f]); cost += f * p; left -= f
    }
    const filled = qty - left
    return { fills, filled, left, avg: filled ? cost / filled : 0 }
  }, [side, type, qty, lim])
  const best = side === 'buy' ? 100.05 : 100.00
  const slip = res.filled ? Math.abs(res.avg - best) : 0
  const sel = (on: boolean) => `min-h-[40px] rounded-full px-4 text-[14px] font-semibold ${on ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-800'}`
  return (
    <Panel title="Order book simulator" note="An illustrative order book. Send an order and see which price levels it takes.">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <table className="w-full text-[15px] tabular-nums">
          <thead className="text-gray-500"><tr><th className="py-1 text-left">Side</th><th className="py-1 text-right">Price</th><th className="py-1 text-right">Shares</th></tr></thead>
          <tbody>
            {[...asks].map(([p, q]) => { const f = res.fills.find(x => x[0] === p); return <tr key={p} className={f && side === 'buy' ? 'bg-red-50' : ''}><td className="py-1 text-red-700">Ask (sellers)</td><td className="py-1 text-right">{n2(p)}</td><td className="py-1 text-right">{q}{f && side === 'buy' ? ` · takes ${f[1]}` : ''}</td></tr> })}
            <tr><td colSpan={3} className="py-1 text-center text-[13px] text-gray-500">Spread 100.00 to 100.05 = 0.05</td></tr>
            {bids.map(([p, q]) => { const f = res.fills.find(x => x[0] === p); return <tr key={p} className={f && side === 'sell' ? 'bg-emerald-50' : ''}><td className="py-1 text-emerald-700">Bid (buyers)</td><td className="py-1 text-right">{n2(p)}</td><td className="py-1 text-right">{q}{f && side === 'sell' ? ` · takes ${f[1]}` : ''}</td></tr> })}
          </tbody>
        </table>
        <div>
          <div className="flex flex-wrap gap-2"><button className={sel(side === 'buy')} onClick={() => setSide('buy')}>Buy</button><button className={sel(side === 'sell')} onClick={() => setSide('sell')}>Sell</button><button className={sel(type === 'market')} onClick={() => setType('market')}>Market order</button><button className={sel(type === 'limit')} onClick={() => setType('limit')}>Limit order</button></div>
          <div className="mt-3 grid grid-cols-2 gap-3"><Num label="Shares" value={qty} set={setQty} step={100} />{type === 'limit' && <Num label="Limit price" value={lim} set={setLim} step={0.05} />}</div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Out k="Filled" v={`${n0(res.filled)} of ${n0(qty)}`} />
            <Out k="Average price" v={res.filled ? n2(res.avg) : '–'} />
          </div>
          <p className="mt-3 text-[15px] text-gray-700">
            {res.filled ? <>Slippage versus the best price ({n2(best)}): <b>{n2(slip)}</b> per share, {n2(slip * res.filled)} in total. </> : null}
            {res.left > 0 && <>{n0(res.left)} shares {type === 'limit' ? 'wait in the book at your limit' : 'could not be filled: the book ran out'}. </>}
            {type === 'market' ? 'A market order fills now at whatever prices are available.' : 'A limit order never fills at a worse price than your limit, but may not fill at all.'}
          </p>
        </div>
      </div>
    </Panel>
  )
}

/** Round-trip cost of a trade: spread, commission and currency exchange. */
export function CostCalc() {
  const [amt, setAmt] = useState(20000); const [spread, setSpread] = useState(0.10); const [comm, setComm] = useState(0.15); const [fx, setFx] = useState(0.25); const [trades, setTrades] = useState(50)
  const one = amt * (spread / 100 + 2 * comm / 100 + 2 * fx / 100)
  return (
    <Panel title="What does a round trip cost?" note="Buy and later sell once. Spread is paid once per round trip; commission and currency fee on both legs. Enter your broker's figures.">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5"><Num label="Trade size" value={amt} set={setAmt} step={1000} suffix="SEK" /><Num label="Spread" value={spread} set={setSpread} step={0.01} suffix="%" /><Num label="Commission" value={comm} set={setComm} step={0.01} suffix="% per side" /><Num label="Currency fee" value={fx} set={setFx} step={0.05} suffix="% per side, 0 if none" /><Num label="Round trips a year" value={trades} set={setTrades} /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Out k="Cost per round trip" v={`${n0(one)} SEK`} />
        <Out k="As % of the trade" v={pct(one / amt * 100, 2)} />
        <Out k="Per year" v={`${n0(one * trades)} SEK`} tone="text-red-700" />
      </div>
      <p className="mt-2 text-[14px] text-gray-600">A strategy has to earn more than this before it makes anything. Buying foreign shares in a SEK account usually adds a currency fee on both legs.</p>
    </Panel>
  )
}

/** Leverage: how a price move becomes a gain or loss on your own money. */
export function LeverageCalc() {
  const [own, setOwn] = useState(10000); const [lev, setLev] = useState(5); const [move, setMove] = useState(-8)
  const exp = own * lev, pl = exp * move / 100, ret = pl / own * 100, wipe = 100 / lev
  return (
    <Panel title="Leverage calculator" note="Leverage multiplies exposure, so it multiplies both gains and losses on your own money.">
      <div className="grid grid-cols-3 gap-3"><Num label="Own money" value={own} set={setOwn} step={1000} suffix="SEK" /><Num label="Leverage" value={lev} set={setLev} step={1} suffix="×" /><Num label="Price move" value={move} set={setMove} step={1} suffix="%" /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Out k="Exposure" v={`${n0(exp)} SEK`} />
        <Out k="Result" v={`${pl >= 0 ? '+' : ''}${n0(pl)} SEK (${pct(ret)})`} tone={pl >= 0 ? 'text-emerald-700' : 'text-red-700'} />
        <Out k="Move that wipes out your money" v={pct(-wipe)} tone="text-red-700" />
      </div>
      {ret <= -100 && <p className="mt-2 font-semibold text-red-700">This move loses more than your own money. Depending on the product you could lose it all or owe more.</p>}
    </Panel>
  )
}

// ---------------------------------------------------------------- Macro
/** Bond price versus yield, with duration. */
export function BondCalc() {
  const [coupon, setCoupon] = useState(3); const [years, setYears] = useState(10); const [y, setY] = useState(3); const [dy, setDy] = useState(1)
  const price = (yy: number) => { const c = coupon, r = yy / 100; let p = 0; for (let t = 1; t <= years; t++) p += c / Math.pow(1 + r, t); return p + 100 / Math.pow(1 + r, years) }
  const p0 = price(y), p1 = price(y + dy)
  const rows = [0, 1, 2, 3, 4, 5, 6].map(v => ({ label: `Yield ${v}%`, v: price(v), color: v === Math.round(y) ? '#0f766e' : '#99f6e4' }))
  return (
    <Panel title="Bond price and yield" note="An annual-coupon bond with a face value of 100. When market yields rise, existing bonds fall in price, and longer bonds fall more.">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Num label="Coupon" value={coupon} set={setCoupon} step={0.25} suffix="%" /><Num label="Years to maturity" value={years} set={setYears} /><Num label="Market yield now" value={y} set={setY} step={0.25} suffix="%" /><Num label="Yield change" value={dy} set={setDy} step={0.25} suffix="points" /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Out k="Price now" v={n2(p0)} />
        <Out k={`Price at ${n2(y + dy)}%`} v={n2(p1)} />
        <Out k="Price change" v={pct((p1 / p0 - 1) * 100)} tone={p1 >= p0 ? 'text-emerald-700' : 'text-red-700'} />
      </div>
      <div className="mt-4"><Bars rows={rows} /></div>
    </Panel>
  )
}

/** Normal, flat and inverted yield curves. */
export function YieldCurves() {
  const mats = ['3m', '2y', '5y', '10y', '30y']
  const curves: Record<string, number[]> = { Normal: [2.0, 2.6, 3.1, 3.6, 4.0], Flat: [3.5, 3.5, 3.5, 3.55, 3.6], Inverted: [5.0, 4.6, 4.1, 3.9, 4.0] }
  const [k, setK] = useState<keyof typeof curves>('Normal')
  const v = curves[k], W = 520, H = 200, X = (i: number) => 40 + i * (W - 60) / (mats.length - 1), Y = (r: number) => H - 30 - (r - 1.5) / 4 * (H - 50)
  const text: Record<string, string> = {
    Normal: 'Longer loans pay more: investors want extra yield for tying money up longer. Typical when the economy is expanding.',
    Flat: 'Short and long yields are about equal: often a transition, for example when a central bank is raising rates late in a cycle.',
    Inverted: 'Short yields above long ones: markets expect rates to fall in the future, often because they expect a slowdown. In the US an inversion has come before most recessions since the 1960s, but with long and variable delays and the occasional false signal.'
  }
  return (
    <Panel title="Yield curve shapes" note="Illustrative curves, not current data.">
      <div className="mb-2 flex flex-wrap gap-2">{(Object.keys(curves) as (keyof typeof curves)[]).map(c => <button key={c} onClick={() => setK(c)} aria-pressed={k === c} className={`min-h-[40px] rounded-full px-4 text-[14px] font-semibold ${k === c ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-800'}`}>{c}</button>)}</div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${k} yield curve`}>
        {[2, 3, 4, 5].map(r => <g key={r}><line x1={40} x2={W - 20} y1={Y(r)} y2={Y(r)} stroke="#e5e7eb" /><text x={8} y={Y(r) + 4} fontSize={12} fill="#6b7280">{r}%</text></g>)}
        <polyline fill="none" stroke="#0f766e" strokeWidth={3} points={v.map((r, i) => `${X(i)},${Y(r)}`).join(' ')} />
        {v.map((r, i) => <g key={i}><circle cx={X(i)} cy={Y(r)} r={5} fill="#0f766e" /><text x={X(i)} y={H - 8} textAnchor="middle" fontSize={12} fill="#6b7280">{mats[i]}</text></g>)}
      </svg>
      <p className="mt-2 text-[15px] text-gray-700">{text[k]}</p>
    </Panel>
  )
}

/** Return of a foreign stock in your home currency. */
export function FxCalc() {
  const [stock, setStock] = useState(12); const [fx, setFx] = useState(-8)
  const total = ((1 + stock / 100) * (1 + fx / 100) - 1) * 100
  return (
    <Panel title="Currency effect on a foreign stock" note="A Swedish investor buys a US stock. The return in SEK depends on the stock and on the dollar.">
      <div className="grid grid-cols-2 gap-3"><Num label="Stock return in USD" value={stock} set={setStock} suffix="%" /><Num label="Change in USD/SEK" value={fx} set={setFx} suffix="%" /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3"><Out k="In USD" v={pct(stock)} /><Out k="Currency" v={pct(fx)} /><Out k="In SEK" v={pct(total)} tone={total >= 0 ? 'text-emerald-700' : 'text-red-700'} /></div>
      <p className="mt-2 text-[14px] text-gray-600">Return in SEK = (1 + stock return) × (1 + currency change) − 1. A weaker dollar shrinks a US gain for a SEK investor; a stronger dollar adds to it.</p>
    </Panel>
  )
}

/** The business cycle with the sectors that have often led in each phase. */
export function CycleWheel() {
  const phases = [
    { n: 'Early recovery', c: '#16a34a', econ: 'Growth picks up from a low, rates are low, profits rebound.', sec: 'Often led by cyclicals: consumer discretionary, financials, industrials, small caps.' },
    { n: 'Mid expansion', c: '#0ea5e9', econ: 'Steady growth, rising earnings, central banks start to normalise rates.', sec: 'Often led by technology and industrials; leadership broadens.' },
    { n: 'Late cycle', c: '#f59e0b', econ: 'Capacity is tight, inflation and rates rise, growth peaks.', sec: 'Often led by energy, materials and other inflation-sensitive sectors.' },
    { n: 'Slowdown / recession', c: '#dc2626', econ: 'Growth falls, profits shrink, central banks cut rates.', sec: 'Often led by defensives: consumer staples, health care, utilities, and by government bonds.' }
  ]
  const [k, setK] = useState(0)
  return (
    <Panel title="The business cycle and sector leadership" note="A stylised model. Real cycles vary in length and the patterns often break: use it as a map, not a timetable.">
      <div className="grid gap-2 sm:grid-cols-4">{phases.map((p, i) => <button key={p.n} onClick={() => setK(i)} aria-pressed={k === i} className={`min-h-[56px] rounded-2xl border-2 px-3 text-left text-[15px] font-semibold ${k === i ? 'text-white' : 'bg-white text-gray-800'}`} style={{ borderColor: p.c, background: k === i ? p.c : undefined }}>{i + 1}. {p.n}</button>)}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Out k="Economy" v={<span className="text-[16px] font-medium">{phases[k].econ}</span>} /><Out k="Sectors" v={<span className="text-[16px] font-medium">{phases[k].sec}</span>} /></div>
    </Panel>
  )
}

// ---------------------------------------------------------------- Investing
/** Compounding with monthly savings. */
export function Compound() {
  const [start, setStart] = useState(50000); const [monthly, setMonthly] = useState(2000); const [ret, setRet] = useState(7); const [years, setYears] = useState(25)
  const fv = (r: number, y: number) => { let v = start; const m = Math.pow(1 + r / 100, 1 / 12) - 1; for (let i = 0; i < y * 12; i++) v = v * (1 + m) + monthly; return v }
  const paid = start + monthly * 12 * years, end = fv(ret, years)
  const rows = [5, 10, 15, 20, 25, 30, 35, 40].filter(y => y <= Math.max(years, 10)).map(y => ({ label: `After ${y} years`, v: fv(ret, y), color: y === years ? '#0f766e' : '#99f6e4' }))
  return (
    <Panel title="Compounding calculator" note="Assumes a steady yearly return. Real returns vary a lot from year to year, and can be negative for several years.">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Num label="Starting amount" value={start} set={setStart} step={10000} suffix="SEK" /><Num label="Monthly saving" value={monthly} set={setMonthly} step={500} suffix="SEK" /><Num label="Yearly return" value={ret} set={setRet} step={0.5} suffix="%" /><Num label="Years" value={years} set={setYears} /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3"><Out k="You pay in" v={`${n0(paid)} SEK`} /><Out k="Value at the end" v={`${n0(end)} SEK`} tone="text-emerald-700" /><Out k="Growth on growth" v={`${n0(end - paid)} SEK`} /></div>
      <div className="mt-4"><Bars rows={rows} unit=" SEK" /></div>
    </Panel>
  )
}

/** How yearly fees eat into a long-term result. */
export function FeeDrag() {
  const [amt, setAmt] = useState(100000); const [ret, setRet] = useState(7); const [years, setYears] = useState(30)
  const fees = [0.2, 1.0, 1.5, 2.0]
  const rows = fees.map((f, i) => ({ label: `${f.toFixed(1)}% a year`, v: amt * Math.pow(1 + (ret - f) / 100, years), color: ['#0f766e', '#14b8a6', '#f59e0b', '#dc2626'][i] }))
  return (
    <Panel title="The cost of fees" note="Same investment, same market return, different yearly fees. Fees are taken every year, so they compound too.">
      <div className="grid grid-cols-3 gap-3"><Num label="Invested once" value={amt} set={setAmt} step={10000} suffix="SEK" /><Num label="Market return" value={ret} set={setRet} step={0.5} suffix="% a year" /><Num label="Years" value={years} set={setYears} /></div>
      <div className="mt-4"><Bars rows={rows} unit=" SEK" /></div>
      <p className="mt-2 text-[15px] text-gray-700">Over {years} years, a 1.5% fee instead of 0.2% leaves you with <b>{n0(rows[0].v - rows[2].v)} SEK</b> less ({pct((1 - rows[2].v / rows[0].v) * 100, 0)} of the low-fee result).</p>
    </Panel>
  )
}

/** Two-asset portfolio risk: how correlation lowers volatility. */
export function Diversify() {
  const [w, setW] = useState(60); const [sa, setSa] = useState(18); const [sb, setSb] = useState(6); const [rho, setRho] = useState(0.1)
  const a = w / 100, b = 1 - a
  const vol = Math.sqrt(a * a * sa * sa + b * b * sb * sb + 2 * a * b * rho * sa * sb)
  const naive = a * sa + b * sb
  return (
    <Panel title="Diversification: two assets" note="Volatility is the typical yearly swing. Assets that don't move together reduce the swing of the whole portfolio. Example: global stocks and short-term bonds.">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Num label="Weight in asset A" value={w} set={setW} step={5} suffix="%" /><Num label="Volatility A" value={sa} set={setSa} suffix="%" /><Num label="Volatility B" value={sb} set={setSb} suffix="%" /><Num label="Correlation" value={rho} set={setRho} step={0.1} suffix="−1 to 1" /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><Out k="Weighted average volatility" v={pct(naive)} /><Out k="Actual portfolio volatility" v={pct(vol)} tone="text-emerald-700" /></div>
      <p className="mt-2 text-[14px] text-gray-600">The lower the correlation, the bigger the gap between the two numbers. At a correlation of 1 there is no benefit at all.</p>
    </Panel>
  )
}

/** Valuation ratios from a few numbers. */
export function Valuation() {
  const [price, setPrice] = useState(250); const [shares, setShares] = useState(2000); const [ni, setNi] = useState(25000); const [fcf, setFcf] = useState(20000); const [debt, setDebt] = useState(30000); const [ebitda, setEbitda] = useState(45000)
  const mcap = price * shares, eps = ni / shares, pe = price / eps, ev = mcap + debt
  return (
    <Panel title="Valuation calculator" note="Millions of SEK, made-up company. Compare each ratio with the company's own history and with its peers.">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6"><Num label="Share price" value={price} set={setPrice} /><Num label="Shares" value={shares} set={setShares} suffix="m" /><Num label="Net profit" value={ni} set={setNi} step={1000} /><Num label="Free cash flow" value={fcf} set={setFcf} step={1000} /><Num label="Net debt" value={debt} set={setDebt} step={1000} /><Num label="EBITDA" value={ebitda} set={setEbitda} step={1000} /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-5">
        <Out k="Market value" v={n0(mcap)} /><Out k="P/E" v={n2(pe)} /><Out k="Earnings yield" v={pct(100 / pe)} /><Out k="FCF yield" v={pct(fcf / mcap * 100)} /><Out k="EV / EBITDA" v={n2(ev / ebitda)} />
      </div>
      <p className="mt-2 text-[14px] text-gray-600">EV (enterprise value) = market value + net debt: the price of the whole business, debt included. Net debt / EBITDA here: {n2(debt / ebitda)} years.</p>
    </Panel>
  )
}

/** Rebalancing a portfolio back to its target mix. */
export function Rebalance() {
  const [target, setTarget] = useState(60); const [stocks, setStocks] = useState(80000); const [bonds, setBonds] = useState(30000)
  const tot = stocks + bonds, now = stocks / tot * 100, move = tot * target / 100 - stocks
  return (
    <Panel title="Rebalancing" note="Set a target mix, then bring the portfolio back to it once a year or when it drifts by more than a few percentage points.">
      <div className="grid grid-cols-3 gap-3"><Num label="Target in stocks" value={target} set={setTarget} step={5} suffix="%" /><Num label="Stocks now" value={stocks} set={setStocks} step={5000} suffix="SEK" /><Num label="Bonds now" value={bonds} set={setBonds} step={5000} suffix="SEK" /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3"><Out k="Stocks share now" v={pct(now)} /><Out k="Drift" v={`${(now - target).toFixed(1)} points`} /><Out k="To rebalance" v={move < 0 ? `Move ${n0(-move)} SEK from stocks to bonds` : `Move ${n0(move)} SEK from bonds to stocks`} /></div>
      <p className="mt-2 text-[14px] text-gray-600">Rebalancing sells some of what has risen and buys what has fallen. It keeps your risk where you chose it. New savings can do the rebalancing without selling.</p>
    </Panel>
  )
}
