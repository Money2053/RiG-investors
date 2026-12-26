// RiG Investors core: data loading, calculations and shared UI components.
// Data: markets.json (daily closes, Google Finance via the RiG Google Sheet), data/news.json
// (headlines, report dates, central-bank dates), data/courses.json (the Academy catalogue).
// Nothing is invented. When data does not exist the UI says so.
(() => {
  const $ = id => document.getElementById(id)
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const SECT = Object.fromEntries((window.RIG_SECTORS || []).map(([id, name, desc, kind]) => [id, { id, name, desc, kind }]))
  const CLS = window.RIG_CLASS || {}
  const MKT = { US: 'United States', Sweden: 'Sweden', India: 'India' }
  const REGION = { US: 'us', Sweden: 'sweden', India: 'asia' }
  const EXCH = s => s.endsWith('.ST') ? 'Nasdaq Stockholm' : s.endsWith('.NS') ? 'NSE India' : 'NYSE / Nasdaq'
  const short = s => s.replace(/\.(ST|NS)$/, '')
  const slug = t => encodeURIComponent(String(t).replace(/\./g, '_'))
  const H = p => (window.RIG?.href ? window.RIG.href(p) : p)
  const signed = (v, d = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d)
  const pct = (v, d = 1) => v == null || !isFinite(v) ? '<span class="flat">–</span>' : `<span class="${v > 0 ? 'up' : v < 0 ? 'down' : 'flat'}">${signed(v, d)}%</span>`
  const num = (v, d) => v == null || !isFinite(v) ? '–' : v.toLocaleString('en-US', { minimumFractionDigits: d ?? (v < 1000 ? 2 : 0), maximumFractionDigits: d ?? (v < 10 ? 4 : v < 1000 ? 2 : 0) })
  const fdate = (iso, o = { day: 'numeric', month: 'short', year: 'numeric' }) => iso ? new Date(iso + (iso.length === 10 ? 'T12:00:00Z' : '')).toLocaleDateString('en-GB', o) : '–'
  const todayIso = () => new Date().toISOString().slice(0, 10)
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } } }

  // ---------------- data ----------------
  let DATA = null, loading = null, COURSES = null, cLoading = null
  function load(force) {
    if (force) { loading = null; DATA = null }
    if (loading) return loading
    loading = Promise.all([
      fetch('markets.json', { cache: force ? 'reload' : 'default' }).then(r => { if (!r.ok) throw new Error('markets ' + r.status); return r.json() }),
      fetch('data/news.json').then(r => r.ok ? r.json() : null).catch(() => null),
    ]).then(([m, n]) => (DATA = build(m, n))).catch(e => { loading = null; throw e })
    return loading
  }
  function loadCourses() { return cLoading ??= fetch('data/courses.json').then(r => r.json()).then(j => (COURSES = j)).catch(e => { cLoading = null; throw e }) }
  function stats(x) {
    const d = x.d.filter(r => r[1] != null), n = d.length, c = d.map(r => r[1]), last = c[n - 1]
    const back = k => n > k ? (last / c[n - 1 - k] - 1) * 100 : null
    const yr = d.slice(-252), hi = Math.max(...yr.map(r => r[1])), lo = Math.min(...yr.map(r => r[1]))
    const y0 = d.findIndex(r => r[0] >= d[n - 1][0].slice(0, 4) + '-01-01')
    const ytd = y0 > 0 ? (last / c[y0 - 1] - 1) * 100 : null
    const rets = []; for (let i = Math.max(1, n - 252); i < n; i++) rets.push(Math.log(c[i] / c[i - 1]))
    const mean = rets.reduce((a, b) => a + b, 0) / rets.length
    const vol = Math.sqrt(rets.reduce((a, b) => a + (b - mean) ** 2, 0) / (rets.length - 1)) * Math.sqrt(252) * 100
    let peak = -Infinity, mdd = 0; for (const r of yr) { peak = Math.max(peak, r[1]); mdd = Math.min(mdd, (r[1] / peak - 1) * 100) }
    const L = x.d[x.d.length - 1]
    return { last, prev: c[n - 2], chg: last - c[n - 2], date: d[n - 1][0], d1: back(1), w1: back(5), m1: back(21), m3: back(63), m6: back(126), y1: back(252), ytd, hi, lo, pos: hi > lo ? (last - lo) / (hi - lo) * 100 : null, offHi: (last / hi - 1) * 100, vol, mdd, rsi: L[2], sma21: L[3], sma200: L[5], trend: x.trend, wrsi: x.w?.[x.w.length - 1]?.[2] }
  }
  const serialIso = v => { const n = Number(v); if (isFinite(n) && n > 20000 && n < 80000) return new Date(Math.round((Math.floor(n) - 25569) * 864e5)).toISOString().slice(0, 10); const t = Date.parse(String(v)); return isFinite(t) ? new Date(t).toISOString().slice(0, 10) : '' }
  function build(m, n) {
    const all = m.stocks.map(x => ({ ...x, k: stats(x), cls: CLS[x.t] }))
    const stocks = all.filter(x => MKT[x.m])
    const by = Object.fromEntries(all.map(x => [x.t, x]))
    const today = todayIso(), earn = {}
    for (const r of n?.raw?.earnings?.slice(1) || []) {
      let d = serialIso(r[4]); if (!r[0] || !d) continue
      let est = false; while (d < today) { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 91); d = t.toISOString().slice(0, 10); est = true }
      earn[r[0]] = { date: d, est, name: r[1], market: r[2] }
    }
    const news = []; const g = n?.raw?.news || []; const head = g[0] || []
    for (let c = 0; c < head.length; c += 6) {
      const [key, label] = String(head[c] || '').split('|'); if (!key) continue
      for (const r of g.slice(2)) {
        const t0 = String(r[c] ?? '').trim(), url = String(r[c + 1] ?? '').trim(); if (!t0 || !url.startsWith('http')) continue
        const mm = t0.match(/^(.*\S)\s+-\s+([^-]{2,60})$/); const tv = String(r[c + 2] ?? ''); const sn = Number(tv)
        news.push({ feed: key, label, title: mm ? mm[1] : t0, source: mm ? mm[2] : label, url, time: isFinite(sn) && sn > 20000 ? Math.round((sn - 25569) * 864e5) : (Date.parse(tv) || 0) })
      }
    }
    const seen = new Set(); const uniq = news.filter(x => { const k = x.title.toLowerCase().slice(0, 60); if (seen.has(k)) return false; seen.add(k); return true }).sort((a, b) => b.time - a.time)
    const skip = new Set(['bank', 'group', 'state', 'general', 'first', 'united', 'national', 'american', 'investor', 'charles'])
    const keys = stocks.map(x => { const base = x.n.replace(/\b(Corp(oration)?|Inc\.?|Ltd\.?|Limited|AB|plc|Class [AB]|[AB]|\(.*?\)|& Co\.?)\b/gi, '').trim(); const f = base.split(/\s+/)[0]; return [x.t, [base, f.length >= 4 && !skip.has(f.toLowerCase()) ? f : null].filter(Boolean)] })
    for (const it of uniq) it.tickers = keys.filter(([, ks]) => ks.some(k => new RegExp('(^|[^A-Za-z])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^A-Za-z])', 'i').test(it.title))).map(([t]) => t).slice(0, 3)
    const cb = []; const mac = n?.raw?.macro || []; const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
    for (const col of [0, 3]) { const y = parseInt(mac[0]?.[col]); if (!y) continue; for (const r of mac.slice(1)) { const mo = MONTHS.indexOf(String(r[col + 1] || '').toLowerCase().split('/')[0]); const ds = String(r[col + 2] || ''); const dd = ds.replace(/[^0-9-]/g, '').split('-').map(Number).filter(Boolean); if (mo < 0 || !dd.length) continue; cb.push({ bank: 'Federal Reserve (FOMC)', region: 'us', date: `${y}-${String(mo + 1).padStart(2, '0')}-${String(dd[dd.length - 1]).padStart(2, '0')}`, proj: ds.includes('*') }) } }
    for (const r of mac) if (String(r[0] || '').startsWith('riksbank')) for (const s of String(r[1] || '').split(',')) { const d = serialIso(s.trim()); if (d) cb.push({ bank: 'Riksbank', region: 'sweden', date: d }) }
    cb.sort((a, b) => a.date.localeCompare(b.date))
    const sectors = Object.values(SECT).map(s => {
      const list = stocks.filter(x => x.cls && (s.id === 'ai' ? x.cls[2] : x.cls[0] === s.id))
      const avg = k => { const v = list.map(x => x.k[k]).filter(v => v != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }
      return { ...s, list, n: list.length, d1: avg('d1'), w1: avg('w1'), m1: avg('m1'), m3: avg('m3'), y1: avg('y1'), above: list.filter(x => x.trend === 'Above').length }
    }).filter(s => s.n)
    const D = { asof: m.asof, newsAsof: n?.asof, all, stocks, by, earn, news: uniq, cb, sectors }
    D.reports = reports(D); D.articles = articles(D)
    return D
  }
  // equal-weighted index of a list of instruments, rebased to 100 over the last `days`
  function ewIndex(list, days) {
    const dates = list[0]?.d.slice(-days).map(r => r[0]) || []
    return dates.map(dt => { const v = list.map(x => { const rows = x.d.slice(-days - 1); const i = rows.findIndex(r => r[0] === dt); const b = rows.find(r => r[1] != null)?.[1]; return i >= 0 && rows[i][1] != null && b ? rows[i][1] / b * 100 : null }).filter(v => v != null); return [dt, v.length ? v.reduce((a, b) => a + b, 0) / v.length : null] })
  }

  // ---------------- research reports & articles (generated from data, clearly labelled) ----------------
  const DESK = 'RiG data desk (automated)'
  function reports(D) {
    const out = []
    for (const x of D.stocks) {
      const k = x.k, s = SECT[x.cls?.[0]]
      out.push({ id: 'co-' + x.t, kind: 'company', cat: 'Company research', title: `${x.n}: company data report`, subject: x.n, sym: x.t, sector: x.cls?.[0], market: x.m, date: D.asof, author: DESK, access: 'Free',
        summary: `${k.y1 != null ? (k.y1 >= 0 ? 'Up ' : 'Down ') + Math.abs(k.y1).toFixed(1) + '% over a year' : 'Price history'}, ${x.trend === 'Above' ? 'above' : 'below'} its 200-day average, RSI ${k.rsi?.toFixed(0)}. ${s ? s.name + '.' : ''}`, href: '/research/company/' + slug(x.t) })
    }
    for (const s of D.sectors) out.push({ id: 'sec-' + s.id, kind: 'sector', cat: 'Sector research', title: `${s.name}: sector report`, subject: s.name, sector: s.id, market: 'all', date: D.asof, author: DESK, access: 'Free',
      summary: `${s.n} companies, equal-weighted one-month change ${s.m1 >= 0 ? '+' : '−'}${Math.abs(s.m1 ?? 0).toFixed(1)}%, ${s.above} of ${s.n} above their 200-day average.`, href: '/research/sectors/' + s.id })
    return out
  }
  function articles(D) {
    const idx = ['SPX', 'NDX', 'OMXS30', 'NIFTY50'].map(s => D.by[s]).filter(Boolean)
    const wk = [...D.stocks].filter(x => x.k.w1 != null).sort((a, b) => b.k.w1 - a.k.w1)
    const secW = D.sectors.filter(s => s.id !== 'ai' && s.w1 != null).sort((a, b) => b.w1 - a.w1)
    const soon = Object.entries(D.earn).filter(([, e]) => { const d = (Date.parse(e.date) - Date.now()) / 864e5; return d >= 0 && d <= 21 }).sort((a, b) => a[1].date.localeCompare(b[1].date))
    const secM = D.sectors.filter(s => s.id !== 'ai' && s.m1 != null).sort((a, b) => b.m1 - a.m1)
    const out = [
      { slug: 'market-recap', cat: 'Market commentary', title: `Market recap: the week to ${fdate(D.asof, { day: 'numeric', month: 'long' })}`, date: D.asof, author: DESK,
        summary: `${idx.map(x => `${{ SPX: 'S&P 500', NDX: 'Nasdaq 100', OMXS30: 'OMXS30', NIFTY50: 'Nifty 50' }[x.t]} ${signed(x.k.w1)}%`).join(', ')} over five sessions. Leaders, laggards and sector moves.`,
        body: () => `<p>Over the last five trading sessions to ${fdate(D.asof)}, the major indices we follow moved as follows.</p>${table(['Index', 'Close', '5 days', '1 month'], idx.map(x => [esc(x.n), num(x.k.last), pct(x.k.w1), pct(x.k.m1)]))}
          <h2>Sectors</h2><p>Measured as the equal-weighted average of the companies we cover, ${esc(secW[0]?.name)} led the week (${pct(secW[0]?.w1)}) and ${esc(secW[secW.length - 1]?.name)} lagged (${pct(secW[secW.length - 1]?.w1)}).</p>${table(['Sector', '5 days', '1 month', 'Companies'], secW.map(s => [`<a href="${H('/research/sectors/' + s.id)}">${esc(s.name)}</a>`, pct(s.w1), pct(s.m1), s.n]))}
          <h2>Biggest moves among covered companies</h2>${table(['Company', 'Market', '5 days'], [...wk.slice(0, 5), ...wk.slice(-5).reverse()].map(x => [`<a href="${H('/research/company/' + slug(x.t))}">${esc(x.n)}</a>`, esc(x.m), pct(x.k.w1)]))}
          <p class="note">Five-session change in closing prices. Generated from daily closes; it describes what happened and is not a forecast or a recommendation.</p>` },
      { slug: 'earnings-ahead', cat: 'Market commentary', title: soon.length ? `Earnings ahead: ${soon.length} reports in the next three weeks` : 'Earnings ahead', date: D.asof, author: DESK,
        summary: soon.length ? `First up: ${soon.slice(0, 3).map(([, e]) => `${e.name} (${fdate(e.date, { day: 'numeric', month: 'short' })})`).join(', ')}. How each stock is positioned going in.` : 'No reports from covered companies in the next three weeks.',
        body: () => soon.length ? `<p>These companies on our coverage list report in the next 21 days. Dates marked <em>est.</em> have not been confirmed by the company yet.</p>${table(['Date', 'Company', 'Market', 'Trend', 'RSI', '1 month'], soon.map(([s, e]) => { const x = D.by[s]; return [fdate(e.date, { weekday: 'short', day: 'numeric', month: 'short' }) + (e.est ? ' <span class="vtag e">est.</span>' : ''), x ? `<a href="${H('/research/company/' + slug(s))}">${esc(e.name)}</a>` : esc(e.name), esc(e.market), x ? (x.trend === 'Above' ? 'Above 200d' : 'Below 200d') : '–', x?.k.rsi?.toFixed(0) ?? '–', x ? pct(x.k.m1) : '–'] }))}<p>Quarterly reports often move a stock sharply on the day. A strong run into a report raises expectations; a weak run can set up a relief move if results beat fears. Neither is predictable from the chart alone.</p>` : '<p>No reports from covered companies are scheduled in the next three weeks.</p>' },
      { slug: 'sector-momentum', cat: 'Market commentary', title: 'Sector momentum: one-month scorecard', date: D.asof, author: DESK,
        summary: `${secM[0]?.name} leads with ${signed(secM[0]?.m1 ?? 0)}%; ${secM[secM.length - 1]?.name} trails with ${signed(secM[secM.length - 1]?.m1 ?? 0)}%.`,
        body: () => `<p>One-month price change, equal-weighted across the companies we cover in each sector, with the share trading above their 200-day average as a breadth measure.</p>${table(['Sector', '1 month', '3 months', '1 year', 'Above 200d'], secM.map(s => [`<a href="${H('/research/sectors/' + s.id)}">${esc(s.name)}</a>`, pct(s.m1), pct(s.m3), pct(s.y1), `${s.above}/${s.n}`]))}<p class="note">Coverage is limited to the companies on our list, so these are not official sector index returns.</p>` },
    ]
    for (const a of out) { a.kind = 'commentary'; a.href = '/journal/article/' + a.slug; a.min = Math.max(2, Math.round(a.body().replace(/<[^>]+>/g, ' ').split(/\s+/).length / 200)) }
    return out
  }
  const table = (head, rows) => `<div class="tscroll"><table class="ftable"><thead><tr>${head.map((h, i) => `<th${i ? ' class="r"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="r num"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`

  // ---------------- components ----------------
  const mono = (s, cls = '') => `<span class="mono ${cls}" aria-hidden="true">${esc(short(s).replace(/[^A-Z0-9&]/gi, '').slice(0, 4))}</span>`
  function spark(rows, w = 120, h = 34) {
    const c = rows.map(r => Array.isArray(r) ? r[1] : r).filter(v => v != null); if (c.length < 2) return ''
    const mn = Math.min(...c), mx = Math.max(...c), sp = mx - mn || 1
    const p = c.map((v, i) => `${(i / (c.length - 1) * w).toFixed(1)},${(h - 2 - (v - mn) / sp * (h - 4)).toFixed(1)}`).join(' ')
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${p}" fill="none" stroke="${c[c.length - 1] >= c[0] ? 'var(--up)' : 'var(--down)'}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`
  }
  const tag = k => ({ v: '<span class="vtag v">Verified data</span>', c: '<span class="vtag c">Calculated</span>', e: '<span class="vtag e">Estimate</span>', n: '<span class="vtag n">Not available yet</span>', a: '<span class="vtag a">Analysis · opinion</span>' }[k])
  // line chart with axes, units, legend, tooltip and source
  let chartN = 0
  function lineChart({ series, title, unit, source, height = 260, yFmt = v => num(v) }) {
    const id = 'lc' + (++chartN)
    const dates = series[0].rows.map(r => r[0])
    return `<figure class="lchart" id="${id}" data-chart='${esc(JSON.stringify({ series: series.map(s => ({ name: s.name, color: s.color, dash: s.dash, rows: s.rows })), unit, height }))}'>
      <figcaption><b>${esc(title)}</b>${unit ? `<span class="unit">${esc(unit)}</span>` : ''}</figcaption>
      <div class="lc-legend">${series.map(s => `<span><i style="background:${s.color}${s.dash ? ';background:repeating-linear-gradient(90deg,' + s.color + ' 0 4px,transparent 4px 7px)' : ''}"></i>${esc(s.name)}</span>`).join('')}</div>
      <div class="lc-plot"></div><div class="lc-tip" hidden></div>
      ${source ? `<p class="lc-src">${esc(source)}</p>` : ''}</figure>`
  }
  function drawCharts(root = document) {
    for (const fig of root.querySelectorAll('figure.lchart[data-chart]:not([data-drawn])')) {
      const cfg = JSON.parse(fig.dataset.chart); const plot = fig.querySelector('.lc-plot'), tip = fig.querySelector('.lc-tip')
      const draw = () => {
        const W = Math.max(280, plot.clientWidth || 600), Hh = cfg.height, m = { l: 8, r: 58, t: 10, b: 30 }
        const all = cfg.series.flatMap(s => s.rows.map(r => r[1])).filter(v => v != null); if (!all.length) { plot.innerHTML = '<p class="note">No data.</p>'; return }
        const mn = Math.min(...all), mx = Math.max(...all), pad = (mx - mn) * .06 || 1, n = cfg.series[0].rows.length
        const X = i => m.l + i / Math.max(1, n - 1) * (W - m.l - m.r), Y = v => m.t + (mx + pad - v) / (mx - mn + 2 * pad) * (Hh - m.t - m.b)
        const ticks = [0, 1, 2, 3, 4].map(i => mn - pad + (mx - mn + 2 * pad) * i / 4)
        const xt = [...new Set([0, .25, .5, .75, 1].map(f => Math.round(f * (n - 1))))]
        const cf = v => Math.abs(v) >= 1e9 ? (v / 1e9).toFixed(Math.abs(v) >= 1e11 ? 0 : 1) + ' bn' : Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(0) + ' m' : num(v, Math.abs(v) < 10 ? 2 : Math.abs(v) < 1000 ? 1 : 0)
        const rows = cfg.series[0].rows
        let g = ticks.map(v => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${W - m.r + 6}" y="${Y(v) + 4}" class="axis">${cf(v)}</text>`).join('')
        g += xt.map((i, j) => `<text x="${X(i)}" y="${Hh - 10}" class="axis" text-anchor="${j === 0 ? 'start' : j === xt.length - 1 ? 'end' : 'middle'}">${fdate(rows[i][0], n < 20 ? { month: 'short', year: 'numeric' } : n > 300 ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' })}</text>`).join('')
        for (const s of cfg.series) { let p = ''; s.rows.forEach((r, i) => { if (r[1] != null) p += (p ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(r[1]).toFixed(1) }); g += `<path d="${p}" fill="none" stroke="${s.color}" stroke-width="${s.dash ? 1.3 : 1.9}" ${s.dash ? 'stroke-dasharray="4 3"' : ''}/>` }
        g += `<line class="xh" x1="0" x2="0" y1="${m.t}" y2="${Hh - m.b}" hidden/>` + cfg.series.map((s, k) => `<circle class="dot" data-k="${k}" r="3.5" fill="${s.color}" hidden/>`).join('')
        plot.innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" width="100%" height="${Hh}" role="img" aria-label="${esc(fig.querySelector('figcaption b').textContent)}">${g}<rect class="hit" x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${Hh - m.t - m.b}" fill="transparent"/></svg>`
        const svg = plot.querySelector('svg'), xh = svg.querySelector('.xh')
        const move = ev => {
          const r = svg.getBoundingClientRect(); const px = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left; const sx = px * W / r.width
          const i = Math.max(0, Math.min(n - 1, Math.round((sx - m.l) / (W - m.l - m.r) * (n - 1))))
          xh.removeAttribute('hidden'); xh.setAttribute('x1', X(i)); xh.setAttribute('x2', X(i))
          svg.querySelectorAll('.dot').forEach(d => { const v = cfg.series[+d.dataset.k].rows[i]?.[1]; if (v == null) { d.setAttribute('hidden', ''); return } d.removeAttribute('hidden'); d.setAttribute('cx', X(i)); d.setAttribute('cy', Y(v)) })
          tip.hidden = false
          tip.innerHTML = `<b>${fdate(rows[i][0])}</b>` + cfg.series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}: <b>${s.rows[i]?.[1] == null ? '–' : cf(s.rows[i][1])}${cfg.unit && cfg.unit.startsWith('Index') ? '' : ''}</b></span>`).join('')
          const left = X(i) / W * r.width; tip.style.left = Math.min(r.width - 170, Math.max(0, left + 12)) + 'px'
        }
        svg.addEventListener('mousemove', move); svg.addEventListener('touchmove', move, { passive: true })
        svg.addEventListener('mouseleave', () => { tip.hidden = true; xh.setAttribute('hidden', ''); svg.querySelectorAll('.dot').forEach(d => d.setAttribute('hidden', '')) })
      }
      draw(); fig.dataset.drawn = 1
      new ResizeObserver(() => draw()).observe(plot)
    }
  }
  // the four data states
  const skel = (n = 3, cls = '') => `<div class="skel ${cls}" role="status" aria-label="Loading">${Array.from({ length: n }, () => '<i></i>').join('')}<span class="sr">Loading…</span></div>`
  const empty = (title, why, action = '') => `<div class="empty-st" role="status"><b>${esc(title)}</b><p>${why}</p>${action}</div>`
  const errorBox = (what, retryId) => `<div class="err-st" role="alert"><b>${esc(what)} could not be loaded.</b><p>Check your connection and try again. If it keeps failing, the data file may be updating; try again in a minute.</p><button class="btn sm" type="button" id="${retryId}">Retry</button></div>`

  // company search with suggestions (name, ticker, exchange), keyboard navigation and a search action
  function attachSearch(input, { onEnter } = {}) {
    if (!input || input.dataset.wired) return; input.dataset.wired = 1
    const wrap = input.closest('.searchwrap')
    const box = document.createElement('ul'); box.className = 'suggest'; box.setAttribute('role', 'listbox'); box.id = input.id + '-sug'; box.hidden = true; wrap.appendChild(box)
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-controls', box.id); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-expanded', 'false')
    let hits = [], sel = -1
    const find = q => {
      q = q.trim().toLowerCase(); if (!q || !DATA) return []
      const sc = x => { const t = x.t.toLowerCase(), sh = short(x.t).toLowerCase(), nm = x.n.toLowerCase(); return sh === q || t === q ? 100 : sh.startsWith(q) ? 80 : nm.startsWith(q) ? 60 : nm.includes(q) ? 40 : (x.cls?.[1] || '').toLowerCase().includes(q) ? 15 : (SECT[x.cls?.[0]]?.name || '').toLowerCase().includes(q) ? 10 : 0 }
      const cs = DATA.stocks.map(x => [sc(x), x]).filter(([s]) => s).sort((a, b) => b[0] - a[0]).slice(0, 7).map(([, x]) => ({ h: '/research/company/' + slug(x.t), t: x.n, d: `${short(x.t)} · ${EXCH(x.t)} · ${SECT[x.cls?.[0]]?.name || ''}`, ic: x.t, ch: x.k.d1 }))
      const ss = DATA.sectors.filter(s => s.name.toLowerCase().includes(q)).slice(0, 3).map(s => ({ h: '/research/sectors/' + s.id, t: s.name, d: `Sector · ${s.n} companies`, sec: 1 }))
      return [...cs, ...ss]
    }
    const render = () => {
      if (!input.value.trim()) { box.hidden = true; input.setAttribute('aria-expanded', 'false'); return }
      if (!DATA) { box.innerHTML = '<li class="sg-empty">Loading companies…</li>'; box.hidden = false; return }
      hits = find(input.value); sel = hits.length ? 0 : -1
      box.innerHTML = hits.length ? hits.map((h, i) => `<li role="presentation"><a role="option" id="${box.id}-${i}" href="${h.h}" aria-selected="${i === sel}">${h.sec ? '<span class="mono sec">◧</span>' : mono(h.ic)}<span class="sg-t"><b>${esc(h.t)}</b><span>${esc(h.d)}</span></span>${h.ch != null ? `<span class="sg-c">${pct(h.ch, 2)}</span>` : ''}</a></li>`).join('')
        : `<li class="sg-empty"><b>No company matches “${esc(input.value)}”.</b> We cover ${DATA.stocks.length} companies in the US, Sweden and India. Try a ticker such as NVDA or VOLV-B, or a sector such as Defence.</li>`
      box.hidden = false; input.setAttribute('aria-expanded', 'true'); input.setAttribute('aria-activedescendant', sel >= 0 ? `${box.id}-${sel}` : '')
    }
    const mark = () => { box.querySelectorAll('a').forEach((a, i) => a.setAttribute('aria-selected', String(i === sel))); input.setAttribute('aria-activedescendant', `${box.id}-${sel}`); $(`${box.id}-${sel}`)?.scrollIntoView({ block: 'nearest' }) }
    const submit = () => { if (!DATA) return; if (!hits.length) hits = find(input.value); const h = hits[sel >= 0 ? sel : 0]; if (h) { box.hidden = true; input.blur(); RIG.go(h.h) } else render() }
    input.addEventListener('focus', () => { load().then(render).catch(() => { }) })
    input.addEventListener('input', () => { render(); load().then(render).catch(() => { }) })
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); sel = (sel + 1) % hits.length; mark() }
      else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); sel = (sel - 1 + hits.length) % hits.length; mark() }
      else if (e.key === 'Enter') { e.preventDefault(); submit() }
      else if (e.key === 'Escape') { box.hidden = true; input.setAttribute('aria-expanded', 'false') }
    })
    wrap.querySelector('.search-go')?.addEventListener('click', submit)
    document.addEventListener('click', e => { if (!wrap.contains(e.target)) box.hidden = true })
    box.addEventListener('click', () => { box.hidden = true })
    return { find }
  }
  const searchBox = (id, ph, cls = '') => `<div class="searchwrap ${cls}"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13.5 13.5L18 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><input id="${id}" type="search" autocomplete="off" spellcheck="false" placeholder="${esc(ph)}" aria-label="${esc(ph)}"><button class="btn primary search-go" type="button">Search</button></div>`

  // cards
  const reportCard = (r, D) => {
    const x = r.sym ? D.by[r.sym] : null
    const vis = x ? `<div class="rc-vis">${mono(x.t, 'lg')}<div class="rc-sp">${spark(x.d.slice(-63), 160, 40)}</div></div>` : r.kind === 'sector' ? `<div class="rc-vis sector"><span class="sv-n">${D.sectors.find(s => s.id === r.sector)?.n ?? ''}</span><span>companies</span></div>` : `<div class="rc-vis comm"><span>${esc(r.cat)}</span></div>`
    return `<a class="rcard" href="${H(r.href)}">${vis}<div class="rc-b"><div class="rc-meta"><span class="badge cat-${r.kind}">${esc(r.cat)}</span><span>${esc(r.kind === 'company' ? (SECT[r.sector]?.name || '') : r.kind === 'sector' ? 'Sector' : 'Markets')}</span></div><h3>${esc(r.title)}</h3><p>${esc(r.summary)}</p><div class="rc-f"><span>${fdate(r.date)} · ${esc(r.author)}</span><span class="badge acc-free">${esc(r.access || 'Free')}</span></div><span class="rc-more">Read more →</span></div></a>`
  }
  const companyCard = x => `<a class="ccard" href="${H('/research/company/' + slug(x.t))}">${mono(x.t)}<div class="cc-b"><b>${esc(x.n)}</b><span>${esc(short(x.t))} · ${esc(EXCH(x.t))}</span><span class="cc-s">${esc(SECT[x.cls?.[0]]?.name || '')}</span></div><div class="cc-px"><b class="num">${num(x.k.last)} <small>${esc(x.cur || '')}</small></b>${pct(x.k.d1, 2)}<span class="cc-d">${fdate(x.k.date, { day: 'numeric', month: 'short' })}</span></div></a>`
  const marketCard = (x, name) => `<a class="mcard" href="${H('/tools/chartogram/' + slug(x.t))}"><span class="mc-n">${esc(name || x.n)}</span><b class="num">${num(x.k.last)}</b><span class="mc-c num">${x.k.chg >= 0 ? '+' : '−'}${num(Math.abs(x.k.chg))} ${pct(x.k.d1, 2)}</span>${spark(x.d.slice(-22), 200, 30)}<span class="mc-t">Close ${fdate(x.k.date, { day: 'numeric', month: 'short' })} · end of day</span></a>`
  const sectorCard = s => `<div class="scard"><div class="sc-h"><h3><a href="${H('/research/sectors/' + s.id)}">${esc(s.name)}</a></h3>${s.kind === 'theme' ? '<span class="badge">Theme</span>' : ''}</div><p>${esc(s.desc)}</p><dl><div><dt>Companies</dt><dd>${s.n}</dd></div><div><dt>1 month</dt><dd>${pct(s.m1)}</dd></div><div><dt>1 year</dt><dd>${pct(s.y1)}</dd></div><div><dt>Above 200d</dt><dd>${s.above}/${s.n}</dd></div></dl><div class="sc-co">${s.list.slice(0, 5).map(x => `<a href="${H('/research/company/' + slug(x.t))}" title="${esc(x.n)}">${esc(short(x.t))}</a>`).join('')}${s.n > 5 ? `<span>+${s.n - 5}</span>` : ''}</div><a class="sc-link" href="${H('/research/sectors/' + s.id)}">Sector research →</a></div>`
  const articleCard = (a, big) => `<a class="acard${big ? ' big' : ''} ak-${a.kind}" href="${H(a.href)}"${a.ext ? ' target="_blank" rel="noopener noreferrer"' : ''}><div class="ac-meta"><span class="badge cat-${a.kind}">${esc(a.cat)}</span>${a.date ? `<span>${fdate(a.date)}</span>` : ''}${a.min ? `<span>${a.min} min read</span>` : ''}</div><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p><span class="rc-more">${a.ext ? 'Read on ' + esc(a.source) + ' ↗' : a.kind === 'education' ? 'Open lesson →' : 'Read article →'}</span></a>`
  const srcLine = D => `Prices: end-of-day closes from Google Finance via the RiG Google Sheet, last session ${fdate(D.asof)}. Delayed, not real-time. Headlines: public RSS feeds${D.newsAsof ? `, collected ${new Date(D.newsAsof).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}.`

  // pagination
  function pager(total, page, per, onPage, host) {
    const pages = Math.ceil(total / per); if (pages <= 1) { host.innerHTML = ''; return }
    host.innerHTML = `<nav class="pager2" aria-label="Pages"><button class="btn sm" type="button" data-p="${page - 1}" ${page <= 1 ? 'disabled' : ''}>← Previous</button><span>Page ${page} of ${pages}</span><button class="btn sm" type="button" data-p="${page + 1}" ${page >= pages ? 'disabled' : ''}>Next →</button></nav>`
    host.querySelectorAll('[data-p]').forEach(b => b.onclick = () => onPage(+b.dataset.p))
  }

  // watchlist and recently viewed (this browser)
  const watch = { list: () => store.get('rig-watchlist', []), has: s => watch.list().includes(s), toggle: s => { const l = watch.list(); const i = l.indexOf(s); i >= 0 ? l.splice(i, 1) : l.unshift(s); store.set('rig-watchlist', l.slice(0, 30)); return i < 0 } }
  const recent = { list: () => store.get('rig-recent', []), add: s => { const l = recent.list().filter(x => x !== s); l.unshift(s); store.set('rig-recent', l.slice(0, 8)) } }

  window.RIGC = { slug, $, esc, SECT, CLS, MKT, REGION, EXCH, short, H, pct, num, signed, fdate, todayIso, store, load, loadCourses, get data() { return DATA }, get courses() { return COURSES }, ewIndex, mono, spark, tag, lineChart, drawCharts, skel, empty, errorBox, attachSearch, searchBox, reportCard, companyCard, marketCard, sectorCard, articleCard, srcLine, pager, watch, recent, table, DESK }
})()
