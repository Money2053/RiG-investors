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
  const onNav = () => { closeAll(); document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false') }
  document.addEventListener('rig:route', onNav)

  // ---------- global search ----------
  const bg = $('gs'), q = $('gs-q'), res = $('gs-res')
  const PAGES = [
    ['Research Centre', 'Search, featured research and categories', '/research', 'research home centre analysis'],
    ['Company research', 'Research pages for every covered company', '/research/companies', 'company research analysis stock page list'],
    ['Stock screener', 'Filter companies by sector, market, performance, trend and RSI', '/research/screener', 'stock screener screen filter discovery'],
    ['Sector analysis', 'AI, semiconductors, healthcare, energy, financials, defence, industrials, consumer', '/research/sectors', 'sector industry ai semiconductors healthcare biotech energy financial defence aerospace technology industrial automation consumer'],
    ['Research reports', 'Searchable library of research reports', '/research/reports', 'reports library research'],
    ['Financial analysis', 'Returns, volatility and drawdowns', '/research/financial-analysis', 'financial analysis volatility drawdown risk return'],
    ['Valuation', 'Our valuation approach and coverage', '/research/valuation', 'valuation pe ratio dcf multiples'],
    ['Market overview', 'Indices, regions, sectors, economic calendar', '/markets', 'markets overview intelligence indices dashboard'],
    ['US markets', 'S&P 500, Nasdaq 100 and US companies', '/markets/us', 'us united states america s&p nasdaq'],
    ['European markets', 'Europe (Sweden today)', '/markets/europe', 'europe european euro'],
    ['Swedish markets', 'OMXS30, krona and Swedish companies', '/markets/sweden', 'sweden swedish omx stockholm krona'],
    ['Asian markets', 'Asia (India today)', '/markets/asia', 'asia india nifty sensex'],
    ['Global indices', 'Indices, currencies, metals and crypto', '/markets/global', 'global indices fx currency gold bitcoin crypto'],
    ['Economic indicators', 'Central-bank calendar', '/markets/indicators', 'economic indicators fed fomc riksbank rates inflation'],
    ['RSI heatmap', 'Daily vs weekly RSI for every market', '/markets/heatmap', 'heatmap rsi momentum'],
    ['Market news', 'Headlines for the USA, Sweden and India', '/markets/news', 'news headlines'],
    ['Earnings & central-bank calendar', 'Quarterly report dates, Fed and Riksbank', '/markets/calendar', 'earnings calendar quarterly report dates'],
    ['Learning Centre', 'Learning paths, featured courses and progress', '/education', 'education learning centre academy'],
    ['Courses', 'The seven-course programme', '/education/courses', 'courses academy lessons'],
    ['Glossary', 'Trading terms, formulas and reading list', '/education/glossary', 'glossary terms formulas books definitions'],
    ['Tools', 'All analytical and trading tools', '/tools', 'tools directory'],
    ['Chartogram', 'Charts, indicators, drawing tools, scanner', '/tools/chartogram', 'chart charting technical analysis'],
    ['Calculators', 'Position size, risk:reward and compound growth', '/tools/calculators', 'calculator position size risk reward compound interest'],
    ['Stock comparison', 'Compare up to four companies', '/tools/compare', 'compare comparison versus'],
    ['Support & resistance', 'Levels, buy and sell calls, RSI and volume', '/tools/support-resistance', 'support resistance levels marketscreener buy sell call banks'],
    ['Trading journal', 'Private trade log, reviews and statistics', '/tools/trading-journal', 'trading journal trades log diary'],
    ['Journal', 'Market commentary and educational articles', '/journal', 'journal articles insights commentary'],
    ['Research methodology', 'How companies are evaluated', '/about/methodology', 'methodology transparency'],
    ['Data sources', 'Sources, update frequency and delays', '/about/data-sources', 'data sources'],
    ['About RiG Investors', 'Who we are', '/about', 'about'],
    ['Contact', 'Questions and corrections', '/about/contact', 'contact email'],
    ['Membership', 'Free and planned premium', '/#membership', 'membership premium free pricing'],
    ['Get started', 'Create a free account and get updates', '/get-started', 'register sign up get started account'],
    ['Log in', 'About member accounts', '/login', 'log in login sign in'],
  ].map(([t, d, h, k]) => ({ g: 'Pages', t, d, h, k, ic: '→' }))
  const COURSES = [['mk', 'How Markets Work', 'Exchanges, orders, costs, instruments'], ['iv', 'Investing Fundamentals', 'Compounding, fees, diversification, valuation'], ['mc', 'Macro and the Economy', 'Rates, inflation, bonds, currencies'], ['ta', 'Technical Analysis', 'Trend, levels, patterns, indicators'], ['pa', 'Price Action Trading', 'Bars, 30 patterns, strategy'], ['rtt', 'Read, Test, Trade', 'The core method: read, test, risk, go live'], ['tri', 'Triangle Theory', 'A-B-C-D-E triangles and reversal zones']]
    .map(([id, t, d], i) => ({ g: 'Academy', t: `Course ${i + 1}: ${t}`, d, h: '/education/courses/course/' + id, k: t + ' ' + d, ic: String(i + 1) }))
  const terms = () => [...document.querySelectorAll('#glossary tbody tr')].map((tr, i) => {
    const c = tr.cells; if (!c.length) return null
    if (!tr.id) tr.id = 'gl-' + i
    return { g: 'Glossary', t: c[0].textContent.trim(), d: (c[1]?.textContent || '').trim().slice(0, 110), h: '/education/glossary', row: tr.id, k: tr.textContent, ic: 'Aa' }
  }).filter(Boolean)
  let stocks = [], loading = null
  const loadStocks = () => loading ??= Promise.all([
    rigJSON('markets.json').catch(() => ({ stocks: [] })),
    fetch('data/news.json').then(r => r.json()).catch(() => null),
  ]).then(([s, n]) => {
    const seen = new Set()
    for (const x0 of s.stocks || []) { const x = { s: x0.t, n: x0.n, m: x0.m }; seen.add(x.s); const co = ['US', 'Sweden', 'India'].includes(x.m); stocks.push({ g: co ? 'Companies' : 'Markets', t: x.n || x.s, d: co ? `${x.s} · ${x.m} · company research` : `${x.s} · ${x.m || ''} · open in Chartogram`, h: co ? '/research/company/' + encodeURIComponent(x.s.replace(/\./g, '_')) : '/tools/chartogram/' + encodeURIComponent(x.s.replace(/\./g, '_')), k: x.s + ' ' + (x.n || '') + ' ' + (x.m || ''), sym: x.s, ic: x.s.replace(/[.\-].*/, '').slice(0, 4) }) }
    const rows = n?.raw?.earnings || []
    for (const r of rows.slice(1)) { if (!r[0] || seen.has(r[0])) continue; stocks.push({ g: 'Companies', t: r[1] || r[0], d: `${r[0]} · ${r[2] || ''} · report date in the Calendar`, h: '/markets/calendar', k: r.slice(0, 3).join(' '), sym: r[0], ic: r[0].replace(/[.\-].*/, '').slice(0, 4) }) }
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
    const pool = s ? [...PAGES, ...COURSES, ...stocks, ...terms()] : [PAGES[0], PAGES[2], PAGES[3], PAGES[7], PAGES[17], PAGES[21], PAGES[23], COURSES[0]]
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
      html += `<li role="presentation"><a id="gs-${i}" role="option" href="${esc(window.RIG.href(it.h))}" data-i="${i}" aria-selected="${i === sel}"><i aria-hidden="true">${esc(it.ic)}</i><span style="min-width:0"><b>${esc(it.t)}</b><span>${esc(it.d)}</span></span></a></li>`
    })
    res.innerHTML = html
    q.setAttribute('aria-activedescendant', 'gs-' + sel)
  }
  const move = d => { if (!hits.length) return; sel = (sel + d + hits.length) % hits.length; res.querySelectorAll('a[role=option]').forEach(a => a.setAttribute('aria-selected', String(+a.dataset.i === sel))); const a = $('gs-' + sel); a?.scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', 'gs-' + sel) }
  const go = it => {
    close(false)
    window.RIG.go(it.h)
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
  
})()
