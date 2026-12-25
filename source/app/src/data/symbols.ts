import type { SymbolInfo, AssetClass } from '../types'

/** Every symbol here has real daily history from the RiG Investors Google Sheet. Nothing is simulated. */
export const CATALOG: SymbolInfo[] = []

export const GROUPS: AssetClass[] = ['US stocks', 'Swedish stocks', 'Indian stocks', 'Forex', 'Metals', 'Indices', 'Crypto']

const MARKET_CLASS: Record<string, AssetClass> = { US: 'US stocks', Sweden: 'Swedish stocks', India: 'Indian stocks', Forex: 'Forex', Metals: 'Metals', Indices: 'Indices', Crypto: 'Crypto' }

function spec(m: string, sym: string): Pick<SymbolInfo, 'decimals' | 'pointValue' | 'unit'> {
  if (sym === 'XAUUSD') return { decimals: 2, pointValue: 100, unit: 'lot (100 oz)' }
  if (m === 'Forex') return { decimals: sym.endsWith('SEK') ? 4 : 5, pointValue: 100000, unit: 'lot (100,000)' }
  if (m === 'Crypto') return { decimals: 2, pointValue: 1, unit: 'coin' }
  if (m === 'Indices') return { decimals: 2, pointValue: 1, unit: 'unit' }
  return { decimals: 2, pointValue: 1, unit: 'share' }
}

/** Adds the sheet's instruments to the catalog. */
export function registerReal(list: { s: string; n: string; m: string; cur: string; last: number }[]) {
  for (const r of list) {
    if (CATALOG.some(c => c.symbol === r.s)) continue
    CATALOG.push({ symbol: r.s, name: r.n, cls: MARKET_CLASS[r.m] ?? 'US stocks', base: r.last, vol: 0, ...spec(r.m, r.s), currency: r.cur, allWeek: r.m === 'Crypto', real: true })
  }
  CATALOG.sort((a, b) => GROUPS.indexOf(a.cls) - GROUPS.indexOf(b.cls))
}

/** Old simulated symbols that now map to a real instrument. */
export const ALIASES: Record<string, string> = { XAGUSD: 'SLV' }

export function findSymbol(sym: string): SymbolInfo {
  const k = ALIASES[sym.trim().toUpperCase()] ?? sym.trim().toUpperCase()
  const hit = CATALOG.find(x => x.symbol.toUpperCase() === k)
  if (hit) return hit
  return { symbol: k, name: `${k} (no data)`, cls: 'US stocks', base: 0, vol: 0, decimals: 2, pointValue: 1, unit: 'share', currency: 'USD', real: false }
}

export const DEFAULT_WATCHLIST: Record<string, string[]> = {
  'US stocks': ['NVDA', 'AAPL', 'MSFT', 'AMZN', 'META', 'TSLA', 'PLTR', 'AMD'],
  'Swedish stocks': ['VOLV-B.ST', 'ERIC-B.ST', 'SAAB-B.ST', 'ABB.ST', 'ATCO-A.ST'],
  'Indian stocks': ['HDFCBANK.NS', 'ICICIBANK.NS', 'LT.NS'],
  Forex: ['EURUSD', 'USDSEK', 'EURSEK'],
  Metals: ['XAUUSD', 'GLD', 'SLV'],
  Indices: ['SPX', 'NDX', 'OMXS30', 'NIFTY50'],
  Crypto: ['BTCUSD', 'ETHUSD']
}
