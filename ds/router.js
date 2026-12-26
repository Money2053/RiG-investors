// RiG Investors router.
// Real paths (/research, /research/company/NVDA, /markets, ...) where the host serves the site for any
// path (Cloudflare, "single-page-application" mode). Inside claude.ai the same paths live in the hash
// (#/research/company/NVDA). Old hash links (#co-NVDA, #edu-mk-1, #jr-log, #nw-calendar, ...) still work.
(() => {
  const PATHS = window.RIG_PATHS
  const R = []
  const add = (re, f) => R.push([re, f])
  const T = (sec, o = {}) => ({ sec, ...o })
  add(/^\/$/, () => T('home', { group: '', title: 'Research smarter. Invest with confidence.' }))
  add(/^\/research$/, () => T('research', { view: 'home', group: 'research', crumbs: [['Research Centre']], title: 'Research Centre' }))
  add(/^\/research\/companies$/, () => T('research', { view: 'companies', group: 'research', crumbs: [['Research Centre', '/research'], ['Company research']], title: 'Company research' }))
  add(/^\/research\/screener$/, () => T('research', { view: 'screener', group: 'research', crumbs: [['Research Centre', '/research'], ['Stock screener']], title: 'Stock screener' }))
  add(/^\/research\/sectors$/, () => T('research', { view: 'sectors', group: 'research', crumbs: [['Research Centre', '/research'], ['Sector analysis']], title: 'Sector analysis' }))
  add(/^\/research\/sectors\/([a-z]+)$/, m => T('research', { view: 'sector', id: m[1], group: 'research', crumbs: [['Research Centre', '/research'], ['Sector analysis', '/research/sectors'], ['…']], title: 'Sector research' }))
  add(/^\/research\/reports$/, () => T('research', { view: 'reports', group: 'research', crumbs: [['Research Centre', '/research'], ['Research reports']], title: 'Research reports' }))
  add(/^\/research\/financial-analysis$/, () => T('research', { view: 'financial', group: 'research', crumbs: [['Research Centre', '/research'], ['Financial analysis']], title: 'Financial analysis' }))
  add(/^\/research\/valuation$/, () => T('research', { view: 'valuation', group: 'research', crumbs: [['Research Centre', '/research'], ['Valuation']], title: 'Valuation' }))
  add(/^\/research\/company\/([^/]+)$/, m => T('company', { sym: decodeURIComponent(m[1]).replace(/_/g, '.').toUpperCase(), group: 'research', crumbs: [['Research Centre', '/research'], ['Company research', '/research/companies'], ['…']], title: 'Company research' }))
  add(/^\/markets$/, () => T('markets', { view: 'overview', group: 'markets', crumbs: [['Markets']], title: 'Markets' }))
  add(/^\/markets\/(us|europe|sweden|asia|global|indicators)$/, m => T('markets', { view: m[1], group: 'markets', crumbs: [['Markets', '/markets'], [{ us: 'US markets', europe: 'European markets', sweden: 'Swedish markets', asia: 'Asian markets', global: 'Global indices', indicators: 'Economic indicators' }[m[1]]]], title: 'Markets' }))
  add(/^\/markets\/heatmap$/, () => T('heatmap', { group: 'markets', crumbs: [['Markets', '/markets'], ['RSI heatmap']], title: 'RSI heatmap' }))
  add(/^\/markets\/news(?:\/([a-z]+))?$/, m => T('news', { inner: m[1] || 'news', group: 'markets', crumbs: [['Markets', '/markets'], ['News & calendar']], title: 'Market news & calendar' }))
  add(/^\/markets\/calendar$/, () => T('news', { inner: 'calendar', group: 'markets', crumbs: [['Markets', '/markets'], ['Earnings & central-bank calendar']], title: 'Earnings calendar' }))
  add(/^\/education$/, () => T('education', { view: 'centre', group: 'education', crumbs: [['Learning Centre']], title: 'Learning Centre' }))
  add(/^\/education\/topic\/([a-z]+)$/, m => T('education', { view: 'topic', id: m[1], group: 'education', crumbs: [['Learning Centre', '/education'], ['…']], title: 'Learning Centre' }))
  add(/^\/education\/courses(?:\/(.+))?$/, m => T('academy', { inner: m[1] || '', group: 'education', crumbs: [['Learning Centre', '/education'], ['Courses']], title: 'Courses' }))
  add(/^\/education\/glossary$/, () => T('glossary', { group: 'education', crumbs: [['Learning Centre', '/education'], ['Glossary']], title: 'Glossary' }))
  add(/^\/tools$/, () => T('tools', { group: 'tools', crumbs: [['Tools']], title: 'Tools' }))
  add(/^\/tools\/chartogram(?:\/(.+))?$/, m => T('chartogram', { inner: m[1] ? 's=' + encodeURIComponent(decodeURIComponent(m[1]).replace(/_/g, '.')) : '', group: 'tools', crumbs: [['Tools', '/tools'], ['Chartogram']], title: 'Chartogram' }))
  add(/^\/tools\/calculators$/, () => T('calculator', { group: 'tools', crumbs: [['Tools', '/tools'], ['Calculators']], title: 'Calculators' }))
  add(/^\/tools\/support-resistance$/, () => T('levels', { group: 'tools', crumbs: [['Tools', '/tools'], ['Support & resistance']], title: 'Support & resistance' }))
  add(/^\/tools\/compare$/, () => T('compare', { group: 'tools', crumbs: [['Tools', '/tools'], ['Stock comparison']], title: 'Stock comparison' }))
  add(/^\/tools\/trading-journal(?:\/(.+))?$/, m => T('tradingjournal', { inner: m[1] || '', group: 'tools', crumbs: [['Tools', '/tools'], ['Trading journal']], title: 'Trading journal' }))
  add(/^\/journal$/, () => T('journal', { view: 'latest', group: 'journal', crumbs: [['Journal']], title: 'Journal' }))
  add(/^\/journal\/(commentary|education)$/, m => T('journal', { view: m[1], group: 'journal', crumbs: [['Journal', '/journal'], [m[1] === 'commentary' ? 'Market commentary' : 'Educational articles']], title: 'Journal' }))
  add(/^\/journal\/article\/([a-z0-9-]+)$/, m => T('journal', { view: 'article', id: m[1], group: 'journal', crumbs: [['Journal', '/journal'], ['…']], title: 'Journal' }))
  add(/^\/about$/, () => T('about', { group: 'about', crumbs: [['About']], title: 'About RiG Investors' }))
  add(/^\/about\/(methodology|data-sources|contact)$/, m => T('aboutx', { view: m[1], group: 'about', crumbs: [['About', '/about'], [{ methodology: 'Research methodology', 'data-sources': 'Data sources', contact: 'Contact' }[m[1]]]], title: 'About' }))
  add(/^\/legal\/(privacy|terms|risk)$/, m => T('legal', { view: m[1], group: '', crumbs: [[{ privacy: 'Privacy policy', terms: 'Terms and conditions', risk: 'Risk disclaimer' }[m[1]]]], title: 'Legal' }))
  add(/^\/get-started$/, () => T('signup', { group: '', crumbs: [['Get started']], title: 'Get started' }))
  add(/^\/login$/, () => T('login', { group: '', crumbs: [['Log in']], title: 'Log in' }))

  // old hash links -> paths
  const RS = { company: '/research/companies', sectors: '/research/sectors', discover: '/research/screener', intel: '/markets', latest: '/journal', method: '/about/methodology', 'featured-h': '/research/reports' }
  function legacy(h) {
    let m
    if (!h || h === 'home') return '/'
    if (h.startsWith('/')) return h
    if (m = h.match(/^co-(.+)$/)) return '/research/company/' + m[1].replace(/\./g, '_')
    if (m = h.match(/^rs-sector-(.+)$/)) return '/research/sectors/' + m[1]
    if (m = h.match(/^rs-(.+)$/)) return RS[m[1]] || '/research'
    if (m = h.match(/^edu-(.+)$/)) return '/education/courses/' + m[1]
    if (m = h.match(/^(?:course|triangle|learn)(-.+)?$/)) return '/education/courses' + (h === 'course' ? '/course/rtt' : h === 'triangle' ? '/course/tri' : '')
    if (m = h.match(/^jr-(.+)$/)) return '/tools/trading-journal/' + m[1]
    if (m = h.match(/^nw-(.+)$/)) return m[1] === 'calendar' ? '/markets/calendar' : '/markets/news/' + m[1]
    if (m = h.match(/^chart-(.+)$/)) return '/tools/chartogram/' + m[1].replace(/\./g, '_')
    return { research: '/research', markets: '/markets', news: '/markets/news', education: '/education', chartogram: '/tools/chartogram', tools: '/tools', glossary: '/education/glossary', journal: '/journal', about: '/about', signup: '/get-started', login: '/login', membership: '/#membership' }[h] || null
  }
  function current() {
    const h = decodeURIComponent(location.hash.slice(1))
    if (h) { const p = legacy(h); if (p) return p }
    if (PATHS) return location.pathname.replace(/\/index\.html$/, '/').replace(/(.)\/$/, '$1') || '/'
    return '/'
  }
  function resolve(path) {
    const [p, anchor] = path.split('#')
    for (const [re, f] of R) { const m = p.match(re); if (m) return { ...f(m), path: p, anchor } }
    return { ...T('home', { group: '', title: 'Page not found' }), path: '/', notFound: p }
  }
  let last = ''
  function show() {
    const path = current()
    // tidy the address: on path hosts turn old hashes into paths
    if (PATHS && location.hash && legacy(decodeURIComponent(location.hash.slice(1)))) {
      const h = decodeURIComponent(location.hash.slice(1)); const p = legacy(h)
      if (p && !p.includes('#') && !/^(edu|jr)-/.test(h)) history.replaceState(null, '', p)
    }
    const r = resolve(path)
    const secs = document.querySelectorAll('main > section[id]')
    let sec = document.getElementById(r.sec) || document.getElementById('home')
    for (const s of secs) s.hidden = s !== sec
    document.documentElement.classList.add('rig-ready')  // from now on the router decides which section shows
    // nav state
    for (const it of document.querySelectorAll('.mainnav > .it')) { const on = !!r.group && it.dataset.group === r.group; it.classList.toggle('cur', on); const b = it.querySelector(':scope > a, :scope > button'); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current') }
    // breadcrumbs
    const slot = sec.querySelector('.crumbs-slot')
    if (slot) slot.innerHTML = r.crumbs ? `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a>${r.crumbs.map((c, i) => `<i aria-hidden="true">/</i>${i === r.crumbs.length - 1 ? `<span aria-current="page" class="crumb-last">${c[0]}</span>` : c[1] ? `<a href="${c[1]}">${c[0]}</a>` : `<span>${c[0]}</span>`}`).join('')}</nav>` : ''
    document.title = (r.title || 'RiG Investors') + ' · RiG Investors'
    // embedded apps: drive the frame's own address, adding no history entries
    const fr = sec.querySelector('iframe[data-src]')
    if (fr) {
      const inner = r.inner ?? ''
      let w = null; try { w = fr.contentWindow && fr.contentWindow.location.href !== 'about:blank' ? fr.contentWindow : null } catch { }
      if (!fr.getAttribute('src') || !w) fr.src = fr.dataset.src + (inner ? '#' + inner : '')
      else { const cur = w.location.hash.replace(/^#\/?/, ''); if (cur !== inner && (inner || r.sec !== 'academy')) w.location.replace(w.location.href.split('#')[0] + '#' + inner) }
    }
    document.dispatchEvent(new CustomEvent('rig:route', { detail: r }))
    if (r.anchor) setTimeout(() => document.getElementById(r.anchor)?.scrollIntoView(), 50)
    else if (path !== last) window.scrollTo(0, 0)
    last = path
  }
  function go(path, replace) {
    if (PATHS) { history[replace ? 'replaceState' : 'pushState'](null, '', path); show() }
    else { const h = '#' + path; if (location.hash === h) show(); else location.hash = h }
  }
  // internal links: href="/..." (not files)
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || a.hasAttribute('download')) return
    const href = a.getAttribute('href')
    if (href.startsWith('/') && !/^\/(chartogram|data|ds)\/|\.(html|json|js|css|png|csv)$/.test(href)) { e.preventDefault(); go(href) }
    else if (href.startsWith('#') && href.length > 1 && !document.getElementById(href.slice(1))) { const p = legacy(href.slice(1)); if (p) { e.preventDefault(); go(p) } }
  })
  addEventListener('popstate', show)
  addEventListener('hashchange', show)
  window.RIG = Object.assign(window.RIG || {}, { go, resolve, current, href: p => PATHS ? p : '#' + p, PATHS })
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show()
})()
