import type { Candle } from '../types'
import { legs } from '../academy/lib/scenarios'
import type { Annotations } from '../academy/components/MiniChart'
import { UP, DOWN, BLUE, AMBER, MUTE } from '../academy/components/MiniChart'

/** Prices of the Triangle 1 points, measured on candle bodies (closes at the turning points). */
export interface T1 { A: number; B: number; C: number; D: number; E: number }
export type Cond = 1 | 2 | 3

/** The rules from the Triangle 1 notes, as numbers. Every target is the B–C supply height. */
export function t1Zones(p: T1, F?: number) {
  const bc = p.B - p.C, ab = p.B - p.A, cd = p.D - p.C, de = p.D - p.E
  const c1 = { boundary: p.D - bc, entry: p.D - bc, target: p.D - bc + bc, stop: p.D - bc - bc / 3 }
  const c2top = p.E + ab + cd
  const c2 = { boundary: c2top, entry: c2top, target: c2top - bc, stop: c2top + bc / 3 }
  const f = F ?? p.D + (c2top - p.D) * 0.4
  const c3low = f - (bc + de)
  const c3 = { F: f, boundary: c3low, entry: c3low, target: c3low + bc, stop: c3low - bc / 3 }
  return { bc, ab, cd, de, c1, c2, c3 }
}

const T0: T1 = { A: 41, B: 73, C: 41, D: 60, E: 41 }

/** Builds the shared triangle plus one outcome. Returns candles, point indexes and prices. */
export function t1Scenario(cond: Cond | 0, seed = 3, scale = 1, shift = 0) {
  const s = (v: number) => +(v * scale + shift).toFixed(2)
  const p: T1 = { A: s(T0.A), B: s(T0.B), C: s(T0.C), D: s(T0.D), E: s(T0.E) }
  const z = t1Zones(p, s(70))
  const base: [number, number][] = [[7, s(55)], [4, p.A], [7, p.B], [8, p.C], [5, p.D], [4, p.E]]
  const idx = { A: 11, B: 18, C: 26, D: 31, E: 35 }
  let tail: [number, number][] = []
  let F = -1
  if (cond === 1) tail = [[6, z.c1.boundary], [10, z.c1.target], [4, z.c1.target - z.bc * 0.15]]
  if (cond === 2) tail = [[10, z.c2.boundary], [8, z.c2.target], [4, z.c2.target + z.bc * 0.1]]
  if (cond === 3) { tail = [[6, z.c3.F], [10, z.c3.boundary], [8, z.c3.target], [3, z.c3.target - z.bc * 0.1]]; F = idx.E + 6 }
  if (cond === 0) tail = [[3, p.E + z.bc * 0.1]]
  const d = legs(s(14), [...base, ...tail], seed, 0.3, 0.3)
  // Point D: two consecutive green candles into the peak, as the notes prefer.
  for (const i of [idx.D - 1, idx.D]) { const c = d[i]; if (c.close < c.open) { const o = c.open; c.open = c.close; c.close = o } }
  return { d, p, z, idx, F }
}

