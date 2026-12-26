// Compound growth calculator (monthly compounding, fee deducted from the return).
(() => {
  const $ = id => document.getElementById(id), f = id => parseFloat($(id)?.value)
  const money = x => isFinite(x) ? x.toLocaleString('en-US', { maximumFractionDigits: 0 }) : '–'
  function run() {
    if (!$('cg')) return
    const P = Math.max(0, f('cg-p') || 0), M = Math.max(0, f('cg-m') || 0), r = (f('cg-r') || 0) / 100, y = Math.min(60, Math.max(1, Math.round(f('cg-y') || 1))), fee = Math.max(0, f('cg-f') || 0) / 100
    const sim = rate => { let v = P; const pts = [v]; for (let m = 1; m <= y * 12; m++) { v = v * (1 + rate / 12) + M; if (m % 12 === 0) pts.push(v) } return pts }
    const net = sim(r - fee), gross = sim(r), paid = P + M * 12 * y, end = net[net.length - 1]
    $('cg-v').textContent = money(end); $('cg-in').textContent = money(paid); $('cg-g').textContent = money(end - paid); $('cg-fee').textContent = money(gross[gross.length - 1] - end)
    const mx = Math.max(...gross), W = 300, H = 90
    const line = pts => pts.map((v, i) => `${(i / (pts.length - 1) * W).toFixed(1)},${(H - v / mx * (H - 4)).toFixed(1)}`).join(' ')
    const paidPts = Array.from({ length: y + 1 }, (_, i) => P + M * 12 * i)
    $('cg-chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" width="100%" height="90"><polyline points="${line(paidPts)}" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.5" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/><polyline points="${line(net)}" fill="none" stroke="#36B58A" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><span>Solid: value after fees · Dashed: money paid in</span>`
  }
  document.addEventListener('input', e => { if (e.target.closest('#cg')) run() })
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run()
})()
