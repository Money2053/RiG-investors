export type Timeframe = '1m' | '2m' | '5m' | '15m' | '30m' | '1H' | '2H' | '4H' | '1D' | '1W'
export const TIMEFRAMES: Timeframe[] = ['1m', '2m', '5m', '15m', '30m', '1H', '2H', '4H', '1D', '1W']
export const TF_SECONDS: Record<Timeframe, number> = {
  '1m': 60, '2m': 120, '5m': 300, '15m': 900, '30m': 1800, '1H': 3600, '2H': 7200, '4H': 14400, '1D': 86400, '1W': 604800
}

export interface Candle { time: number; open: number; high: number; low: number; close: number; volume: number }

export type AssetClass = 'US stocks' | 'Swedish stocks' | 'Indian stocks' | 'Forex' | 'Metals' | 'Indices' | 'Crypto'

export interface SymbolInfo {
  symbol: string
  name: string
  cls: AssetClass
  base: number        // last close when loaded
  vol: number         // daily volatility (fraction)
  decimals: number
  pointValue: number  // money per 1.0 price move per 1 unit of size
  unit: string        // what 1 unit of size is (share, lot, contract, coin)
  currency: string
  allWeek?: boolean
  real?: boolean      // true = real daily history from the sheet
}

export interface Quote { symbol: string; price: number; prevClose: number; change: number; volume: number }

export type ChartType = 'candles' | 'line' | 'bars'

export type DrawTool = 'none' | 'trend' | 'hline' | 'fib' | 'rect' | 'zone' | 'long' | 'short' | 'erase'

export interface Point { time: number; price: number }
export interface Drawing { id: string; type: Exclude<DrawTool, 'none' | 'erase'>; a: Point; b?: Point }

export interface IndicatorState {
  ema9: boolean; ema20: boolean; ema50: boolean; ema100: boolean; ema200: boolean
  sma: boolean; smaLen: number
  vwap: boolean; bb: boolean; volume: boolean
  rsi: boolean; macd: boolean; atr: boolean
  vp: boolean; vpRows: number
  levels: boolean
}

export interface StructureState {
  swings: boolean; bos: boolean; sr: boolean; sd: boolean; fvg: boolean; sweeps: boolean; sessions: boolean
  pivotLen: number
}

export interface ChartSettings { grid: boolean; log: boolean; magnet: boolean; autoScroll: boolean }

export interface RiskPlan { show: boolean; side: 'long' | 'short'; entry: number; stop: number; target: number; account: number; riskPct: number }

export interface Trade {
  id: string; symbol: string; side: 'long' | 'short'; entry: number; stop: number; target: number
  exit?: number; size: number; setup: string; notes: string; followed: boolean; opened: string; closed?: string
}

export interface Layout { left: boolean; right: boolean; bottom: boolean; bottomH: number }