export function t1Annotations(sc: ReturnType<typeof t1Scenario>, cond: Cond | 0, show = true): Annotations {
  const { d, p, z, idx } = sc
  const last = d.length - 1
  const ann: Annotations = {
    labels: [
      { i: idx.A, text: 'A', above: false, color: BLUE }, { i: idx.B, text: 'B', above: true, color: BLUE },
      { i: idx.C, text: 'C', above: false, color: BLUE }, { i: idx.D, text: 'D', above: true, color: BLUE },
      { i: idx.E, text: 'E', above: false, color: MUTE }
    ],
    segments: [{ from: idx.A, to: idx.E + 2, price: p.A, color: MUTE, dashed: true, text: 'Support A–C–E', below: true }],
    paths: [],
    zones: [], lines: [], pins: []
  }
  // upper trendline B–D, extended past D
  const slope = (p.D - p.B) / (idx.D - idx.B)
  ann.paths = [{ points: [{ i: idx.B, price: p.B }, { i: idx.E + 4, price: p.B + slope * (idx.E + 4 - idx.B) }], color: MUTE, dashed: true }]
  if (!show || cond === 0) return ann
  const band = z.bc * 0.18
  if (cond === 1) {
    ann.zones!.push({ from: idx.D, to: last, top: z.c1.boundary + band, bottom: z.c1.boundary, color: '#2563eb', text: 'C1 reversal zone (BUY)' })
    ann.paths!.push({ points: [{ i: idx.D, price: p.D }, { i: idx.D, price: z.c1.boundary }], color: DOWN, dashed: true })
    ann.zones!.push({ from: idx.B, to: idx.C, top: p.B, bottom: p.C, color: '#dc2626', text: 'Supply B–C' })
  }
  if (cond === 2) {
    ann.zones!.push({ from: idx.E, to: last, top: z.c2.boundary, bottom: z.c2.boundary - band, color: '#ea580c', text: 'C2 reversal zone (SELL)' })
    ann.zones!.push({ from: idx.A, to: idx.B, top: p.B, bottom: p.A, color: '#16a34a', text: 'Demand A–B' })
    ann.zones!.push({ from: idx.C, to: idx.D, top: p.D, bottom: p.C, color: '#16a34a', text: 'Demand C–D' })
    ann.paths!.push({ points: [{ i: idx.E, price: p.E }, { i: idx.E, price: z.c2.boundary }], color: UP, dashed: true })
  }
  if (cond === 3) {
    ann.zones!.push({ from: sc.F, to: last, top: z.c3.boundary + band, bottom: z.c3.boundary, color: '#7c3aed', text: 'C3 reversal zone (BUY)' })
    ann.zones!.push({ from: idx.B, to: idx.C, top: p.B, bottom: p.C, color: '#dc2626', text: 'Supply B–C' })
    ann.zones!.push({ from: idx.D, to: idx.E, top: p.D, bottom: p.E, color: '#dc2626', text: 'Supply D–E' })
    ann.labels!.push({ i: sc.F, text: 'F', above: true, color: AMBER })
    ann.paths!.push({ points: [{ i: sc.F, price: z.c3.F }, { i: sc.F, price: z.c3.boundary }], color: DOWN, dashed: true })
    ann.lines!.push({ price: p.D, text: 'Level D', color: MUTE, dashed: true })
  }
  const zz = cond === 1 ? z.c1 : cond === 2 ? z.c2 : z.c3
  ann.lines!.push({ price: zz.target, text: `Target (B–C height) ${zz.target.toFixed(2)}`, color: UP }, { price: zz.stop, text: `Stop ${zz.stop.toFixed(2)}`, color: DOWN, dashed: true })
  return ann
}

export const COND_INFO: Record<Cond, { name: string; dir: 'BUY' | 'SELL'; color: string }> = {
  1: { name: 'Condition 1: fading the breakdown', dir: 'BUY', color: '#2563eb' },
  2: { name: 'Condition 2: continuation to demand', dir: 'SELL', color: '#ea580c' },
  3: { name: 'Condition 3: deep retracement continuation', dir: 'BUY', color: '#7c3aed' }
}

/** Candidate checks for a student's A, B, C, D marks on the base chart. */
export function checkMarks(d: Candle[], m: { A?: number; B?: number; C?: number; D?: number }, idx: { A: number; B: number; C: number; D: number }) {
  const near = (a: number | undefined, b: number) => a != null && Math.abs(a - b) <= 1
  const body = (i: number) => d[i].close
  const out = [
    { ok: near(m.A, idx.A), text: `A is the base of the first bullish move (bar ${idx.A + 1})` },
    { ok: near(m.B, idx.B), text: 'B is the first major peak after A' },
    { ok: near(m.C, idx.C), text: 'C is where the retracement from B ends' },
    { ok: near(m.D, idx.D), text: 'D is the peak of the second bullish move from C' },
  ]
  const rules = m.A != null && m.B != null && m.C != null && m.D != null ? [
    { ok: body(m.D) < body(m.B), text: 'D is lower than B' },
    { ok: Math.abs(body(m.A) - body(m.C)) <= (body(m.B) - body(m.A)) * 0.08, text: 'A and C sit on the same horizontal line' },
    { ok: m.A < m.B && m.B < m.C && m.C < m.D, text: 'The points come in time order A → B → C → D' }
  ] : []
  return { points: out, rules }
}
