// RiG Investors site shell (Phase 1): theme switcher, navigation menus and global search.
(() => {
  const $ = id => document.getElementById(id)
  const root = document.documentElement
  const store = { get(k) { try { return localStorage.getItem(k) } catch { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch { /* storage unavailable */ } } }

  // ---------- theme ----------
  const themeBtn = $('theme-btn')
  const paintThemeBtn = () => {
    const dark = root.dataset.theme === 'dark'
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode')
    themeBtn.querySelector('.i-moon').style.display = dark ? 'none' : ''
    themeBtn.querySelector('.i-sun').style.display = dark ? '' : 'none'
  }
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
    store.set('rig-theme', root.dataset.theme); paintThemeBtn()
  })
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', e => { if (!store.get('rig-theme')) { root.dataset.theme = e.matches ? 'dark' : 'light'; paintThemeBtn() } })
  paintThemeBtn()

  // ---------- menus ----------
  const items = [...document.querySelectorAll('header.rig .it')].filter(i => i.querySelector(':scope > button'))
  const closeAll = except => items.forEach(i => { if (i !== except) { i.classList.remove('open'); i.querySelector(':scope > button').setAttribute('aria-expanded', 'false') } })
  for (const it of items) {
    const b = it.querySelector(':scope > button')
    b.addEventListener('click', e => { e.stopPropagation(); const o = !it.classList.contains('open'); closeAll(it); it.classList.toggle('open', o); b.setAttribute('aria-expanded', String(o)); if (o) it.querySelector('.dd a')?.focus({ preventScroll: true }) })
    it.addEventListener('keydown', e => {
      const links = [...it.querySelectorAll('.dd a')]; const i = links.indexOf(document.activeElement)
      if (e.key === 'Escape') { closeAll(); b.focus() }
      else if (e.key === 'ArrowDown' && links.length) { e.preventDefault(); links[(i + 1) % links.length].focus() }
      else if (e.key === 'ArrowUp' && links.length) { e.preventDefault(); links[(i - 1 + links.length) % links.length].focus() }
    })
  }
  document.addEventListener('click', e => { if (!e.target.closest('header.rig .it')) closeAll() })
  const burger = document.querySelector('header.rig .burger')
  burger.addEventListener('click', () => { const o = document.body.classList.toggle('menu-open'); burger.setAttribute('aria-expanded', String(o)); burger.setAttribute('aria-label', o ? 'Close menu' : 'Open menu') })
  addEventListener('hashchange', () => { closeAll(); document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false') })

  // ---------- global search ----------
  const bg = $('gs'), q = $('gs-q'), res = $('gs-res')
  const PAGES = [
    ['Research', 'Research home: search, featured research, sectors, discovery', '#research', 'research home analysis'],
    ['Company research', 'Open a company page with verified data', '#rs-company', 'company research analysis stock page'],
    ['Sectors & industries', 'AI, semiconductors, healthcare, energy, financials, defence, industrials, consumer', '#rs-sectors', 'sector industry ai semiconductors healthcare biotech energy financial defence aerospace technology industrial automation consumer'],
    ['Stock discovery', 'Filter companies by sector, market, performance, trend and RSI', '#rs-discover', 'stock discovery screener screen filter'],
    ['Market overview', 'Indices, sector performance, economic calendar, developments', '#rs-intel', 'market overview intelligence indices'],
    ['Research methodology', 'How we evaluate companies, data sources and limitations', '#rs-method', 'methodology transparency data sources'],
    ['RSI heatmap', 'Daily vs weekly RSI for every market', '#markets', 'markets heatmap rsi'],
    ['Market news', 'Headlines for the USA, Sweden and India with tone and themes', '#nw-news', 'news headlines sentiment commentary'],
    ['Earnings & central-bank calendar', 'Quarterly report dates, Fed and Riksbank decisions', '#nw-calendar', 'earnings calendar quarterly report dates fomc fed riksbank rbi'],
    ['Education: the Academy', 'Seven courses in order, with quizzes and certificates', '#education', 'academy education courses learn program'],
    ['Chartogram', 'Charts, indicators, drawing tools, scanner and live gold', '#chartogram', 'chart charting technical analysis tools scanner'],
    ['Position size & risk calculator', 'Size a trade from its stop and see risk:reward', '#tools', 'tools calculator position size risk reward'],
    ['Glossary, formulas & books', 'Trading terms, formulas and reading list', '#glossary', 'glossary terms formulas books definitions'],
    ['My trading journal', 'Private trade log, daily pages, weekly reviews and stats', '#journal', 'journal trades log diary portfolio'],
    ['Membership: free and premium', 'What is free today and what is planned', '#membership', 'membership premium free pricing plans subscription'],
    ['About RiG Investors', 'Who we are and how we work', '#about', 'about company mission'],
    ['Get started', 'Register for updates and early access', '#signup', 'register sign up get started account'],
    ['Log in', 'About member accounts', '#login', 'log in login sign in account'],
  ].map(([t, d, h, k]) => ({ g: 'Pages', t, d, h, k, ic: '→' }))
  const COURSES = [['mk', 'How Markets Work', 'Exchanges, orders, costs, instruments'], ['iv', 'Investing Fundamentals', 'Compounding, fees, diversification, valuation'], ['mc', 'Macro and the Economy', 'Rates, inflation, bonds, currencies'], ['ta', 'Technical Analysis', 'Trend, levels, patterns, indicators'], ['pa', 'Price Action Trading', 'Bars, 30 patterns, strategy'], ['rtt', 'Read, Test, Trade', 'The core method: read, test, risk, go live'], ['tri', 'Triangle Theory', 'A-B-C-D-E triangles and reversal zones']]
    .map(([id, t, d], i) => ({ g: 'Academy', t: `Course ${i + 1}: ${t}`, d, h: '#edu-course/' + id, k: t + ' ' + d, ic: String(i + 1) }))
  const terms = () => [...document.querySelectorAll('#glossary tbody tr')].map((tr, i) => {
    const c = tr.cells; if (!c.length) return null
    if (!tr.id) tr.id = 'gl-' + i
    return { g: 'Glossary', t: c[0].textContent.trim(), d: (c[1]?.textContent || '').trim().slice(0, 110), h: '#glossary', row: tr.id, k: tr.textContent, ic: 'Aa' }
  }).filter(Boolean)
  let stocks = [], loading = null
  const loadStocks = () => loading ??= Promise.all([
    fetch('markets.json').then(r => r.json()).catch(() => ({ stocks: [] })),
    fetch('data/news.json').then(r => r.json()).catch(() => null),
  ]).then(([s, n]) => {
    const seen = new Set()
    for (const x0 of s.stocks || []) { const x = { s: x0.t, n: x0.n, m: x0.m }; seen.add(x.s); const co = ['US', 'Sweden', 'India'].includes(x.m); stocks.push({ g: co ? 'Companies' : 'Markets', t: x.n || x.s, d: co ? `${x.s} · ${x.m} · company research` : `${x.s} · ${x.m || ''} · open in Chartogram`, h: co ? '#co-' + encodeURIComponent(x.s) : '#chart-' + encodeURIComponent(x.s), k: x.s + ' ' + (x.n || '') + ' ' + (x.m || ''), sym: x.s, ic: x.s.replace(/[.\-].*/, '').slice(0, 4) }) }
    const rows = n?.raw?.earnings || []
    for (const r of rows.slice(1)) { if (!r[0] || seen.has(r[0])) continue; stocks.push({ g: 'Companies', t: r[1] || r[0], d: `${r[0]} · ${r[2] || ''} · report date in the Calendar`, h: '#nw-calendar', k: r.slice(0, 3).join(' '), sym: r[0], ic: r[0].replace(/[.\-].*/, '').slice(0, 4) }) }
    if (bg.classList.contains('open')) render()
  })

  let hits = [], sel = 0, lastFocus = null
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const score = (it, s) => {
    if (!s) return 1
    const t = it.t.toLowerCase(), k = (it.k || '').toLowerCase(), sym = (it.sym || '').toLowerCase()
    if (sym && (sym === s || sym.replace(/[.\-].*/, '') === s)) return 100
    if (sym && sym.startsWith(s)) return 80
    if (t.startsWith(s)) return 60
    if (t.includes(s)) return 40
    const words = s.split(/\s+/).filter(Boolean)
    return words.every(w => k.includes(w) || t.includes(w)) ? 20 : 0
  }
  function render() {
    const s = q.value.trim().toLowerCase()
    const pool = s ? [...PAGES, ...COURSES, ...stocks, ...terms()] : [...PAGES.slice(0, 8), ...COURSES.slice(0, 1)]
    const scored = pool.map(it => [score(it, s), it]).filter(([n]) => n > 0).sort((a, b) => b[0] - a[0])
    const per = {}; hits = []
    for (const [, it] of scored) { per[it.g] = (per[it.g] || 0) + 1; if (per[it.g] <= (s ? 6 : 8)) hits.push(it) }
    const order = ['Companies', 'Markets', 'Pages', 'Academy', 'Glossary']
    hits.sort((a, b) => order.indexOf(a.g) - order.indexOf(b.g))
    sel = Math.min(sel, Math.max(0, hits.length - 1))
    if (!hits.length) { res.innerHTML = `<li class="empty">No results for “${esc(q.value)}”.<br>Try a ticker such as <b>AAPL</b> or <b>VOLV-B</b>, a course name or a term such as <b>RSI</b>.${loading && !stocks.length ? '<br>Loading the stock list…' : ''}</li>`; q.setAttribute('aria-activedescendant', ''); return }
    let g = '', html = ''
    hits.forEach((it, i) => {
      if (it.g !== g) { g = it.g; html += `<li class="grp" role="presentation">${esc(g)}</li>` }
      html += `<li role="presentation"><a id="gs-${i}" role="option" href="${esc(it.h)}" data-i="${i}" aria-selected="${i === sel}"><i aria-hidden="true">${esc(it.ic)}</i><span style="min-width:0"><b>${esc(it.t)}</b><span>${esc(it.d)}</span></span></a></li>`
    })
    res.innerHTML = html
    q.setAttribute('aria-activedescendant', 'gs-' + sel)
  }
  const move = d => { if (!hits.length) return; sel = (sel + d + hits.length) % hits.length; res.querySelectorAll('a[role=option]').forEach(a => a.setAttribute('aria-selected', String(+a.dataset.i === sel))); const a = $('gs-' + sel); a?.scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', 'gs-' + sel) }
  const go = it => {
    close(false)
    if (location.hash === it.h) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = it.h
    if (it.row) setTimeout(() => { const r = $(it.row); if (r) { r.scrollIntoView({ block: 'center' }); r.classList.add('hl'); setTimeout(() => r.classList.remove('hl'), 2200) } }, 60)
  }
  function open() { lastFocus = document.activeElement; bg.classList.add('open'); bg.setAttribute('aria-hidden', 'false'); q.value = ''; sel = 0; render(); loadStocks(); setTimeout(() => q.focus(), 0) }
  function close(restore = true) { bg.classList.remove('open'); bg.setAttribute('aria-hidden', 'true'); if (restore) lastFocus?.focus?.() }
  $('gs-open').addEventListener('click', open)
  q.addEventListener('input', () => { sel = 0; render() })
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1) }
    else if (e.key === 'Enter') { e.preventDefault(); if (hits[sel]) go(hits[sel]) }
  })
  res.addEventListener('click', e => { const a = e.target.closest('a[data-i]'); if (!a) return; e.preventDefault(); go(hits[+a.dataset.i]) })
  bg.addEventListener('click', e => { if (e.target === bg) close() })
  bg.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); close() } if (e.key === 'Tab') { e.preventDefault(); q.focus() } })
  addEventListener('keydown', e => {
    const typing = /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); bg.classList.contains('open') ? close() : open() }
    else if (e.key === '/' && !typing && !bg.classList.contains('open')) { e.preventDefault(); open() }
  })
  if (/Mac|iPhone|iPad/.test(navigator.platform)) document.querySelectorAll('#gs-open kbd').forEach(k => k.textContent = '⌘K')
})()
