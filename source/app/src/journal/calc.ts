import type { Doc } from './store'

export interface Trade extends Doc {
  kind: 'trade'
  date: string; time?: string; exitDate?: string
  market: string; dir: 'Long' | 'Short'; setup: string; tf: string
  entry?: number; stop?: number; target?: number; exit?: number; size?: number; fees?: number
  status: 'Planned' | 'Open' | 'Closed'
  checks: Record<string, boolean>
  before: string; after: string; mistakes: string[]; grade: string
  reason: string; notes: string; lesson: string; chart: string
}
export interface Settings extends Doc {
  kind: 'settings'; account: number; riskPct: number; currency: string; name: string
  setups: string[]; rules: string[]; maxDailyLossR: number
}
export const DEFAULT_SETTINGS: Settings = {
  id: 'settings', kind: 'settings', updated: '', account: 100000, riskPct: 1, currency: 'SEK', name: '',
  setups: ['Trend pullback', 'Breakout retest', 'Range reversal', 'Triangle T1-C1', 'Price action pin bar'],
  rules: ['Trade only in the direction of the daily trend', 'Stop placed before entry, never moved further away', 'Risk at most 1% per trade', 'No trades in the 15 minutes around high-impact news', 'Stop for the day after 3 losses or -3R'],
  maxDailyLossR: 3
}
export const CHECKS = ['Matches one of my setups', 'Trend / bias checked on the higher timeframe', 'Stop placed before entry', 'Risk within my limit', 'Checked the news calendar', 'Reward at least 2 × risk']
export const EMOTIONS = ['Calm', 'Confident', 'Focused', 'Neutral', 'Impatient', 'Anxious', 'Fearful', 'Greedy', 'Frustrated', 'Revenge', 'Tired', 'Euphoric']
export const MISTAKES = ['None', 'Entered early', 'Entered late (chased)', 'No setup', 'Moved stop', 'Exited early', 'Held too long', 'Position too big', 'Ignored news', 'Overtrading', 'Revenge trade', 'Broke a rule']
export const TFS = ['1m', '5m', '15m', '30m', '1H', '4H', '1D', '1W']

const ok = (x: any): x is number => typeof x === 'number' && isFinite(x)
export function calc(t: Trade) {
  const d = t.dir === 'Short' ? -1 : 1
  const risk1 = ok(t.entry) && ok(t.stop) ? Math.abs(t.entry - t.stop) : NaN
  const riskAmt = ok(t.size) && risk1 > 0 ? risk1 * t.size : NaN
  const rr = ok(t.target) && risk1 > 0 ? Math.abs(t.target - t.entry!) / risk1 : NaN
  const closed = t.status === 'Closed' && ok(t.exit) && ok(t.entry)
  const gross = closed && ok(t.size) ? (t.exit! - t.entry!) * d * t.size : NaN
  const pnl = isFinite(gross) ? gross - (t.fees ?? 0) : NaN
  const r = closed && risk1 > 0 ? ((t.exit! - t.entry!) * d) / risk1 - (isFinite(riskAmt) && riskAmt > 0 ? (t.fees ?? 0) / riskAmt : 0) : NaN
  const stopWrongSide = ok(t.entry) && ok(t.stop) && (d === 1 ? t.stop >= t.entry : t.stop <= t.entry)
  return { risk1, riskAmt, rr, pnl, r, closed, stopWrongSide }
}

export function stats(trades: Trade[]) {
  const c = trades.filter(t => isFinite(calc(t).r)).sort((a, b) => (a.exitDate || a.date).localeCompare(b.exitDate || b.date))
  const R = c.map(t => calc(t).r)
  const wins = R.filter(x => x > 0), losses = R.filter(x => x < 0)
  const sum = (a: number[]) => a.reduce((s, x) => s + x, 0)
  let peak = 0, cum = 0, dd = 0, streak = 0, worst = 0
  const curve = R.map(x => { cum += x; peak = Math.max(peak, cum); dd = Math.min(dd, cum - peak); streak = x < 0 ? streak + 1 : 0; worst = Math.max(worst, streak); return cum })
  const pnl = sum(c.map(t => calc(t).pnl).filter(isFinite))
  return {
    n: c.length, wins: wins.length, losses: losses.length, winRate: c.length ? wins.length / c.length * 100 : 0,
    avgWin: wins.length ? sum(wins) / wins.length : 0, avgLoss: losses.length ? sum(losses) / losses.length : 0,
    expectancy: c.length ? sum(R) / c.length : 0, totalR: sum(R), pf: losses.length ? sum(wins) / Math.abs(sum(losses)) : wins.length ? Infinity : 0,
    maxDD: dd, worstStreak: worst, curve, pnl, trades: c
  }
}

export function groupBy(trades: Trade[], key: (t: Trade) => string[]) {
  const m = new Map<string, Trade[]>()
  for (const t of trades) if (isFinite(calc(t).r)) for (const k of key(t)) { if (!k) continue; m.set(k, [...(m.get(k) ?? []), t]) }
  return [...m.entries()].map(([k, l]) => ({ k, ...stats(l) })).sort((a, b) => b.n - a.n)
}

export const today = () => new Date().toLocaleDateString('sv-SE')
export const weekday = (d: string) => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(d + 'T12:00:00').getDay()]
/** ISO week id like 2026-W52, and its Monday. */
export function isoWeek(d: string) {
  const x = new Date(d + 'T12:00:00'); const day = (x.getDay() + 6) % 7
  const mon = new Date(x); mon.setDate(x.getDate() - day)
  const th = new Date(mon); th.setDate(mon.getDate() + 3)
  const jan4 = new Date(th.getFullYear(), 0, 4); const w = 1 + Math.round(((th.getTime() - jan4.getTime()) / 864e5 - 3 + ((jan4.getDay() + 6) % 7)) / 7)
  return { id: `${th.getFullYear()}-W${String(w).padStart(2, '0')}`, monday: mon.toLocaleDateString('sv-SE'), sunday: new Date(mon.getTime() + 6 * 864e5).toLocaleDateString('sv-SE') }
}
export const fmtR = (x: number) => isFinite(x) ? `${x >= 0 ? '+' : ''}${x.toFixed(2)}R` : '–'
export const fmtN = (x: number, dp = 2) => isFinite(x) ? x.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }) : '–'

export function toCSV(trades: Trade[]) {
  const cols = ['date', 'time', 'exitDate', 'market', 'dir', 'setup', 'tf', 'status', 'entry', 'stop', 'target', 'exit', 'size', 'fees', 'R', 'PnL', 'plannedRR', 'before', 'after', 'mistakes', 'grade', 'reason', 'notes', 'lesson', 'chart']
  const esc = (v: any) => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }
  const rows = trades.map(t => { const c = calc(t); return cols.map(k => k === 'R' ? (isFinite(c.r) ? c.r.toFixed(3) : '') : k === 'PnL' ? (isFinite(c.pnl) ? c.pnl.toFixed(2) : '') : k === 'plannedRR' ? (isFinite(c.rr) ? c.rr.toFixed(2) : '') : k === 'mistakes' ? (t.mistakes ?? []).join(' | ') : (t as any)[k]).map(esc).join(',') })
  return [cols.join(','), ...rows].join('\n')
}
