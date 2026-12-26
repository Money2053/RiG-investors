// RiG Investors research layer: research home, company pages, sector research, stock discovery,
// market intelligence and the home-page widgets. Everything shown is computed from the site's
// real data files (markets.json: daily closes from Google Finance; data/news.json: RSS headlines,
// report dates and central-bank dates). Nothing is invented: what the data can't support is
// labelled "not available yet".
(() => {
  const $ = id => document.getElementById(id)
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const SECT = Object.fromEntries((window.RIG_SECTORS || []).map(([id, name, desc, kind]) => [id, { id, name, desc, kind }]))
  const CLS = window.RIG_CLASS || {}
  const MKT = { US: 'United States', Sweden: 'Sweden', India: 'India' }
  const EXCH = s => s.endsWith('.ST') ? 'Nasdaq Stockholm' : s.endsWith('.NS') ? 'NSE (India)' : 'US exchange (NYSE / Nasdaq)'
  const short = s => s.replace(/\.(ST|NS)$/, '')
  const pct = (v, d = 1) => v == null || !isFinite(v) ? '<span class="flat">–</span>' : `<span class="${v > 0 ? 'up' : v < 0 ? 'down' : 'flat'}">${v > 0 ? '+' : ''}${v.toFixed(d)}%</span>`
  const num = (v, d) => v == null ? '–' : v.toLocaleString('en-US', { minimumFractionDigits: d ?? (v < 10 ? 2 : v < 1000 ? 2 : 0), maximumFractionDigits: d ?? (v < 10 ? 4 : v < 1000 ? 2 : 0) })
  const fdate = (iso, o = { day: 'numeric', month: 'short', year: 'numeric' }) => iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', o) : '–'
  const todayIso = () => new Date().toISOString().slice(0, 10)

  // ---------------- data ----------------
  let DATA = null, loading = null
  function load() {
    if (loading) return loading
    loading = Promise.all([
      fetch('markets.json').then(r => r.json()),
      fetch('data/news.json').then(r => r.json()).catch(() => null),
    ]).then(([m, n]) => (DATA = build(m, n))).catch(e => { loading = null; throw e })
    return loading
  }
  function stats(x) {
    const d = x.d.filter(r => r[1] != null), n = d.length, c = d.map(r => r[1]), last = c[n - 1]
    const back = k => n > k ? (last / c[n - 1 - k] - 1) * 100 : null
    const yr = d.slice(-252), hi = Math.max(...yr.map(r => r[1])), lo = Math.min(...yr.map(r => r[1]))
    const y0 = d.find(r => r[0] >= d[n - 1][0].slice(0, 4) + '-01-01'), iy = d.indexOf(y0)
    const ytd = iy > 0 ? (last / c[iy - 1] - 1) * 100 : null
    const rets = []; for (let i = Math.max(1, n - 252); i < n; i++) rets.push(Math.log(c[i] / c[i - 1]))
    const mean = rets.reduce((a, b) => a + b, 0) / rets.length
    const vol = Math.sqrt(rets.reduce((a, b) => a + (b - mean) ** 2, 0) / (rets.length - 1)) * Math.sqrt(252) * 100
    let peak = -Infinity, mdd = 0; for (const r of yr) { peak = Math.max(peak, r[1]); mdd = Math.min(mdd, (r[1] / peak - 1) * 100) }
    const L = x.d[x.d.length - 1]
    return { last, date: d[n - 1][0], d1: back(1), m1: back(21), m3: back(63), m6: back(126), y1: back(252), ytd, hi, lo, pos: hi > lo ? (last - lo) / (hi - lo) * 100 : null, offHi: (last / hi - 1) * 100, vol, mdd, rsi: L[2], sma21: L[3], sma100: L[4], sma200: L[5], trend: x.trend, wrsi: x.w?.[x.w.length - 1]?.[2] }
  }
  const serialIso = v => { const n = Number(v); if (isFinite(n) && n > 20000 && n < 80000) return new Date(Math.round((Math.floor(n) - 25569) * 864e5)).toISOString().slice(0, 10); const t = Date.parse(String(v)); return isFinite(t) ? new Date(t).toISOString().slice(0, 10) : '' }
  function build(m, n) {
    const all = m.stocks.map(x => ({ ...x, s: x.t, k: stats(x), cls: CLS[x.t] }))
    const stocks = all.filter(x => MKT[x.m])
    const by = Object.fromEntries(all.map(x => [x.t, x]))
    // report dates
    const today = todayIso(), earn = {}
    for (const r of n?.raw?.earnings?.slice(1) || []) {
      let d = serialIso(r[4]); if (!r[0] || !d) continue
      let est = false; while (d < today) { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 91); d = t.toISOString().slice(0, 10); est = true }
      earn[r[0]] = { date: d, est, name: r[1], market: r[2] }
    }
    // headlines
    const news = []; const g = n?.raw?.news || []; const head = g[0] || []
    for (let c = 0; c < head.length; c += 6) {
      const [key, label] = String(head[c] || '').split('|'); if (!key) continue
      for (const r of g.slice(2)) {
        const t0 = String(r[c] ?? '').trim(), url = String(r[c + 1] ?? '').trim(); if (!t0 || !url.startsWith('http')) continue
        const mm = t0.match(/^(.*\S)\s+-\s+([^-]{2,60})$/)
        const tv = String(r[c + 2] ?? ''); const sn = Number(tv)
        const time = isFinite(sn) && sn > 20000 ? Math.round((sn - 25569) * 864e5) : (Date.parse(tv) || 0)
        news.push({ feed: key, label, title: mm ? mm[1] : t0, source: mm ? mm[2] : label, url, time })
      }
    }
    const seen = new Set(); const uniq = news.filter(x => { const k = x.title.toLowerCase().slice(0, 60); if (seen.has(k)) return false; seen.add(k); return true }).sort((a, b) => b.time - a.time)
    // company mentions
    const skip = new Set(['bank', 'group', 'state', 'general', 'first', 'united', 'national', 'american', 'investor', 'charles'])
    const keys = stocks.map(x => { const base = x.n.replace(/\b(Corp(oration)?|Inc\.?|Ltd\.?|Limited|AB|plc|Class [AB]|[AB]|\(.*?\)|& Co\.?)\b/gi, '').trim(); const f = base.split(/\s+/)[0]; return [x.t, [base, f.length >= 4 && !skip.has(f.toLowerCase()) ? f : null].filter(Boolean)] })
    for (const it of uniq) it.tickers = keys.filter(([, ks]) => ks.some(k => new RegExp('(^|[^A-Za-z])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^A-Za-z])', 'i').test(it.title))).map(([t]) => t).slice(0, 3)
    // central-bank dates
    const cb = []; const mac = n?.raw?.macro || []; const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
    for (const col of [0, 3]) { const y = parseInt(mac[0]?.[col]); if (!y) continue; for (const r of mac.slice(1)) { const mo = MONTHS.indexOf(String(r[col + 1] || '').toLowerCase().split('/')[0]); const ds = String(r[col + 2] || ''); const dd = ds.replace(/[^0-9-]/g, '').split('-').map(Number).filter(Boolean); if (mo < 0 || !dd.length) continue; cb.push({ bank: 'Federal Reserve (FOMC)', date: `${y}-${String(mo + 1).padStart(2, '0')}-${String(dd[dd.length - 1]).padStart(2, '0')}`, proj: ds.includes('*') }) } }
    for (const r of mac) if (String(r[0] || '').startsWith('riksbank')) for (const s of String(r[1] || '').split(',')) { const d = serialIso(s.trim()); if (d) cb.push({ bank: 'Riksbank', date: d }) }
    cb.sort((a, b) => a.date.localeCompare(b.date))
    // sectors
    const sectors = Object.values(SECT).map(s => {
      const list = stocks.filter(x => x.cls && (s.id === 'ai' ? x.cls[2] : x.cls[0] === s.id))
      const avg = k => { const v = list.map(x => x.k[k]).filter(v => v != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }
      return { ...s, list, n: list.length, d1: avg('d1'), m1: avg('m1'), m3: avg('m3'), y1: avg('y1'), best: [...list].sort((a, b) => (b.k.m1 ?? -1e9) - (a.k.m1 ?? -1e9))[0], above: list.filter(x => x.trend === 'Above').length }
    }).filter(s => s.n)
    return { asof: m.asof, newsAsof: n?.asof, all, stocks, by, earn, news: uniq, cb, sectors }
  }

  // ---------------- small visuals ----------------
  function spark(x, days = 63, w = 120, h = 36) {
    const c = x.d.slice(-days).map(r => r[1]).filter(v => v != null); if (c.length < 2) return ''
    const mn = Math.min(...c), mx = Math.max(...c), sp = mx - mn || 1
    const p = c.map((v, i) => `${(i / (c.length - 1) * w).toFixed(1)},${(h - 2 - (v - mn) / sp * (h - 4)).toFixed(1)}`).join(' ')
    const up = c[c.length - 1] >= c[0]
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${p}" fill="none" stroke="${up ? 'var(--up)' : 'var(--down)'}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`
  }
  const mono = (s, cls = '') => `<span class="mono ${cls}" aria-hidden="true">${esc(short(s).replace(/[^A-Z0-9&]/gi, '').slice(0, 4))}</span>`
  function bars(rows, key) {
    const vals = rows.map(r => r[key]).filter(v => v != null), mx = Math.max(1, ...vals.map(Math.abs))
    return `<div class="sbars">${rows.map(r => { const v = r[key]; const w = v == null ? 0 : Math.abs(v) / mx * 50; return `<a class="sbar" href="#rs-sector-${r.id}"><span class="sb-l">${esc(r.name)}</span><span class="sb-t"><i class="${v >= 0 ? 'pos' : 'neg'}" style="${v >= 0 ? 'left:50%' : `right:50%`};width:${w}%"></i></span><span class="sb-v">${pct(v)}</span></a>` }).join('')}</div>`
  }

  // ---------------- search with suggestions ----------------
  function attachSearch(input) {
    const box = document.createElement('ul'); box.className = 'suggest'; box.setAttribute('role', 'listbox'); box.id = input.id + '-sug'; box.hidden = true
    input.parentElement.appendChild(box)
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-controls', box.id); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-expanded', 'false')
    let hits = [], sel = 0
    const render = () => {
      const q = input.value.trim().toLowerCase()
      if (!q || !DATA) { box.hidden = true; input.setAttribute('aria-expanded', 'false'); return }
      const sc = x => { const t = x.t.toLowerCase(), sh = short(x.t).toLowerCase(), nm = x.n.toLowerCase(); return sh === q || t === q ? 100 : sh.startsWith(q) ? 80 : nm.startsWith(q) ? 60 : nm.includes(q) ? 40 : (x.cls?.[1] || '').toLowerCase().includes(q) ? 15 : 0 }
      const cs = DATA.stocks.map(x => [sc(x), x]).filter(([s]) => s).sort((a, b) => b[0] - a[0]).slice(0, 6).map(([, x]) => ({ h: '#co-' + encodeURIComponent(x.t), t: x.n, d: `${short(x.t)} · ${MKT[x.m]} · ${SECT[x.cls?.[0]]?.name || ''}`, ic: x.t, ch: x.k.d1 }))
      const ss = DATA.sectors.filter(s => s.name.toLowerCase().includes(q)).slice(0, 3).map(s => ({ h: '#rs-sector-' + s.id, t: s.name, d: `Sector · ${s.n} companies`, ic: '◧' }))
      hits = [...cs, ...ss]; sel = 0
      box.innerHTML = hits.length ? hits.map((h, i) => `<li><a role="option" id="${box.id}-${i}" href="${h.h}" aria-selected="${i === sel}">${h.ic === '◧' ? '<span class="mono sec">◧</span>' : mono(h.ic)}<span class="sg-t"><b>${esc(h.t)}</b><span>${esc(h.d)}</span></span>${h.ch != null ? `<span class="sg-c">${pct(h.ch, 2)}</span>` : ''}</a></li>`).join('')
        : `<li class="sg-empty">No company matches “${esc(input.value)}”. We cover ${DATA.stocks.length} companies in the US, Sweden and India.</li>`
      box.hidden = false; input.setAttribute('aria-expanded', 'true')
    }
    const mark = () => { box.querySelectorAll('a').forEach((a, i) => a.setAttribute('aria-selected', String(i === sel))); input.setAttribute('aria-activedescendant', `${box.id}-${sel}`) }
    input.addEventListener('focus', () => load().then(render))
    input.addEventListener('input', () => load().then(render))
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); sel = (sel + 1) % hits.length; mark() }
      else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); sel = (sel - 1 + hits.length) % hits.length; mark() }
      else if (e.key === 'Enter') { e.preventDefault(); if (hits[sel]) { location.hash = hits[sel].h; box.hidden = true; input.blur() } }
      else if (e.key === 'Escape') { box.hidden = true }
    })
    document.addEventListener('click', e => { if (!e.target.closest('.searchwrap')) box.hidden = true })
    box.addEventListener('click', () => { box.hidden = true })
  }

  // ---------------- featured and latest ----------------
  function featured(D) {
    const sec = D.sectors.filter(s => s.id !== 'ai' && s.m1 != null).sort((a, b) => b.m1 - a.m1)
    const best = sec[0], worst = sec[sec.length - 1]
    const up30 = Object.entries(D.earn).filter(([, e]) => { const d = (Date.parse(e.date) - Date.now()) / 864e5; return d >= 0 && d <= 30 }).sort((a, b) => a[1].date.localeCompare(b[1].date))
    const star = [...D.stocks].filter(x => x.k.m3 != null).sort((a, b) => b.k.m3 - a.k.m3)[0]
    const lag = [...D.stocks].filter(x => x.k.m3 != null).sort((a, b) => a.k.m3 - b.k.m3)[0]
    const cards = [
      { big: 1, cat: 'Sector research', sector: 'All sectors', title: 'Sector scorecard: where momentum sits this month', desc: `Equal-weighted one-month price change across ${sec.length} sectors. Strongest: ${best.name} (${best.m1 >= 0 ? '+' : ''}${best.m1.toFixed(1)}%). Weakest: ${worst.name} (${worst.m1 >= 0 ? '+' : ''}${worst.m1.toFixed(1)}%).`, h: '#rs-sectors', vis: `<div class="fvis bars-mini">${sec.slice(0, 6).map(s => `<i style="height:${Math.max(6, Math.min(100, 50 + s.m1 * 4))}%" class="${s.m1 >= 0 ? 'pos' : 'neg'}" title="${esc(s.name)}"></i>`).join('')}</div>` },
      { cat: 'Company research', sector: SECT[star.cls?.[0]]?.name, title: `${star.n}: three-month leader`, desc: `Up ${star.k.m3.toFixed(1)}% over three months, RSI ${star.k.rsi?.toFixed(0)}, ${star.k.offHi > -0.5 ? 'at its 52-week high' : Math.abs(star.k.offHi).toFixed(1) + '% below its 52-week high'}. Data snapshot, not a recommendation.`, h: '#co-' + encodeURIComponent(star.t), vis: `<div class="fvis">${mono(star.t, 'lg')}${spark(star, 63, 160, 44)}</div>` },
      { cat: 'Company research', sector: 'Earnings', title: up30.length ? `Earnings season: ${up30.length} reports in the next 30 days` : 'Earnings calendar for the companies we cover', desc: up30.length ? `First up: ${up30.slice(0, 3).map(([s, e]) => `${e.name} (${fdate(e.date, { day: 'numeric', month: 'short' })})`).join(', ')}. See trend and RSI going into each report.` : 'Report dates for every covered company, with Fed and Riksbank decisions.', h: '#nw-calendar', vis: `<div class="fvis cal"><b>${up30.length}</b><span>reports · 30 days</span></div>` },
      { cat: 'Company research', sector: SECT[lag.cls?.[0]]?.name, title: `${lag.n}: three-month laggard`, desc: `Down ${Math.abs(lag.k.m3).toFixed(1)}% over three months and ${lag.trend === 'Above' ? 'still above' : 'below'} its 200-day average. Data snapshot, not a recommendation.`, h: '#co-' + encodeURIComponent(lag.t), vis: `<div class="fvis">${mono(lag.t, 'lg')}${spark(lag, 63, 160, 44)}</div>` },
    ]
    return cards
  }
  const card = (c, i) => `<a class="rcard${c.big ? ' big' : ''}" href="${c.h}">${c.vis}<div class="rc-b"><div class="rc-meta"><span class="badge acc">${esc(c.cat)}</span><span>${esc(c.sector || '')}</span></div><h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p><div class="rc-f"><span>${fdate(DATA.asof)}</span><span class="badge">Data report · free</span></div></div></a>`

  function latest(D) {
    const out = []
    const movers = [...D.stocks].filter(x => x.k.d1 != null).sort((a, b) => Math.abs(b.k.d1) - Math.abs(a.k.d1)).slice(0, 4)
    for (const x of movers) out.push({ type: 'company', label: 'Company data', t: `${x.n} ${x.k.d1 >= 0 ? 'rose' : 'fell'} ${Math.abs(x.k.d1).toFixed(1)}% in the last session`, d: `${short(x.t)} · ${SECT[x.cls?.[0]]?.name || ''} · close ${num(x.k.last)} ${x.cur || ''}`, h: '#co-' + encodeURIComponent(x.t), date: x.k.date })
    const sec = D.sectors.filter(s => s.id !== 'ai' && s.d1 != null).sort((a, b) => b.d1 - a.d1)
    if (sec.length) { const a = sec[0], b = sec[sec.length - 1]; out.push({ type: 'sector', label: 'Sector data', t: `${a.name} led the last session (${a.d1 >= 0 ? '+' : ''}${a.d1.toFixed(2)}%), ${b.name} lagged (${b.d1 >= 0 ? '+' : ''}${b.d1.toFixed(2)}%)`, d: 'Equal-weighted average of the companies we cover', h: '#rs-sectors', date: D.asof }) }
    const ai = D.sectors.find(s => s.id === 'ai'); if (ai) out.push({ type: 'sector', label: 'Sector data', t: `AI value chain: ${ai.above} of ${ai.n} companies trade above their 200-day average`, d: `One-month change ${ai.m1 >= 0 ? '+' : ''}${ai.m1?.toFixed(1)}%, equal-weighted`, h: '#rs-sector-ai', date: D.asof })
    for (const n of D.news.filter(x => ['us', 'se', 'in', 'macro', 'fed', 'rb'].includes(x.feed)).slice(0, 6)) out.push({ type: 'commentary', label: 'Market commentary', t: n.title, d: `${n.source} · external article`, h: n.url, ext: 1, date: n.time ? new Date(n.time).toISOString().slice(0, 10) : '' })
    for (const [id, t, d] of [['mk', 'How Markets Work', 'Course 1 · start here'], ['iv', 'Investing Fundamentals: valuation and diversification', 'Course 2'], ['mc', 'Macro and the Economy: rates, inflation and the cycle', 'Course 3']]) out.push({ type: 'education', label: 'Education', t, d: 'RiG Academy · ' + d, h: '#edu-course/' + id })
    return out
  }
  const latestRow = x => `<li class="lt-${x.type}"><span class="badge lt-b">${esc(x.label)}</span><a href="${esc(x.h)}"${x.ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(x.t)}${x.ext ? ' <span aria-hidden="true">↗</span>' : ''}</a><span class="lt-d">${esc(x.d)}${x.date ? ' · ' + fdate(x.date, { day: 'numeric', month: 'short' }) : ''}</span></li>`

  // ---------------- market intelligence ----------------
  const IDX = [['SPX', 'S&P 500'], ['NDX', 'Nasdaq 100'], ['OMXS30', 'OMX Stockholm 30'], ['NIFTY50', 'Nifty 50'], ['XAUUSD', 'Gold (USD/oz)'], ['EURUSD', 'EUR/USD'], ['USDSEK', 'USD/SEK'], ['BTCUSD', 'Bitcoin (USD)']]
  function tiles(D, n = 8) {
    return IDX.slice(0, n).map(([s, nm]) => { const x = D.by[s]; if (!x) return ''; return `<a class="itile" href="#chart-${s}"><span class="it-n">${esc(nm)}</span><b class="num">${num(x.k.last)}</b><span class="it-c">${pct(x.k.d1, 2)} <em>1D</em> ${pct(x.k.m1)} <em>1M</em></span>${spark(x, 22, 200, 34)}</a>` }).join('')
  }
  const srcLine = D => `Prices: daily closes from Google Finance via the RiG Google Sheet, last session ${fdate(D.asof)}. Delayed data, not real-time quotes. Headlines: public RSS feeds${D.newsAsof ? `, snapshot ${new Date(D.newsAsof).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}.`

  // ---------------- discovery ----------------
  const DS = { q: '', sector: '', mkt: '', per: 'm1', cond: '', trend: '', rsi: '', sort: 'm1', dir: -1 }
  function discRows(D) {
    let a = D.stocks.filter(x => {
      if (DS.q) { const q = DS.q.toLowerCase(); if (!(x.n.toLowerCase().includes(q) || x.t.toLowerCase().includes(q) || (x.cls?.[1] || '').toLowerCase().includes(q))) return false }
      if (DS.sector && !(DS.sector === 'ai' ? x.cls?.[2] : x.cls?.[0] === DS.sector)) return false
      if (DS.mkt && x.m !== DS.mkt) return false
      const v = x.k[DS.per]
      if (DS.cond === 'up' && !(v > 0)) return false
      if (DS.cond === 'dn' && !(v < 0)) return false
      if (DS.cond === 'up10' && !(v > 10)) return false
      if (DS.cond === 'dn10' && !(v < -10)) return false
      if (DS.trend && x.trend !== DS.trend) return false
      const r = x.k.rsi
      if (DS.rsi === 'lo' && !(r < 30)) return false
      if (DS.rsi === 'mid' && !(r >= 30 && r <= 70)) return false
      if (DS.rsi === 'hi' && !(r > 70)) return false
      return true
    })
    const key = DS.sort
    a.sort((p, q) => { const A = key === 'n' ? p.n : key === 'rsi' ? p.k.rsi : p.k[key], B = key === 'n' ? q.n : key === 'rsi' ? q.k.rsi : q.k[key]; if (key === 'n') return A.localeCompare(B) * DS.dir; return ((A ?? -1e9) - (B ?? -1e9)) * DS.dir })
    return a
  }
  function renderDisc() {
    const D = DATA, a = discRows(D), host = $('rs-disc-body'); if (!host) return
    $('rs-disc-count').textContent = `${a.length} of ${D.stocks.length} companies`
    const th = (k, l, cls = '') => `<th class="${cls}"><button type="button" data-sort="${k}" aria-sort="${DS.sort === k ? (DS.dir > 0 ? 'ascending' : 'descending') : 'none'}">${l}${DS.sort === k ? (DS.dir > 0 ? ' ▲' : ' ▼') : ''}</button></th>`
    if (!a.length) { host.innerHTML = `<div class="empty-st"><b>No companies match these filters.</b><p>Try a wider performance range or another market.</p><button class="btn sm" type="button" id="rs-disc-reset2">Reset filters</button></div>`; $('rs-disc-reset2').onclick = resetDisc; return }
    host.innerHTML = `<div class="tscroll"><table class="dtable"><thead><tr>${th('n', 'Company')}<th class="hm2">Sector</th>${th('last', 'Last', 'r hs')}${th('d1', '1D', 'r')}${th('m1', '1M', 'r')}${th('m3', '3M', 'r hs')}${th('y1', '1Y', 'r hs')}${th('rsi', 'RSI', 'r hs')}<th class="hs">Trend</th><th class="hs">52-week range</th></tr></thead><tbody>${a.map(x => `<tr><td><a class="co-l" href="#co-${encodeURIComponent(x.t)}">${mono(x.t)}<span><b>${esc(x.n)}</b><span>${esc(short(x.t))} · ${esc(x.m)}</span></span></a></td><td class="hm2">${esc(SECT[x.cls?.[0]]?.name || '–')}</td><td class="r num hs">${num(x.k.last)} <small>${esc(x.cur || '')}</small></td><td class="r num">${pct(x.k.d1, 2)}</td><td class="r num">${pct(x.k.m1)}</td><td class="r num hs">${pct(x.k.m3)}</td><td class="r num hs">${pct(x.k.y1)}</td><td class="r num hs">${x.k.rsi?.toFixed(0) ?? '–'}</td><td class="hs"><span class="badge ${x.trend === 'Above' ? 'up' : 'down'}">${x.trend === 'Above' ? 'Above' : 'Below'} 200d</span></td><td class="hs"><span class="rng" title="${x.k.pos?.toFixed(0)}% of the 52-week range"><i style="left:${x.k.pos?.toFixed(1)}%"></i></span></td></tr>`).join('')}</tbody></table></div>`
    host.querySelectorAll('[data-sort]').forEach(b => b.onclick = () => { const k = b.dataset.sort; if (DS.sort === k) DS.dir *= -1; else { DS.sort = k; DS.dir = k === 'n' ? 1 : -1 } renderDisc() })
  }
  function resetDisc() { Object.assign(DS, { q: '', sector: '', mkt: '', per: 'm1', cond: '', trend: '', rsi: '' }); for (const [id, k] of [['dq', 'q'], ['dsec', 'sector'], ['dmkt', 'mkt'], ['dper', 'per'], ['dcond', 'cond'], ['dtrend', 'trend'], ['drsi', 'rsi']]) { const e = $(id); if (e) e.value = DS[k] } renderDisc() }
  function wireDisc() {
    const f = $('rs-disc-form'); if (!f || f.dataset.w) return; f.dataset.w = 1
    $('dsec').innerHTML = '<option value="">All sectors</option>' + DATA.sectors.map(s => `<option value="${s.id}">${esc(s.name)} (${s.n})</option>`).join('')
    for (const [id, k] of [['dq', 'q'], ['dsec', 'sector'], ['dmkt', 'mkt'], ['dper', 'per'], ['dcond', 'cond'], ['dtrend', 'trend'], ['drsi', 'rsi']]) $(id).addEventListener(id === 'dq' ? 'input' : 'change', e => { DS[k] = e.target.value; if (k === 'per') DS.sort = e.target.value; renderDisc() })
    $('rs-disc-reset').onclick = resetDisc
  }

  // ---------------- research page ----------------
  function renderResearch() {
    const D = DATA
    const f = featured(D)
    $('rs-featured').innerHTML = card(f[0]) + `<div class="rc-col">${card(f[1])}${card(f[2])}</div>`
    const pop = ['NVDA', 'MSFT', 'AAPL', 'SAAB-B.ST', 'VOLV-B.ST', 'AZN.ST', 'HDFCBANK.NS', 'HAL.NS'].map(s => D.by[s]).filter(Boolean)
    $('rs-popular').innerHTML = pop.map(x => `<a class="ptile" href="#co-${encodeURIComponent(x.t)}">${mono(x.t)}<span><b>${esc(x.n)}</b><span>${esc(short(x.t))} · ${esc(MKT[x.m])}</span></span><span class="num">${pct(x.k.d1, 2)}</span></a>`).join('')
    const secs = D.sectors.slice().sort((a, b) => (a.kind === 'theme' ? -1 : 0) - (b.kind === 'theme' ? -1 : 0))
    $('rs-sector-grid').innerHTML = secs.map(s => `<div class="scard" id="rs-sector-${s.id}"><div class="sc-h"><h3>${esc(s.name)}</h3>${s.kind === 'theme' ? '<span class="badge acc">Theme</span>' : ''}</div><p>${esc(s.desc)}</p><dl><div><dt>Companies</dt><dd>${s.n}</dd></div><div><dt>1M</dt><dd>${pct(s.m1)}</dd></div><div><dt>1Y</dt><dd>${pct(s.y1)}</dd></div><div><dt>Above 200d</dt><dd>${s.above}/${s.n}</dd></div></dl><div class="sc-co">${s.list.slice(0, 6).map(x => `<a href="#co-${encodeURIComponent(x.t)}" title="${esc(x.n)}">${esc(short(x.t))}</a>`).join('')}${s.n > 6 ? `<span>+${s.n - 6}</span>` : ''}</div><button class="btn sm" type="button" data-sec="${s.id}">Explore ${s.n} companies →</button></div>`).join('')
    $('rs-sector-grid').querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { DS.sector = b.dataset.sec; const e = $('dsec'); if (e) e.value = DS.sector; renderDisc(); location.hash = '#rs-discover' })
    $('rs-idx').innerHTML = tiles(D)
    const perSel = $('rs-sper'); const drawBars = () => { $('rs-sbars').innerHTML = bars(D.sectors.filter(s => s.id !== 'ai').sort((a, b) => (b[perSel.value] ?? -1e9) - (a[perSel.value] ?? -1e9)), perSel.value) }
    perSel.onchange = drawBars; drawBars()
    const next = D.cb.filter(c => c.date >= todayIso()).slice(0, 4)
    $('rs-econ').innerHTML = `<ul class="elist">${next.map(c => `<li><b>${fdate(c.date, { weekday: 'short', day: 'numeric', month: 'short' })}</b><span>${esc(c.bank)} rate decision${c.proj ? ' · new projections' : ''}</span></li>`).join('') || '<li>No scheduled decisions loaded.</li>'}</ul><p class="note">Economic releases (inflation, jobs, GDP) are not connected yet; see <a href="#nw-banks">central-bank news</a>.</p>`
    $('rs-dev').innerHTML = D.news.filter(n => ['macro', 'fed', 'us'].includes(n.feed)).slice(0, 4).map(n => `<li><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.title)}</a><span>${esc(n.source)}</span></li>`).join('') || '<li class="note">No headlines loaded.</li>'
    $('rs-src').textContent = srcLine(D)
    wireDisc(); renderDisc()
    const L = latest(D); const lt = $('rs-latest-list'); let flt = 'all'
    const drawL = () => { lt.innerHTML = L.filter(x => flt === 'all' || x.type === flt).map(latestRow).join('') }
    $('rs-latest-tabs').querySelectorAll('button').forEach(b => b.onclick = () => { flt = b.dataset.f; $('rs-latest-tabs').querySelectorAll('button').forEach(o => o.setAttribute('aria-selected', String(o === b))); drawL() })
    drawL()
    $('rs-cover').textContent = `${D.stocks.length} companies · ${D.sectors.filter(s => s.kind !== 'theme').length} sectors · US, Sweden, India`
  }

  // ---------------- home widgets ----------------
  function renderHome() {
    const D = DATA, f = featured(D)
    const h = $('home-featured'); if (h) h.innerHTML = f.slice(0, 3).map(c => card({ ...c, big: 0 })).join('')
    const t = $('home-intel'); if (t) t.innerHTML = tiles(D, 4)
    const s = $('home-src'); if (s) s.textContent = srcLine(D)
    const l = $('home-latest'); if (l) l.innerHTML = latest(D).filter(x => x.type === 'commentary' || x.type === 'company').slice(0, 5).map(latestRow).join('')
    document.querySelectorAll('[data-count=companies]').forEach(e => e.textContent = D.stocks.length)
    document.querySelectorAll('[data-count=instruments]').forEach(e => e.textContent = D.all.length)
  }

  // ---------------- company page ----------------
  function chart(x) {
    const rows = x.d.slice(-252).filter(r => r[1] != null), W = 760, H = 240, m = { l: 6, r: 56, t: 10, b: 22 }
    const vals = rows.flatMap(r => [r[1], r[5]]).filter(v => v != null), mn = Math.min(...vals), mx = Math.max(...vals), pad = (mx - mn) * .06 || 1
    const X = i => m.l + i / (rows.length - 1) * (W - m.l - m.r), Y = v => m.t + (mx + pad - v) / (mx - mn + 2 * pad) * (H - m.t - m.b)
    const path = k => { let p = ''; rows.forEach((r, i) => { if (r[k] != null) p += (p ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(r[k]).toFixed(1) }); return p }
    const up = rows[rows.length - 1][1] >= rows[0][1]
    const area = path(1) + `L${X(rows.length - 1)} ${H - m.b}L${X(0)} ${H - m.b}Z`
    const ticks = [0, .25, .5, .75, 1].map(f => Math.round(f * (rows.length - 1)))
    return `<svg class="cchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(x.n)} price over the last year with the 200-day average"><defs><linearGradient id="cg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${up ? 'var(--up)' : 'var(--down)'}" stop-opacity=".18"/><stop offset="1" stop-color="${up ? 'var(--up)' : 'var(--down)'}" stop-opacity="0"/></linearGradient></defs>
      ${[mn, (mn + mx) / 2, mx].map(v => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${W - m.r + 6}" y="${Y(v) + 4}" font-size="11" fill="var(--mute)">${num(v)}</text>`).join('')}
      <path d="${area}" fill="url(#cg)"/><path d="${path(5)}" fill="none" stroke="var(--mute)" stroke-width="1.3" stroke-dasharray="4 3"/><path d="${path(1)}" fill="none" stroke="${up ? 'var(--up)' : 'var(--down)'}" stroke-width="1.8"/>
      ${ticks.map((i, j) => `<text x="${X(i)}" y="${H - 5}" font-size="11" fill="var(--mute)" text-anchor="${j === 0 ? 'start' : j === 4 ? 'end' : 'middle'}">${fdate(rows[i][0], { month: 'short', year: '2-digit' })}</text>`).join('')}</svg>`
  }
  const tag = k => ({ v: '<span class="vtag v">Verified market data</span>', c: '<span class="vtag c">Calculated from verified data</span>', e: '<span class="vtag e">Estimate</span>', n: '<span class="vtag n">Not available yet</span>' }[k])
  const COVER = [
    ['Company overview', 'v', 'Name, ticker, exchange, country, sector and industry'], ['Price performance', 'v', 'Returns over 1 day to 1 year, 52-week range'],
    ['Technical position', 'c', 'Trend vs 200-day average, RSI, volatility, drawdown'], ['Earnings dates', 'v', 'Next quarterly report (estimated when not yet confirmed)'],
    ['News', 'v', 'Recent headlines that mention the company'], ['Business model', 'n', 'Needs company filings'], ['Revenue & earnings', 'n', 'Needs a fundamentals data source'],
    ['Profitability', 'n', 'Margins, return on capital'], ['Balance sheet', 'n', 'Debt, cash, equity'], ['Cash flow', 'n', 'Operating and free cash flow'],
    ['Growth trends', 'n', 'Revenue and EPS growth'], ['Valuation', 'n', 'P/E, EV/EBIT, FCF yield, DCF'], ['Competitive position', 'n', 'Analyst research'], ['Investment thesis', 'n', 'Analyst research'],
  ]
  function renderCompany(sym) {
    const host = $('co-body'); if (!host) return
    const x = DATA.by[sym]
    if (!x || !MKT[x.m]) { host.innerHTML = `<div class="empty-st"><b>We don't cover “${esc(sym)}” yet.</b><p>Search the ${DATA.stocks.length} companies we cover, or browse by sector.</p><a class="btn sm" href="#research">Back to Research</a></div>`; $('co-crumb').textContent = sym; return }
    const k = x.k, sc = SECT[x.cls?.[0]], e = DATA.earn[x.t]
    $('co-crumb').textContent = x.n
    document.title = `${x.n} (${short(x.t)}) · RiG Investors research`
    const mentions = DATA.news.filter(n => n.tickers?.includes(x.t)).slice(0, 8)
    const peers = sc ? sc.list && DATA.sectors.find(s => s.id === sc.id)?.list.filter(p => p.t !== x.t).slice(0, 6) : []
    const tabs = [['ov', 'Overview'], ['perf', 'Performance'], ['earn', 'Earnings & events'], ['news', 'News'], ['fund', 'Financials'], ['val', 'Valuation'], ['risk', 'Risks & thesis']]
    host.innerHTML = `
    <div class="co-head">
      <div class="co-id">${mono(x.t, 'xl')}<div><h1>${esc(x.n)}</h1><p class="co-sub"><b>${esc(short(x.t))}</b> · ${esc(EXCH(x.t))} · ${esc(MKT[x.m])} · ${esc(sc?.name || '–')}${x.cls?.[1] ? ' · ' + esc(x.cls[1]) : ''}${x.cls?.[2] ? ' · <span class="badge acc">AI value chain</span>' : ''}</p></div></div>
      <div class="co-px"><b class="num">${num(k.last)} <small>${esc(x.cur || '')}</small></b><span>${pct(k.d1, 2)} last session · close ${fdate(k.date)}</span><div class="co-act"><a class="btn sm" href="#chart-${encodeURIComponent(x.t)}">Open in Chartogram</a><a class="btn sm ghost" href="#nw-calendar">Calendar</a></div></div>
    </div>
    <div class="tabs" role="tablist" id="co-tabs">${tabs.map(([id, l], i) => `<button role="tab" type="button" aria-selected="${i === 0}" aria-controls="co-${id}" id="cot-${id}" data-t="${id}">${l}</button>`).join('')}</div>
    <div class="co-panels">
    <section role="tabpanel" id="co-ov" aria-labelledby="cot-ov">
      <div class="co-grid">
        <div class="card"><div class="ch">${tag('v')}<h3>Last 12 months</h3></div>${chart(x)}<p class="note">Solid line: daily close. Dashed: 200-day average.</p></div>
        <div class="card"><div class="ch">${tag('v')}<h3>Key figures</h3></div><dl class="kv">
          <div><dt>Last close</dt><dd class="num">${num(k.last)} ${esc(x.cur || '')}</dd></div><div><dt>1 month</dt><dd>${pct(k.m1)}</dd></div><div><dt>Year to date</dt><dd>${pct(k.ytd)}</dd></div><div><dt>1 year</dt><dd>${pct(k.y1)}</dd></div>
          <div><dt>52-week high</dt><dd class="num">${num(k.hi)}</dd></div><div><dt>52-week low</dt><dd class="num">${num(k.lo)}</dd></div>
          <div><dt>Next report</dt><dd>${e ? fdate(e.date) + (e.est ? ' <span class="vtag e">est.</span>' : '') : '–'}</dd></div><div><dt>Market cap · EPS · FCF</dt><dd>${tag('n')}</dd></div></dl></div>
      </div>
      <details class="card covdet"><summary><h3>What this page covers</h3><span class="note">${COVER.filter(c => c[1] !== 'n').length} sections available · ${COVER.filter(c => c[1] === 'n').length} planned</span></summary><ul class="cover">${COVER.map(([t, s, d]) => `<li>${tag(s)}<b>${t}</b><span>${d}</span></li>`).join('')}</ul></details>
      ${peers?.length ? `<div class="card"><div class="ch"><h3>Peers in ${esc(sc.name)}</h3></div><div class="ptiles">${peers.map(p => `<a class="ptile" href="#co-${encodeURIComponent(p.t)}">${mono(p.t)}<span><b>${esc(p.n)}</b><span>${esc(short(p.t))} · ${esc(p.m)}</span></span><span class="num">${pct(p.k.m1)}</span></a>`).join('')}</div></div>` : ''}
    </section>
    <section role="tabpanel" id="co-perf" aria-labelledby="cot-perf" hidden>
      <div class="card"><div class="ch">${tag('v')}<h3>Returns</h3></div><div class="tscroll"><table class="rtable"><thead><tr><th>1 day</th><th>1 month</th><th>3 months</th><th>6 months</th><th>Year to date</th><th>1 year</th></tr></thead><tbody><tr><td>${pct(k.d1, 2)}</td><td>${pct(k.m1)}</td><td>${pct(k.m3)}</td><td>${pct(k.m6)}</td><td>${pct(k.ytd)}</td><td>${pct(k.y1)}</td></tr></tbody></table></div></div>
      <div class="card"><div class="ch">${tag('c')}<h3>Technical position</h3></div><dl class="kv">
        <div><dt>Trend</dt><dd><span class="badge ${x.trend === 'Above' ? 'up' : 'down'}">${x.trend === 'Above' ? 'Above' : 'Below'} 200-day average</span></dd></div>
        <div><dt>200-day average</dt><dd class="num">${num(k.sma200)}</dd></div><div><dt>21-day average</dt><dd class="num">${num(k.sma21)}</dd></div>
        <div><dt>RSI 14 (daily / weekly)</dt><dd class="num">${k.rsi?.toFixed(1) ?? '–'} / ${k.wrsi?.toFixed(1) ?? '–'}</dd></div>
        <div><dt>Position in 52-week range</dt><dd><span class="rng wide"><i style="left:${k.pos?.toFixed(1)}%"></i></span> ${k.pos?.toFixed(0)}%</dd></div>
        <div><dt>Annualised volatility (1Y)</dt><dd class="num">${k.vol.toFixed(1)}%</dd></div></dl>
        <p class="note">Calculated from daily closes. RSI above 70 is often called overbought and below 30 oversold; these are descriptions of price behaviour, not signals.</p></div>
    </section>
    <section role="tabpanel" id="co-earn" aria-labelledby="cot-earn" hidden>
      <div class="card"><div class="ch">${tag(e?.est ? 'e' : 'v')}<h3>Next quarterly report</h3></div>${e ? `<p class="bigdate">${fdate(e.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p><p class="note">${e.est ? 'Estimated: the company has not confirmed the date yet, so it is shown as one quarter after the last report.' : 'Date published by the company, collected from stockanalysis.com.'}</p>` : '<p>No report date available yet.</p>'}
      <p><a href="#nw-calendar">Open the full earnings and central-bank calendar →</a></p></div>
      <div class="card"><div class="ch">${tag('n')}<h3>Reported revenue and earnings history</h3></div><p class="note">Past quarterly results (revenue, EPS, surprises) need a fundamentals data source, planned for premium research.</p></div>
    </section>
    <section role="tabpanel" id="co-news" aria-labelledby="cot-news" hidden>
      <div class="card"><div class="ch">${tag('v')}<h3>Headlines mentioning ${esc(x.n)}</h3></div>${mentions.length ? `<ul class="nlist">${mentions.map(n => `<li><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.title)} ↗</a><span>${esc(n.source)}${n.time ? ' · ' + new Date(n.time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''}</span></li>`).join('')}</ul>` : '<p class="note">No recent headlines in our feeds mention this company. Our feeds cover broad market news for the US, Sweden and India.</p>'}<p><a href="#nw-news">All market news →</a></p></div>
    </section>
    <section role="tabpanel" id="co-fund" aria-labelledby="cot-fund" hidden>${locked('Financial statements', ['Revenue and earnings, quarterly and annual', 'Profitability: gross, operating and net margin, ROE, ROIC', 'Balance sheet: cash, debt, equity, net debt / EBITDA', 'Cash flow: operating cash flow, capex, free cash flow', 'Growth trends: revenue and EPS growth over 1, 3 and 5 years', 'Business model and segment breakdown'])}</section>
    <section role="tabpanel" id="co-val" aria-labelledby="cot-val" hidden>${locked('Valuation', ['P/E, forward P/E and PEG', 'EV/EBIT and EV/sales', 'Free-cash-flow yield and dividend yield', 'Valuation against sector peers and own history', 'Discounted-cash-flow model with stated assumptions'])}</section>
    <section role="tabpanel" id="co-risk" aria-labelledby="cot-risk" hidden>
      <div class="card"><div class="ch">${tag('c')}<h3>Market-based risk indicators</h3></div><ul class="risk">
        <li><b>Volatility</b><span>${k.vol.toFixed(1)}% a year (${k.vol > 45 ? 'high' : k.vol > 25 ? 'moderate' : 'low'} compared with typical large companies at 15–30%).</span></li>
        <li><b>Largest fall in the past year</b><span>${k.mdd.toFixed(1)}% from a peak.</span></li>
        <li><b>Distance from 52-week high</b><span>${k.offHi.toFixed(1)}%.</span></li>
        <li><b>Trend</b><span>${x.trend === 'Above' ? 'Above its 200-day average.' : 'Below its 200-day average, a sign of a weaker longer-term trend.'}</span></li>
        ${e && (Date.parse(e.date) - Date.now()) / 864e5 <= 21 ? `<li><b>Event risk</b><span>Quarterly report due ${fdate(e.date)}; prices often move sharply on report days.</span></li>` : ''}
        ${x.cur && x.cur !== 'USD' ? `<li><b>Currency</b><span>Priced in ${esc(x.cur)}; returns for investors in another currency also depend on exchange rates.</span></li>` : ''}
      </ul><p class="note">These are calculated from prices and describe past behaviour. They are not an opinion on the company and do not predict future returns.</p></div>
      <div class="card"><div class="ch">${tag('n')}<h3>Business risks, competitive position and investment thesis</h3></div><p>No analyst research has been published for ${esc(x.n)} yet. RiG Investors does not generate automated buy or sell opinions. When written research is published it will appear here, clearly marked as analysis and opinion, separate from verified data.</p></div>
    </section></div>
    <p class="note co-src">${esc(srcLine(DATA))} Classification by RiG Investors.</p>`
    const tb = $('co-tabs')
    tb.addEventListener('click', ev => { const b = ev.target.closest('[data-t]'); if (!b) return; tb.querySelectorAll('[role=tab]').forEach(o => o.setAttribute('aria-selected', String(o === b))); host.querySelectorAll('[role=tabpanel]').forEach(p => p.hidden = p.id !== 'co-' + b.dataset.t) })
    tb.addEventListener('keydown', ev => { if (!/Arrow(Left|Right)/.test(ev.key)) return; const bs = [...tb.querySelectorAll('[role=tab]')], i = bs.findIndex(b => b.getAttribute('aria-selected') === 'true'); const n = bs[(i + (ev.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length]; n.click(); n.focus() })
  }
  function locked(title, items) {
    return `<div class="card lockcard"><div class="ch"><span class="badge prem">Premium · planned</span><h3>${esc(title)}</h3></div><p>This part of company research needs audited financial data, which is not connected yet. It is planned as part of premium research. No figures are shown until they come from a verified source.</p><ul class="plist">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul><a class="btn sm" href="#signup">Get notified when it launches</a></div>`
  }

  // ---------------- routing hooks ----------------
  const fail = (ids) => ids.forEach(id => { const e = $(id); if (e) e.innerHTML = '<div class="empty-st"><b>Research data could not be loaded.</b><p>Check your connection and <a href="javascript:location.reload()">reload the page</a>.</p></div>' })
  let homeDone = false, rsDone = false
  function route() {
    const id = decodeURIComponent(location.hash.slice(1)) || 'home'
    if ((id === 'home' || id === '') && !homeDone) load().then(() => { renderHome(); homeDone = true }).catch(() => fail(['home-featured', 'home-intel']))
    if ((id === 'research' || id.startsWith('rs-')) && !rsDone) load().then(() => { renderResearch(); rsDone = true; const t = $(id); if (id.startsWith('rs-') && t) t.scrollIntoView() }).catch(() => fail(['rs-featured', 'rs-sector-grid', 'rs-disc-body']))
    const m = id.match(/^co-(.+)$/)
    if (m) { const b = $('co-body'); if (b && !DATA) b.innerHTML = '<div class="loading"><span class="spin"></span>Loading company research…</div>'; load().then(() => { renderCompany(m[1].toUpperCase()); window.scrollTo(0, 0) }).catch(() => fail(['co-body'])) }
  }
  addEventListener('hashchange', route)
  for (const id of ['home-q', 'rs-q']) { const e = $(id); if (e) attachSearch(e) }
  document.querySelectorAll('[data-qs]').forEach(b => b.addEventListener('click', () => { const i = $(b.dataset.qs); i.value = b.dataset.v; i.focus(); i.dispatchEvent(new Event('input')) }))
  route()
  window.RIG_RESEARCH = { load, get data() { return DATA } }
})()
