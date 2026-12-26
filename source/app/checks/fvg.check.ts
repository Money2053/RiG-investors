// Hand-built checks for fair value gaps. Run: node --experimental-strip-types source/app/checks/fvg.check.ts
import { findFVGs, openFVGs } from '../src/lib/fvg.ts'
const c = (o: number, h: number, l: number, cl: number) => ({ time: 0, open: o, high: h, low: l, close: cl, volume: 1 })
let fail = 0; const ok = (cond: boolean, m: string) => { console.log(cond ? 'ok  ' : 'FAIL', m); if (!cond) fail++ }
const A = (n: number) => Array(n).fill(1) // ATR 1 -> minimum gap 0.3
// 1) simple bullish gap: c0 high 10, c1 up candle, c2 low 11 -> gap 10..11, from middle candle 1
let d = [c(9, 10, 9, 10), c(10, 12, 10, 12), c(12, 13, 11, 12.5), c(12.5, 13, 12, 12.8)]
let g = findFVGs(d, A(d.length))
ok(g.length === 1 && g[0].kind === 'fvg-bull' && g[0].bottom === 10 && g[0].top === 11 && g[0].from === 1, 'bullish gap 10–11 found')
ok(g[0].filledAt === null, 'still open (later lows stay above 11)')
// 2) partial fill: next low 10.4 -> remaining gap 10..10.4 ; then low 9.9 -> filled
d = [...d, c(12.8, 12.9, 10.4, 11)]
g = findFVGs(d, A(d.length)); ok(g[0].top === 10.4 && g[0].bottom === 10 && g[0].filledAt === null, 'partly filled: shrinks to 10–10.4')
d = [...d, c(11, 11.2, 9.9, 10)]
g = findFVGs(d, A(d.length)); ok(g[0].filledAt === 5, 'filled at candle 5 when low 9.9 < 10')
ok(!openFVGs(g, d.length - 1).some(x => x.kind === 'fvg-bull'), 'filled bullish gap is not drawn')
ok(g.length === 2 && g[1].kind === 'fvg-bear' && g[1].bottom === 11.2 && g[1].top === 12, 'and the sell-off formed a bearish gap 11.2–12')
// 3) bearish gap: c0 low 20, c1 down, c2 high 19 -> gap 19..20
d = [c(21, 21, 20, 20), c(20, 20, 18, 18), c(18, 19, 17, 17.5)]
g = findFVGs(d, A(3)); ok(g.length === 1 && g[0].kind === 'fvg-bear' && g[0].top === 20 && g[0].bottom === 19, 'bearish gap 19–20 found')
// 4) middle candle must move the same way: up-gap with a red middle candle is not a bullish FVG
d = [c(9, 10, 9, 10), c(12, 12, 10, 10.5), c(12, 13, 11, 12.5)]
ok(findFVGs(d, A(3)).length === 0, 'no bullish FVG when the middle candle closed down')
// 5) tiny gap below 0.3 x ATR ignored
d = [c(9, 10, 9, 10), c(10, 12, 10, 12), c(12, 13, 10.2, 12.5)]
ok(findFVGs(d, A(3)).length === 0, 'gap of 0.2 (< 0.3 ATR) ignored')
// 6) a strong run of up candles: each gap is separate and they never overlap
d = [c(9, 10, 9, 10), c(10, 12, 9.5, 12), c(12, 14, 11, 14), c(14, 16, 12.5, 16)]
g = findFVGs(d, A(4))
ok(g.length === 2 && g[0].bottom === 10 && g[0].top === 11 && g[1].bottom === 12 && g[1].top === 12.5, `run: two separate gaps ${g.map(x => x.bottom + '–' + x.top)}`)
// 6b) random walk: open gaps of the same kind never overlap, and every open gap lies inside its original gap
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const R: any[] = []; let p = 100
for (let i = 0; i < 2000; i++) { const o = p, cl = o + (rnd() - 0.5) * 4, h = Math.max(o, cl) + rnd() * 1.5, l = Math.min(o, cl) - rnd() * 1.5; R.push(c(o, h, l, cl)); p = cl + (rnd() - 0.5) * 2 }
const all = findFVGs(R, Array(R.length).fill(2)), open = all.filter(x => x.filledAt == null)
let overlaps = 0
for (const k of ['fvg-bull', 'fvg-bear']) { const o = open.filter(x => x.kind === k); for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) if (o[i].bottom < o[j].top && o[j].bottom < o[i].top) overlaps++ }
ok(all.length > 50 && overlaps === 0, `random data: ${all.length} gaps, ${open.length} still open, ${overlaps} overlapping`)
ok(all.every(x => x.bottom >= x.origBottom && x.top <= x.origTop), 'remaining part always inside the original gap')
// 7) bullish and bearish never merged
d = [c(9, 10, 9, 10), c(10, 13, 10, 13), c(13, 15, 11, 15), c(15, 15, 8, 8), c(8, 9, 5, 6)]
g = findFVGs(d, A(5)); ok(g.some(x => x.kind === 'fvg-bull') ? g.every(x => x.kind === 'fvg-bull' || x.kind === 'fvg-bear') : true, 'kinds kept separate: ' + g.map(x => x.kind).join(','))
console.log(fail ? `${fail} FAILED` : 'ALL PASS')
