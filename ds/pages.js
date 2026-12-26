// RiG Investors pages: home, Research Centre, company research, markets, education, tools,
// stock comparison, journal, about and legal pages. Rendered on each route from real data.
(() => {
  const C = window.RIGC, { $, esc, SECT, MKT, EXCH, short, H, pct, num, signed, fdate, todayIso, load, mono, spark, tag, lineChart, drawCharts, skel, empty, errorBox, attachSearch, searchBox, reportCard, companyCard, marketCard, sectorCard, articleCard, srcLine, pager, watch, recent, table } = C
  const IDX = [['SPX', 'S&P 500'], ['NDX', 'Nasdaq 100'], ['OMXS30', 'OMX Stockholm 30'], ['NIFTY50', 'Nifty 50'], ['XAUUSD', 'Gold (USD/oz)'], ['EURUSD', 'EUR/USD'], ['USDSEK', 'USD/SEK'], ['EURSEK', 'EUR/SEK'], ['BTCUSD', 'Bitcoin'], ['ETHUSD', 'Ether'], ['GLD', 'SPDR Gold ETF'], ['SLV', 'iShares Silver ETF']]
  const coHref = s => H('/research/company/' + C.slug(s))
  const COLORS = ['#36B58A', '#4C8DFF', '#F2B84B', '#C084FC', '#F472B6']

  // run a data-driven view with loading / success / error states
  // keep: the host holds static markup with its own placeholders, so don't replace it while loading
  function withData(host, render, label = 'Data', keep = false) {
    if (!host) return
    const keepHtml = keep ? host.innerHTML : null
    if (!C.data && !keep) host.innerHTML = skel(4, 'big')
    const fail = () => { host.innerHTML = errorBox(label, host.id + '-retry'); $(host.id + '-retry').onclick = () => { if (keep) host.innerHTML = keepHtml; else host.innerHTML = skel(4, 'big'); load(true).then(ok, fail) } }
    const ok = D => { try { render(D); drawCharts(host) } catch (err) { console.error('render failed', err); host.innerHTML = errorBox(label, host.id + '-retry'); $(host.id + '-retry').onclick = () => location.reload() } }
    load().then(ok, fail)
  }
  const head = (h1, lead, extra = '') => `<header class="phead"><h1>${h1}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${extra}</header>`
  const sh = (h, link) => `<div class="sec-h"><h2>${h}</h2>${link || ''}</div>`

  // ================= HOME =================
  function home() {
    const host = $('home-dyn'), prev = $('hero-preview')
    attachSearch($('home-q'))
    if (!C.data) for (const id of ['home-snap', 'home-feat', 'home-disc', 'home-sect', 'home-ins']) { const e = $(id); if (e && !e.children.length) e.innerHTML = skel(id === 'home-snap' ? 2 : 3, 'big') }
    if (!C.courses && !$('home-edu').children.length) $('home-edu').innerHTML = skel(3, 'big')
    withData(prev, D => {
      const x = D.by.NVDA || D.stocks[0], k = x.k, rows = x.d.slice(-126)
      prev.innerHTML = `<div class="pv-bar"><span class="pv-dot"></span><span class="pv-dot"></span><span class="pv-dot"></span><span class="pv-url">rig investors · company research</span></div>
      <div class="pv-body"><div class="pv-head">${mono(x.t)}<div><b>${esc(x.n)}</b><span>${short(x.t)} · ${EXCH(x.t)} · ${esc(SECT[x.cls?.[0]]?.name)}</span></div><div class="pv-px"><b class="num">${num(k.last)}</b>${pct(k.d1, 2)}</div></div>
      <div class="pv-tabs"><span class="on">Overview</span><span>Financials</span><span>Valuation</span><span>Risks</span></div>
      <div class="pv-chart">${spark(rows, 520, 120)}<span class="pv-cap">6 months · daily close (${esc(x.cur)})</span></div>
      <div class="pv-kpis"><div><span>1 year</span>${pct(k.y1)}</div><div><span>52-week range</span><b class="num">${num(k.lo, 0)}–${num(k.hi, 0)}</b></div><div><span>RSI 14</span><b class="num">${k.rsi?.toFixed(0)}</b></div><div><span>Volatility</span><b class="num">${k.vol.toFixed(0)}%</b></div></div>
      <div class="pv-ins"><span class="vtag c">Calculated</span><p>Trading ${x.trend === 'Above' ? 'above' : 'below'} its 200-day average and ${Math.abs(k.offHi).toFixed(0)}% ${k.offHi > -0.5 ? 'at' : 'below'} its 52-week high.</p></div></div>
      <p class="pv-note">Live preview of a real company page · data as of ${fdate(D.asof)}</p>`
    }, 'Preview')
    withData(host, D => {
      const f = featured(D)
      const cats = [['tech', 'Technology'], ['ai', 'Artificial Intelligence'], ['semis', 'Semiconductors'], ['health', 'Healthcare'], ['fin', 'Financial Services'], ['energy', 'Energy'], ['defence', 'Defence'], ['indus', 'Industrial Technology']]
      $('home-snap').innerHTML = IDX.slice(0, 6).map(([s, n]) => D.by[s] ? marketCard(D.by[s], n) : '').join('')
      $('home-snap-src').textContent = srcLine(D)
      // Companies to explore: one company per sector (strongest 3-month move), verified prices and calculated indicators only
      const xcard = x => { const k = x.k; return `<a class="xcard" href="${H('/research/company/' + C.slug(x.t))}">${mono(x.t)}<div class="xc-h"><b>${esc(x.n)}</b><span>${esc(short(x.t))} · ${esc(SECT[x.cls?.[0]]?.name || '')} · ${esc(MKT[x.m] || x.m)}</span></div>
        <dl class="xc-m"><div><dt>1 month</dt><dd>${pct(k.m1)}</dd></div><div><dt>3 months</dt><dd>${pct(k.m3)}</dd></div><div><dt>1 year</dt><dd>${pct(k.y1)}</dd></div><div><dt>vs 200-day avg</dt><dd>${x.trend === 'Above' ? '<span class="up">Above</span>' : '<span class="down">Below</span>'}</dd></div><div><dt>RSI 14</dt><dd class="num">${k.rsi != null ? k.rsi.toFixed(0) : '–'}</dd></div><div><dt>Price</dt><dd class="num">${num(k.last)} <small>${esc(x.cur || '')}</small></dd></div></dl>
        <span class="xc-f">Close ${fdate(k.date, { day: 'numeric', month: 'short' })} · ${tag('v')} ${tag('c')}</span></a>` }
      const picks = D.sectors.filter(s => s.id !== 'ai' && s.list?.length).map(s => s.list.filter(x => x.k.m3 != null).sort((a, b) => b.k.m3 - a.k.m3)[0]).filter(Boolean).filter((x, i, a) => a.findIndex(z => z.t === x.t) === i).slice(0, 8)
      $('home-feat').innerHTML = picks.length ? picks.map(xcard).join('') : empty('No company data available yet.', 'Company cards appear once the daily price file has loaded.')
      const disc = $('home-disc'), tabs = $('home-disc-tabs')
      tabs.innerHTML = cats.map(([id, l], i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-c="${id}">${l}</button>`).join('')
      const show = id => { const s = D.sectors.find(z => z.id === id); disc.innerHTML = s?.n ? s.list.slice().sort((a, b) => (b.k.y1 ?? 0) - (a.k.y1 ?? 0)).slice(0, 4).map(companyCard).join('') : empty('No covered companies in this category yet.', 'Coverage grows over time.'); tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.c === id))) }
      tabs.onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.c) }
      tabs.onkeydown = e => { if (!/Arrow(Left|Right)/.test(e.key)) return; const bs = [...tabs.querySelectorAll('button')]; const i = bs.findIndex(b => b.getAttribute('aria-selected') === 'true'); const n = bs[(i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length]; n.focus(); show(n.dataset.c) }
      show('tech')
      const hs = $('home-sect'); if (hs) hs.innerHTML = D.sectors.filter(s => s.id !== 'materials').slice(0, 8).map(sectorCard).join('')  // sectors live on /research/sectors
      $('home-ins').innerHTML = latestArticles(D).slice(0, 3).map(a => articleCard(a)).join('')
    }, 'Market data', true)
    C.loadCourses().then(K => {
      const c = K.courses[0], lessons = c.modules.flatMap(m => m.items).filter(i => i.kind === 'lesson').length
      $('home-edu').innerHTML = `<a class="feat-course" href="${H('/education/courses/course/' + c.id)}"><span class="badge">Featured course · ${esc(c.level)}</span><h3>${esc(c.name)}</h3><p>${esc(c.description || c.tagline)}</p><ul>${c.outcomes.slice(0, 3).map(o => `<li>${esc(o)}</li>`).join('')}</ul><div class="fc-f"><span>${lessons} lessons · about ${c.min < 60 ? c.min + ' min' : Math.round(c.min / 60 * 10) / 10 + ' h'}</span><span class="badge acc-free">Free · open access</span></div></a>
      <div class="course-mini">${K.courses.slice(1, 4).map((c, i) => `<a href="${H('/education/courses/course/' + c.id)}"><span class="cm-n">${i + 2}</span><span><b>${esc(c.name)}</b><span>${esc(c.level)}</span></span></a>`).join('')}</div>`
    }).catch(() => { $('home-edu').innerHTML = errorBox('Courses', 'home-edu-retry'); $('home-edu-retry').onclick = () => location.reload() })
  }
  function featured(D) {
    const sec = D.sectors.filter(s => s.id !== 'ai' && s.m1 != null).sort((a, b) => b.m1 - a.m1)
    const star = [...D.stocks].filter(x => x.k.m3 != null).sort((a, b) => b.k.m3 - a.k.m3)[0]
    const big = ['NVDA', 'SAAB-B.ST', 'HDFCBANK.NS'].map(s => D.reports.find(r => r.sym === s)).filter(Boolean)
    return [D.reports.find(r => r.id === 'sec-' + sec[0].id), D.reports.find(r => r.sym === star.t), ...big].filter((r, i, a) => r && a.findIndex(z => z.id === r.id) === i).slice(0, 4)
  }
  function lessons() {
    const K = C.courses; if (!K) return []
    return K.courses.flatMap((c, ci) => c.modules.flatMap(m => m.items.filter(i => i.kind === 'lesson').map(i => ({ kind: 'education', cat: 'Educational', title: i.title, summary: `${c.name} · ${m.title}`, href: '/education/courses/' + i.key, min: i.min, course: c.name, date: '' }))))
  }
  function latestArticles(D) { return [...D.articles, ...lessons().filter((_, i) => i % 9 === 0).slice(0, 6)] }

  // ================= RESEARCH CENTRE =================
  const RCATS = [['Company research', '/research/companies', 'Company pages with verified prices, performance, risk and news', '▣'], ['Sector research', '/research/sectors', 'Ten sectors and themes, with constituents and performance', '◧'], ['Financial analysis', '/research/financial-analysis', 'Returns, volatility and drawdowns across companies', '∿'], ['Valuation', '/research/valuation', 'Our valuation approach and current data coverage', '≈'], ['Research reports', '/research/reports', 'Searchable library with filters', '▤'], ['Market intelligence', '/markets', 'Indices, regions, sectors and economic calendar', '◎']]
  function research(r) {
    const host = $('research-view')
    const V = { home: rHome, companies: rCompanies, screener: rScreener, sectors: rSectors, sector: rSector, reports: rReports, financial: rFinancial, valuation: rValuation }[r.view] || rHome
    host.innerHTML = ''; V(host, r)
  }
  function rHome(host) {
    host.innerHTML = `${head('Research Centre', 'Explore companies, analyse performance and understand industries through structured, transparent research. Verified data is kept separate from calculations and opinion.', searchBox('rc-q', 'Search company name, ticker or sector...', 'big'))}
      <div class="rc-layout"><aside class="rc-left"><h2 class="side-h">Research categories</h2><nav class="catnav">${RCATS.map(([t, h, d, i]) => `<a href="${H(h)}"><i>${i}</i><span><b>${t}</b><span>${d}</span></span></a>`).join('')}</nav>
        <h2 class="side-h">Browse by market</h2><div class="chipcol"><a class="chip" href="${H('/markets/us')}">United States</a><a class="chip" href="${H('/markets/sweden')}">Sweden</a><a class="chip" href="${H('/markets/asia')}">India</a></div></aside>
      <div class="rc-main" id="rc-main">${skel(4, 'big')}</div><aside class="rc-right" id="rc-right"></aside></div>`
    attachSearch($('rc-q'))
    withData($('rc-main'), D => {
      const f = featured(D)
      $('rc-main').innerHTML = `${sh('Featured reports', `<a href="${H('/research/reports')}">All reports →</a>`)}<div class="rgrid2">${f.slice(0, 4).map(r => reportCard(r, D)).join('')}</div>
        ${sh('Company analysis', `<a href="${H('/research/companies')}">All ${D.stocks.length} companies →</a>`)}<div class="cgrid">${['NVDA', 'MSFT', 'TSM', 'SAAB-B.ST', 'VOLV-B.ST', 'AZN.ST', 'HDFCBANK.NS', 'HAL.NS'].map(s => D.by[s]).filter(Boolean).map(companyCard).join('')}</div>
        ${sh('Sector insights', `<a href="${H('/research/sectors')}">All sectors →</a>`)}<div class="sgrid">${D.sectors.slice(0, 6).map(sectorCard).join('')}</div>
        <p class="src">${esc(srcLine(D))}</p>`
      const movers = [...D.stocks].filter(x => x.k.d1 != null).sort((a, b) => Math.abs(b.k.d1) - Math.abs(a.k.d1)).slice(0, 6)
      const rec = recent.list().map(s => D.by[s]).filter(Boolean), wl = watch.list().map(s => D.by[s]).filter(Boolean)
      const li = x => `<li><a href="${coHref(x.t)}">${mono(x.t)}<span><b>${esc(x.n)}</b><span>${short(x.t)}</span></span>${pct(x.k.d1, 2)}</a></li>`
      $('rc-right').innerHTML = `<div class="side-card"><h2 class="side-h">Trending today</h2><p class="side-note">Largest moves in the last session</p><ul class="mlist">${movers.map(li).join('')}</ul></div>
        <div class="side-card"><h2 class="side-h">Recently viewed</h2>${rec.length ? `<ul class="mlist">${rec.map(li).join('')}</ul>` : '<p class="side-note">Companies you open appear here (saved in this browser).</p>'}</div>
        <div class="side-card"><h2 class="side-h">Your watchlist</h2>${wl.length ? `<ul class="mlist">${wl.map(li).join('')}</ul>` : '<p class="side-note">Use “Add to watchlist” on a company page.</p>'}</div>`
    }, 'Research data')
  }
  function rCompanies(host) {
    host.innerHTML = head('Company research', 'Every company we cover, with a research page each. Filter by market and sector or search by name and ticker.') + '<div id="rco">' + skel(5, 'big') + '</div>'
    withData($('rco'), D => {
      const st = { q: '', m: '', s: '', page: 1 }
      $('rco').innerHTML = `<div class="fbar"><label>Search<input id="rco-q" type="search" placeholder="Name or ticker"></label><label>Market<select id="rco-m"><option value="">All markets</option>${Object.entries(MKT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label>Sector<select id="rco-s"><option value="">All sectors</option>${D.sectors.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><button class="btn sm ghost" type="button" id="rco-r">Reset filters</button></div><p class="count" id="rco-c"></p><div class="cgrid" id="rco-g"></div><div id="rco-p"></div>`
      const draw = () => {
        const a = D.stocks.filter(x => (!st.q || (x.n + ' ' + x.t).toLowerCase().includes(st.q.toLowerCase())) && (!st.m || x.m === st.m) && (!st.s || (st.s === 'ai' ? x.cls?.[2] : x.cls?.[0] === st.s))).sort((a, b) => a.n.localeCompare(b.n))
        $('rco-c').textContent = `${a.length} of ${D.stocks.length} companies`
        const per = 24, pg = Math.min(st.page, Math.max(1, Math.ceil(a.length / per)))
        $('rco-g').innerHTML = a.length ? a.slice((pg - 1) * per, pg * per).map(companyCard).join('') : empty('No companies match these filters.', 'Try another market or sector.', '<button class="btn sm" type="button" id="rco-r2">Reset filters</button>')
        $('rco-r2') && ($('rco-r2').onclick = reset)
        pager(a.length, pg, per, p => { st.page = p; draw(); $('rco-c').scrollIntoView({ block: 'start' }) }, $('rco-p'))
      }
      const reset = () => { Object.assign(st, { q: '', m: '', s: '', page: 1 }); $('rco-q').value = ''; $('rco-m').value = ''; $('rco-s').value = ''; draw() }
      $('rco-q').oninput = e => { st.q = e.target.value; st.page = 1; draw() }; $('rco-m').onchange = e => { st.m = e.target.value; st.page = 1; draw() }; $('rco-s').onchange = e => { st.s = e.target.value; st.page = 1; draw() }; $('rco-r').onclick = reset
      draw()
    }, 'Companies')
  }
  // stock screener
  function rScreener(host) {
    host.innerHTML = head('Stock screener', 'Filter companies by sector, market, performance, trend and momentum. All figures come from end-of-day prices.') + '<div id="scr">' + skel(6, 'big') + '</div>'
    withData($('scr'), D => {
      const S = { q: '', sector: '', mkt: '', per: 'm1', cond: '', trend: '', rsi: '', sort: 'm1', dir: -1 }
      $('scr').innerHTML = `<form class="fpanel" onsubmit="return false"><label>Company<input id="s-q" type="search" placeholder="Name, ticker or industry"></label><label>Sector<select id="s-sector"><option value="">All sectors</option>${D.sectors.map(s => `<option value="${s.id}">${esc(s.name)} (${s.n})</option>`).join('')}</select></label><label>Market<select id="s-mkt"><option value="">All markets</option>${Object.entries(MKT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <label>Performance period<select id="s-per"><option value="d1">1 day</option><option value="w1">1 week</option><option value="m1" selected>1 month</option><option value="m3">3 months</option><option value="y1">1 year</option></select></label><label>Performance<select id="s-cond"><option value="">Any</option><option value="up">Rising</option><option value="dn">Falling</option><option value="up10">Up more than 10%</option><option value="dn10">Down more than 10%</option></select></label>
        <label>Trend<select id="s-trend"><option value="">Any</option><option value="Above">Above 200-day average</option><option value="Below">Below 200-day average</option></select></label><label>RSI (14)<select id="s-rsi"><option value="">Any</option><option value="lo">Below 30</option><option value="mid">30 to 70</option><option value="hi">Above 70</option></select></label><div class="fp-act"><button class="btn sm ghost" type="button" id="s-reset">Reset filters</button></div></form>
        <p class="fp-note">Company size and valuation filters need market-cap and earnings data, which is not connected yet, so they are not shown.</p><div class="activef" id="s-act"></div><p class="count" id="s-count"></p><div id="s-body"></div>`
      const F = [['q', 's-q'], ['sector', 's-sector'], ['mkt', 's-mkt'], ['per', 's-per'], ['cond', 's-cond'], ['trend', 's-trend'], ['rsi', 's-rsi']]
      const lbl = { sector: v => D.sectors.find(s => s.id === v)?.name, mkt: v => MKT[v], cond: v => ({ up: 'Rising', dn: 'Falling', up10: 'Up >10%', dn10: 'Down >10%' })[v] + ' (' + ({ d1: '1D', w1: '1W', m1: '1M', m3: '3M', y1: '1Y' })[S.per] + ')', trend: v => v + ' 200-day', rsi: v => ({ lo: 'RSI < 30', mid: 'RSI 30–70', hi: 'RSI > 70' })[v], q: v => '“' + v + '”' }
      const rows = () => D.stocks.filter(x => {
        if (S.q && !(x.n + ' ' + x.t + ' ' + (x.cls?.[1] || '')).toLowerCase().includes(S.q.toLowerCase())) return false
        if (S.sector && !(S.sector === 'ai' ? x.cls?.[2] : x.cls?.[0] === S.sector)) return false
        if (S.mkt && x.m !== S.mkt) return false
        const v = x.k[S.per]; if (S.cond === 'up' && !(v > 0) || S.cond === 'dn' && !(v < 0) || S.cond === 'up10' && !(v > 10) || S.cond === 'dn10' && !(v < -10)) return false
        if (S.trend && x.trend !== S.trend) return false
        const r = x.k.rsi; if (S.rsi === 'lo' && !(r < 30) || S.rsi === 'mid' && !(r >= 30 && r <= 70) || S.rsi === 'hi' && !(r > 70)) return false
        return true
      }).sort((p, q) => S.sort === 'n' ? p.n.localeCompare(q.n) * S.dir : (((S.sort === 'rsi' ? p.k.rsi : p.k[S.sort]) ?? -1e9) - ((S.sort === 'rsi' ? q.k.rsi : q.k[S.sort]) ?? -1e9)) * S.dir)
      const th = (k, l, c = '') => `<th class="${c}"><button type="button" data-sort="${k}" aria-sort="${S.sort === k ? (S.dir > 0 ? 'ascending' : 'descending') : 'none'}">${l}${S.sort === k ? (S.dir > 0 ? ' ▲' : ' ▼') : ''}</button></th>`
      const draw = () => {
        const a = rows()
        $('s-count').textContent = `${a.length} of ${D.stocks.length} companies`
        const act = F.filter(([k]) => S[k] && k !== 'per')
        $('s-act').innerHTML = act.map(([k]) => `<button type="button" class="fchip" data-k="${k}">${esc(lbl[k](S[k]))} <span aria-hidden="true">×</span><span class="sr">Remove filter</span></button>`).join('')
        $('s-act').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { S[b.dataset.k] = ''; sync(); draw() })
        $('s-body').innerHTML = a.length ? `<div class="tscroll tall"><table class="ftable dtable"><thead><tr>${th('n', 'Company')}<th class="hm2">Sector</th>${th('last', 'Price', 'r hs')}${th('d1', '1D', 'r')}${th('w1', '1W', 'r hs')}${th('m1', '1M', 'r')}${th('m3', '3M', 'r hs')}${th('y1', '1Y', 'r hs')}${th('rsi', 'RSI', 'r hs')}<th class="hs">Trend</th><th class="hs">52-week range</th></tr></thead><tbody>${a.map(x => `<tr><td><a class="co-l" href="${coHref(x.t)}">${mono(x.t)}<span><b>${esc(x.n)}</b><span>${short(x.t)} · ${esc(EXCH(x.t))}</span></span></a></td><td class="hm2">${esc(SECT[x.cls?.[0]]?.name || '–')}</td><td class="r num hs">${num(x.k.last)} <small>${esc(x.cur)}</small></td><td class="r num">${pct(x.k.d1, 2)}</td><td class="r num hs">${pct(x.k.w1)}</td><td class="r num">${pct(x.k.m1)}</td><td class="r num hs">${pct(x.k.m3)}</td><td class="r num hs">${pct(x.k.y1)}</td><td class="r num hs">${x.k.rsi?.toFixed(0) ?? '–'}</td><td class="hs"><span class="badge ${x.trend === 'Above' ? 'up' : 'down'}">${x.trend} 200d</span></td><td class="hs"><span class="rng" title="${x.k.pos?.toFixed(0)}% of range"><i style="left:${x.k.pos?.toFixed(1)}%"></i></span></td></tr>`).join('')}</tbody></table></div>`
          : empty('No companies match these filters.', 'Remove a filter or widen the performance condition.', '<button class="btn sm" type="button" id="s-reset2">Reset filters</button>')
        $('s-reset2') && ($('s-reset2').onclick = reset)
        $('s-body').querySelectorAll('[data-sort]').forEach(b => b.onclick = () => { const k = b.dataset.sort; if (S.sort === k) S.dir *= -1; else { S.sort = k; S.dir = k === 'n' ? 1 : -1 } draw() })
      }
      const sync = () => F.forEach(([k, id]) => $(id).value = S[k])
      const reset = () => { Object.assign(S, { q: '', sector: '', mkt: '', per: 'm1', cond: '', trend: '', rsi: '', sort: 'm1', dir: -1 }); sync(); draw() }
      F.forEach(([k, id]) => $(id).addEventListener(k === 'q' ? 'input' : 'change', e => { S[k] = e.target.value; if (k === 'per') S.sort = e.target.value; draw() }))
      $('s-reset').onclick = reset
      const pre = new URLSearchParams(location.search).get('sector') || sessionStorage.getItem('rig-scr-sector'); if (pre) { S.sector = pre; sessionStorage.removeItem('rig-scr-sector'); sync() }
      draw()
    }, 'Screener data')
  }
  function rSectors(host) {
    host.innerHTML = head('Sector analysis', 'Understand the industries shaping tomorrow. Each sector page lists its companies with performance and breadth, measured equal-weighted across our coverage.') + '<div id="rsec">' + skel(6, 'big') + '</div>'
    withData($('rsec'), D => {
      const per = 'm1'
      $('rsec').innerHTML = `<div class="sgrid">${D.sectors.map(sectorCard).join('')}</div>${sh('Sector performance')}<div class="card">${bars(D.sectors.filter(s => s.id !== 'ai'), per)}</div><p class="src">${esc(srcLine(D))} Equal-weighted averages of covered companies, not official sector indices.</p>`
    }, 'Sectors')
  }
  function bars(list, key) {
    const rows = list.slice().sort((a, b) => (b[key] ?? -1e9) - (a[key] ?? -1e9)); const mx = Math.max(1, ...rows.map(r => Math.abs(r[key] ?? 0)))
    return `<div class="sbars">${rows.map(r => { const v = r[key]; const w = v == null ? 0 : Math.abs(v) / mx * 50; return `<a class="sbar" href="${H('/research/sectors/' + r.id)}"><span class="sb-l">${esc(r.name)}</span><span class="sb-t"><i class="${v >= 0 ? 'pos' : 'neg'}" style="${v >= 0 ? 'left:50%' : 'right:50%'};width:${w}%"></i></span><span class="sb-v">${pct(v)}</span></a>` }).join('')}</div>`
  }
  function rSector(host, r) {
    host.innerHTML = '<div id="rs1">' + skel(5, 'big') + '</div>'
    withData($('rs1'), D => {
      const s = D.sectors.find(z => z.id === r.id)
      if (!s) { $('rs1').innerHTML = empty('Sector not found.', `<a href="${H('/research/sectors')}">See all sectors</a>`); return }
      document.querySelector('#research .crumb-last').textContent = s.name; document.title = s.name + ' · RiG Investors'
      const idx = C.ewIndex(s.list, 252)
      const news = D.news.filter(n => n.tickers?.some(t => s.list.some(x => x.t === t))).slice(0, 6)
      $('rs1').innerHTML = `${head(esc(s.name), esc(s.desc) + (s.kind === 'theme' ? '. A theme that overlaps several sectors.' : '.'))}
        <div class="kstrip"><div><span>Companies</span><b>${s.n}</b></div><div><span>1 day</span><b>${pct(s.d1, 2)}</b></div><div><span>1 month</span><b>${pct(s.m1)}</b></div><div><span>3 months</span><b>${pct(s.m3)}</b></div><div><span>1 year</span><b>${pct(s.y1)}</b></div><div><span>Above 200-day</span><b>${s.above} of ${s.n}</b></div></div>
        <div class="card">${lineChart({ series: [{ name: s.name + ' (equal-weighted)', color: '#36B58A', rows: idx }], title: 'Sector performance, last 12 months', unit: 'Index, start = 100', source: 'Calculated from end-of-day closes of covered companies. ' + fdate(D.asof) })}</div>
        ${sh('Companies in this sector')}<div class="tscroll"><table class="ftable"><thead><tr><th>Company</th><th>Industry</th><th class="r">Price</th><th class="r">1D</th><th class="r">1M</th><th class="r">1Y</th><th class="r hs">RSI</th><th class="hs">Trend</th></tr></thead><tbody>${s.list.slice().sort((a, b) => (b.k.y1 ?? 0) - (a.k.y1 ?? 0)).map(x => `<tr><td><a class="co-l" href="${coHref(x.t)}">${mono(x.t)}<span><b>${esc(x.n)}</b><span>${short(x.t)} · ${esc(x.m)}</span></span></a></td><td>${esc(x.cls?.[1] || '')}</td><td class="r num">${num(x.k.last)} <small>${esc(x.cur)}</small></td><td class="r num">${pct(x.k.d1, 2)}</td><td class="r num">${pct(x.k.m1)}</td><td class="r num">${pct(x.k.y1)}</td><td class="r num hs">${x.k.rsi?.toFixed(0)}</td><td class="hs"><span class="badge ${x.trend === 'Above' ? 'up' : 'down'}">${x.trend}</span></td></tr>`).join('')}</tbody></table></div>
        ${news.length ? sh('Recent headlines') + `<ul class="nlist">${news.map(n => `<li><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.title)} ↗</a><span>${esc(n.source)}</span></li>`).join('')}</ul>` : ''}
        <div class="row-act"><a class="btn" href="${H('/research/screener')}" data-sector="${s.id}">Screen these companies →</a></div>
        <p class="src">${esc(srcLine(D))} Classification by RiG Investors. Equal-weighted averages, not an official index.</p>`
      $('rs1').querySelector('[data-sector]').addEventListener('click', () => sessionStorage.setItem('rig-scr-sector', s.id))
    }, 'Sector data')
  }
  function rReports(host) {
    host.innerHTML = head('Research reports', 'All published research in one library. Reports are generated from verified market data by the RiG data desk; analyst-written reports will appear here when published.') + '<div id="rrp">' + skel(6, 'big') + '</div>'
    withData($('rrp'), D => {
      const all = [...D.reports, ...D.articles.map(a => ({ ...a, cat: 'Market intelligence', subject: 'Markets', market: 'all', access: 'Free' }))]
      const st = { q: '', sector: '', market: '', cat: '', date: '', access: '', page: 1 }
      $('rrp').innerHTML = `<form class="fpanel" onsubmit="return false"><label>Company or keyword<input id="rr-q" type="search" placeholder="e.g. Nvidia or Saab"></label><label>Sector<select id="rr-sector"><option value="">All sectors</option>${D.sectors.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><label>Market<select id="rr-market"><option value="">All markets</option>${Object.entries(MKT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label>Category<select id="rr-cat"><option value="">All categories</option><option>Company research</option><option>Sector research</option><option>Market intelligence</option></select></label><label>Published<select id="rr-date"><option value="">Any time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></label><label>Access<select id="rr-access"><option value="">Free and premium</option><option>Free</option><option>Premium</option></select></label><div class="fp-act"><button class="btn sm ghost" type="button" id="rr-reset">Reset filters</button></div></form><div class="activef" id="rr-act"></div><p class="count" id="rr-count"></p><div class="rgrid3" id="rr-g"></div><div id="rr-p"></div>`
      const F = [['q', 'rr-q'], ['sector', 'rr-sector'], ['market', 'rr-market'], ['cat', 'rr-cat'], ['date', 'rr-date'], ['access', 'rr-access']]
      const L = { q: v => '“' + v + '”', sector: v => D.sectors.find(s => s.id === v)?.name, market: v => MKT[v], cat: v => v, date: v => 'Last ' + v + ' days', access: v => v }
      const draw = () => {
        const now = Date.now()
        const a = all.filter(r => (!st.q || (r.title + ' ' + (r.subject || '') + ' ' + (r.sym || '')).toLowerCase().includes(st.q.toLowerCase())) && (!st.sector || r.sector === st.sector || (st.sector === 'ai' && r.sym && D.by[r.sym]?.cls?.[2])) && (!st.market || r.market === st.market) && (!st.cat || r.cat === st.cat) && (!st.date || (now - Date.parse(r.date)) / 864e5 <= +st.date) && (!st.access || (r.access || 'Free') === st.access))
        $('rr-count').textContent = `${a.length} of ${all.length} reports`
        $('rr-act').innerHTML = F.filter(([k]) => st[k]).map(([k]) => `<button type="button" class="fchip" data-k="${k}">${esc(L[k](st[k]))} <span aria-hidden="true">×</span><span class="sr">Remove filter</span></button>`).join('')
        $('rr-act').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { st[b.dataset.k] = ''; st.page = 1; sync(); draw() })
        const per = 12, pg = Math.min(st.page, Math.max(1, Math.ceil(a.length / per)))
        $('rr-g').innerHTML = a.length ? a.slice((pg - 1) * per, pg * per).map(r => reportCard(r, D)).join('') : empty(st.access === 'Premium' ? 'No premium reports have been published yet.' : 'No reports match these filters.', st.access === 'Premium' ? 'Premium research is planned. Everything published today is free.' : 'Try removing a filter.', '<button class="btn sm" type="button" id="rr-reset2">Reset filters</button>') + (st.access === 'Premium' ? `<div class="sub-h2" style="grid-column:1/-1">Free reports you can read now</div>${D.reports.filter(r => r.access === 'Free').slice(0, 3).map(r => reportCard(r, D)).join('')}` : '')
        $('rr-reset2') && ($('rr-reset2').onclick = reset)
        pager(a.length, pg, per, p => { st.page = p; draw(); $('rr-count').scrollIntoView() }, $('rr-p'))
      }
      const sync = () => F.forEach(([k, id]) => $(id).value = st[k])
      const reset = () => { Object.assign(st, { q: '', sector: '', market: '', cat: '', date: '', access: '', page: 1 }); sync(); draw() }
      F.forEach(([k, id]) => $(id).addEventListener(k === 'q' ? 'input' : 'change', e => { st[k] = e.target.value; st.page = 1; draw() }))
      $('rr-reset').onclick = reset; draw()
    }, 'Reports')
  }
  function rFinancial(host) {
    host.innerHTML = head('Financial analysis', 'Performance and risk measured from prices for every covered company. Statement-based analysis (revenue, margins, cash flow) needs audited data that is not connected yet.') + '<div id="rfa">' + skel(6, 'big') + '</div>'
    withData($('rfa'), D => {
      const a = D.stocks.slice().sort((p, q) => (q.k.y1 ?? -1e9) - (p.k.y1 ?? -1e9))
      $('rfa').innerHTML = `<div class="callout">${tag('c')} <span>Annualised volatility, maximum drawdown and returns are calculated from end-of-day closes over the last 12 months. ${tag('n')} Revenue, earnings, margins and cash flow are planned for premium research.</span></div>
        <div class="tscroll tall"><table class="ftable"><thead><tr><th>Company</th><th class="hm2">Sector</th><th class="r">1Y return</th><th class="r">YTD</th><th class="r hs">Volatility</th><th class="r hs">Max drawdown</th><th class="r hs">Return / volatility</th><th class="r hs">From 52w high</th></tr></thead><tbody>${a.map(x => `<tr><td><a class="co-l" href="${coHref(x.t)}">${mono(x.t)}<span><b>${esc(x.n)}</b><span>${short(x.t)} · ${esc(x.m)}</span></span></a></td><td class="hm2">${esc(SECT[x.cls?.[0]]?.name || '')}</td><td class="r num">${pct(x.k.y1)}</td><td class="r num">${pct(x.k.ytd)}</td><td class="r num hs">${x.k.vol.toFixed(1)}%</td><td class="r num hs down">${x.k.mdd.toFixed(1)}%</td><td class="r num hs">${x.k.y1 != null ? (x.k.y1 / x.k.vol).toFixed(2) : '–'}</td><td class="r num hs">${x.k.offHi.toFixed(1)}%</td></tr>`).join('')}</tbody></table></div><p class="src">${esc(srcLine(D))}</p>`
    }, 'Financial analysis')
  }
  function rValuation(host) {
    host.innerHTML = head('Valuation', 'How RiG Investors will value companies, and what is available today.') + `<div class="callout cw">${tag('n')} <span>No valuation figures are shown yet. Multiples such as P/E or EV/EBITDA need audited earnings, sales, book value and debt for each company, and a verified data source for them is not connected. We will not show estimated or scraped numbers.</span></div>
      <div class="grid3">${[['P/E and forward P/E', 'Price divided by trailing twelve-month earnings per share (and by consensus next-year EPS for forward P/E). Period and currency stated with every figure.'], ['Price-to-sales and price-to-book', 'Market capitalisation over trailing revenue, and over book equity from the latest balance sheet.'], ['EV/EBITDA', 'Enterprise value (market cap plus net debt) over trailing EBITDA; useful across different capital structures.'], ['Free-cash-flow yield', 'Trailing free cash flow (operating cash flow minus capex) over market capitalisation.'], ['Peer and history comparison', 'Each multiple compared with sector peers and with the company’s own 5-year range, only where data covers both.'], ['Discounted cash flow', 'Scenario-based DCF with every assumption (growth, margin, discount rate) published, labelled as analysis and opinion.']].map(([t, d]) => `<div class="card"><h3>${t}</h3><p>${d}</p><p class="status">${tag('n')}</p></div>`).join('')}</div>
      <div class="row-act"><a class="btn primary" href="${H('/get-started')}">Get notified when valuation launches</a><a class="btn" href="${H('/about/methodology')}">Read our methodology</a></div>
      <section aria-labelledby="rv-h"><div class="sec-h" style="margin-top:40px"><div><h2 id="rv-h">Research these companies today</h2><p class="sub">Verified end-of-day prices, performance, trend and risk are available now for every covered company. Shown: the strongest one-year performers in each market.</p></div><a href="${H('/research/companies')}">All companies →</a></div><div class="cgrid" id="rv-co"></div></section>`
    withData($('rv-co'), D => {
      const top = m => D.stocks.filter(x => x.m === m && x.k.y1 != null).sort((a, b) => b.k.y1 - a.k.y1).slice(0, m === 'US' ? 4 : 2)
      $('rv-co').innerHTML = [...top('US'), ...top('Sweden'), ...top('India')].map(companyCard).join('')
    }, 'Company data')
  }

  // ================= COMPANY PAGE =================
  function company(r) {
    const host = $('company-view'); host.innerHTML = skel(6, 'big')
    withData(host, D => {
      const x = D.by[r.sym]
      if (!x || !MKT[x.m]) { host.innerHTML = empty(`We don't cover “${r.sym}” yet.`, `Search the ${D.stocks.length} companies we cover, or browse <a href="${H('/research/companies')}">all companies</a>.`); return }
      recent.add(x.t)
      const k = x.k, sc = SECT[x.cls?.[0]], e = D.earn[x.t], peers = D.sectors.find(s => s.id === x.cls?.[0])?.list.filter(p => p.t !== x.t) || []
      document.querySelector('#company .crumb-last').textContent = x.n; document.title = `${x.n} (${short(x.t)}) · RiG Investors`
      const mentions = D.news.filter(n => n.tickers?.includes(x.t)).slice(0, 8)
      const rows = x.d.slice(-252)
      const na = (label, basis) => `<div class="kpi na"><span>${label}</span><b>${tag('n')}</b><em>${basis}</em></div>`
      const peerSet = [x, ...peers.slice().sort((a, b) => (b.k.y1 ?? 0) - (a.k.y1 ?? 0)).slice(0, 3)]
      const rebase = p => { const rr = p.d.slice(-252); const b = rr.find(z => z[1] != null)?.[1]; return rr.map(z => [z[0], z[1] != null && b ? z[1] / b * 100 : null]) }
      const tabs = [['overview', 'Overview'], ['financials', 'Financials'], ['valuation', 'Valuation'], ['growth', 'Growth'], ['competitors', 'Competitors'], ['risks', 'Risks'], ['research', 'Research']]
      host.innerHTML = `<header class="co-head"><div class="co-id">${mono(x.t, 'xl')}<div><h1>${esc(x.n)}</h1><p class="co-sub"><b>${short(x.t)}</b> · ${esc(EXCH(x.t))} · ${esc(sc?.name || '')} · ${esc(MKT[x.m])}${x.cls?.[2] ? ' · <span class="badge">AI value chain</span>' : ''}</p><p class="co-sub small">${esc(x.cls?.[1] || '')} · Website: not listed yet</p></div></div>
        <div class="co-act"><button class="btn sm" type="button" id="co-watch" aria-pressed="${watch.has(x.t)}">${watch.has(x.t) ? '★ On watchlist' : '☆ Add to watchlist'}</button><a class="btn sm" href="${H('/tools/compare')}" id="co-cmp">Compare</a><button class="btn sm" type="button" id="co-share">Share</button><a class="btn sm ghost" href="${H('/tools/chartogram/' + C.slug(x.t))}">Chart</a></div></header>
        <div class="kpis2"><div class="kpi main"><span>Share price · ${esc(x.cur)}</span><b class="num">${num(k.last)}</b><em>${pct(k.d1, 2)} (${k.chg >= 0 ? '+' : '−'}${num(Math.abs(k.chg))}) · close ${fdate(k.date)} ${tag('v')}</em></div>
          ${na('Market capitalisation', 'Needs shares outstanding')}${na('Revenue (TTM)', 'Needs financial statements')}${na('Revenue growth', 'Needs financial statements')}${na('Net earnings (TTM)', 'Needs financial statements')}${na('P/E ratio', 'Needs EPS')}${na('EPS (TTM)', 'Needs financial statements')}${na('Dividend yield', 'Needs dividend history')}</div>
        <div class="tabs sticky" role="tablist" id="co-tabs">${tabs.map(([id, l], i) => `<button role="tab" type="button" aria-selected="${i === 0}" aria-controls="cp-${id}" id="ct-${id}" data-t="${id}">${l}</button>`).join('')}</div>
        <div class="co-panels">
        <section role="tabpanel" id="cp-overview" aria-labelledby="ct-overview">
          <div class="co-grid"><div class="card">${lineChart({ series: [{ name: 'Close', color: k.y1 >= 0 ? '#26B879' : '#E56A72', rows: rows.map(z => [z[0], z[1]]) }, { name: '200-day average', color: '#78879B', dash: 1, rows: rows.map(z => [z[0], z[5]]) }], title: 'Share price, last 12 months', unit: x.cur, source: 'Google Finance end-of-day closes via the RiG Google Sheet. Last close ' + fdate(k.date) + '.' })}</div>
          <div class="card"><div class="ch"><h3>Price performance</h3>${tag('v')}</div><dl class="kv"><div><dt>1 week</dt><dd>${pct(k.w1)}</dd></div><div><dt>1 month</dt><dd>${pct(k.m1)}</dd></div><div><dt>3 months</dt><dd>${pct(k.m3)}</dd></div><div><dt>Year to date</dt><dd>${pct(k.ytd)}</dd></div><div><dt>1 year</dt><dd>${pct(k.y1)}</dd></div><div><dt>52-week range</dt><dd class="num">${num(k.lo)} – ${num(k.hi)}</dd></div><div><dt>Next report</dt><dd>${e ? fdate(e.date) + (e.est ? ' ' + tag('e') : '') : '–'}</dd></div><div><dt>Currency</dt><dd>${esc(x.cur)}</dd></div></dl></div></div>
          <div class="card"><div class="ch"><h3>Company fundamentals</h3></div><div class="fund"><div><h4>Facts ${tag('v')}</h4><dl class="kv"><div><dt>Sector</dt><dd>${esc(sc?.name || '–')}</dd></div><div><dt>Industry</dt><dd>${esc(x.cls?.[1] || '–')}</dd></div><div><dt>Exchange</dt><dd>${esc(EXCH(x.t))}</dd></div><div><dt>Country of listing</dt><dd>${esc(MKT[x.m])}</dd></div></dl></div>
            <div><h4>Analysis ${tag('a')}</h4><ul class="fundlist">${['Business model', 'Revenue segments', 'Growth drivers', 'Competitive position', 'Financial strengths', 'Financial weaknesses', 'Principal risks'].map(t => `<li><b>${t}</b><span>Not yet researched</span></li>`).join('')}</ul><p class="note">Written analysis will be published here, marked as opinion and kept apart from the facts.</p></div></div></div>
        </section>
        <section role="tabpanel" id="cp-financials" aria-labelledby="ct-financials" hidden><div class="callout cw">${tag('n')} <span>Financial statements are not connected yet. The charts below will show reported figures, with currency and reporting period, once a verified source is in place. No figures are estimated.</span></div><div class="grid3">${['Revenue history', 'Earnings history', 'Profit margins', 'Operating cash flow', 'Free cash flow'].map(t => `<div class="card na-chart"><h3>${t}</h3><div class="na-plot"><span>No verified data yet</span></div><p class="note">Quarterly and annual · reporting currency</p></div>`).join('')}</div></section>
        <section role="tabpanel" id="cp-valuation" aria-labelledby="ct-valuation" hidden><div class="tscroll"><table class="ftable"><thead><tr><th>Indicator</th><th>Value</th><th>Period and basis</th></tr></thead><tbody>${[['P/E', 'Trailing twelve months, price ÷ diluted EPS'], ['Forward P/E', 'Next fiscal year, price ÷ consensus EPS'], ['Price-to-sales', 'Market cap ÷ trailing revenue'], ['Price-to-book', 'Market cap ÷ latest book equity'], ['EV/EBITDA', '(Market cap + net debt) ÷ trailing EBITDA'], ['Free-cash-flow yield', 'Trailing FCF ÷ market cap']].map(([a, b]) => `<tr><td><b>${a}</b></td><td>${tag('n')}</td><td>${b}</td></tr>`).join('')}</tbody></table></div><p class="note">Historical and peer comparisons will be added only where data covers them. <a href="${H('/research/valuation')}">About our valuation approach →</a></p></section>
        <section role="tabpanel" id="cp-growth" aria-labelledby="ct-growth" hidden><div class="card"><div class="ch"><h3>Share-price growth</h3>${tag('c')}</div>${table(['Period', 'Change', 'Annualised volatility'], [['1 month', pct(k.m1), ''], ['3 months', pct(k.m3), ''], ['6 months', pct(k.m6), ''], ['1 year', pct(k.y1), k.vol.toFixed(1) + '%']])}</div><div class="card"><div class="ch"><h3>Revenue and EPS growth</h3>${tag('n')}</div><p class="note">Needs reported revenue and earnings history.</p></div></section>
        <section role="tabpanel" id="cp-competitors" aria-labelledby="ct-competitors" hidden>${peers.length ? `<div class="card">${lineChart({ series: peerSet.map((p, i) => ({ name: short(p.t), color: COLORS[i], rows: rebase(p) })), title: `${short(x.t)} against ${esc(sc?.name)} peers, last 12 months`, unit: 'Index, start = 100', source: 'Rebased end-of-day closes. Peers are covered companies in the same RiG sector.' })}</div><div class="tscroll"><table class="ftable"><thead><tr><th>Company</th><th class="r">Price</th><th class="r">1M</th><th class="r">1Y</th><th class="r hs">Volatility</th><th class="hs">Trend</th></tr></thead><tbody>${[x, ...peers].map(p => `<tr${p === x ? ' class="me"' : ''}><td><a class="co-l" href="${coHref(p.t)}">${mono(p.t)}<span><b>${esc(p.n)}</b><span>${short(p.t)} · ${esc(p.m)}</span></span></a></td><td class="r num">${num(p.k.last)} <small>${esc(p.cur)}</small></td><td class="r num">${pct(p.k.m1)}</td><td class="r num">${pct(p.k.y1)}</td><td class="r num hs">${p.k.vol.toFixed(1)}%</td><td class="hs"><span class="badge ${p.trend === 'Above' ? 'up' : 'down'}">${p.trend}</span></td></tr>`).join('')}</tbody></table></div>` : empty('No covered peers in this sector yet.', '')}</section>
        <section role="tabpanel" id="cp-risks" aria-labelledby="ct-risks" hidden><div class="card"><div class="ch"><h3>Market-based risk indicators</h3>${tag('c')}</div><ul class="risk"><li><b>Volatility (1 year)</b><span>${k.vol.toFixed(1)}% a year: ${k.vol > 45 ? 'high' : k.vol > 25 ? 'moderate' : 'low'} compared with typical large companies (15–30%).</span></li><li><b>Largest fall in a year</b><span>${k.mdd.toFixed(1)}% from a peak.</span></li><li><b>Distance from 52-week high</b><span>${k.offHi.toFixed(1)}%.</span></li><li><b>Trend</b><span>${x.trend === 'Above' ? 'Above' : 'Below'} its 200-day average.</span></li>${e && (Date.parse(e.date) - Date.now()) / 864e5 <= 21 ? `<li><b>Event risk</b><span>Quarterly report due ${fdate(e.date)}.</span></li>` : ''}${x.cur !== 'USD' ? `<li><b>Currency</b><span>Priced in ${esc(x.cur)}; returns in other currencies also depend on exchange rates.</span></li>` : ''}</ul><p class="note">Describes past price behaviour. Not an opinion on the company and not a forecast.</p></div><div class="card"><div class="ch"><h3>Principal business risks</h3>${tag('n')}</div><p>No analyst research has been published for ${esc(x.n)}. RiG Investors does not publish automated buy or sell opinions.</p></div></section>
        <section role="tabpanel" id="cp-research" aria-labelledby="ct-research" hidden><div class="card"><div class="ch"><h3>Headlines mentioning ${esc(x.n)}</h3>${tag('v')}</div>${mentions.length ? `<ul class="nlist">${mentions.map(n => `<li><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.title)} ↗</a><span>${esc(n.source)}${n.time ? ' · ' + new Date(n.time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''}</span></li>`).join('')}</ul>` : '<p class="note">No recent headlines in our feeds mention this company.</p>'}</div>
          <div class="card method-box"><h3>Methodology for this page</h3><dl class="kv"><div><dt>Financial data source</dt><dd>Google Finance end-of-day prices via the RiG Google Sheet</dd></div><div><dt>Reporting date</dt><dd>Prices to ${fdate(k.date)}</dd></div><div><dt>Research published</dt><dd>${fdate(D.asof)} · ${esc(C.DESK)}</dd></div><div><dt>Historical or estimated</dt><dd>All figures historical; the next report date is ${e?.est ? 'estimated' : 'as published'}</dd></div><div><dt>Limitations</dt><dd>No financial statements, valuation or analyst opinion yet; data can be delayed</dd></div></dl></div></section>
        </div><p class="src">${esc(srcLine(D))}</p>`
      const tb = $('co-tabs')
      const sel = id => { tb.querySelectorAll('[role=tab]').forEach(o => o.setAttribute('aria-selected', String(o.dataset.t === id))); host.querySelectorAll('[role=tabpanel]').forEach(p => p.hidden = p.id !== 'cp-' + id); drawCharts(host); const top = tb.getBoundingClientRect().top; if (top < 70) window.scrollBy(0, top - 80) }
      tb.onclick = ev => { const b = ev.target.closest('[data-t]'); if (b) sel(b.dataset.t) }
      tb.onkeydown = ev => { if (!/Arrow(Left|Right)/.test(ev.key)) return; const bs = [...tb.querySelectorAll('[role=tab]')]; const i = bs.findIndex(b => b.getAttribute('aria-selected') === 'true'); const n = bs[(i + (ev.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length]; n.focus(); sel(n.dataset.t) }
      $('co-watch').onclick = ev => { const on = watch.toggle(x.t); ev.target.setAttribute('aria-pressed', on); ev.target.textContent = on ? '★ On watchlist' : '☆ Add to watchlist' }
      $('co-cmp').addEventListener('click', () => sessionStorage.setItem('rig-cmp-add', x.t))
      $('co-share').onclick = async ev => { const url = location.href; try { if (navigator.share) await navigator.share({ title: x.n + ' · RiG Investors', url }); else { await navigator.clipboard.writeText(url); ev.target.textContent = 'Link copied' } } catch { ev.target.textContent = 'Copy the address bar' } }
      window.RIGF?.enhance(x, D, host)
    }, 'Company data')
  }

  // ================= MARKETS =================
  const REG = { us: ['US markets', 'US', ['SPX', 'NDX'], 'The S&P 500, the Nasdaq 100 and the US companies we cover.'], sweden: ['Swedish markets', 'Sweden', ['OMXS30', 'USDSEK', 'EURSEK'], 'The OMX Stockholm 30 index, the krona and the Swedish companies we cover.'], europe: ['European markets', 'Sweden', ['OMXS30', 'EURUSD', 'EURSEK'], 'Europe is covered through Sweden today. Other European exchanges and indices (DAX, CAC 40, FTSE 100, Euro Stoxx) are not connected yet.'], asia: ['Asian markets', 'India', ['NIFTY50'], 'Asia is covered through India today: the Nifty 50 and the Indian companies we cover. Japan, China, Hong Kong and Korea are not connected yet.'] }
  function markets(r) {
    const host = $('markets-view'); host.innerHTML = skel(6, 'big')
    withData(host, D => {
      if (r.view === 'overview') {
        const reg = [['us', 'United States', 'US', 'SPX'], ['europe', 'Europe', 'Sweden', 'OMXS30'], ['sweden', 'Sweden', 'Sweden', 'OMXS30'], ['asia', 'Asia', 'India', 'NIFTY50'], ['global', 'Global', null, null]]
        host.innerHTML = `${head('Markets', 'Indices, regions, sectors and the economic calendar. End-of-day data, clearly dated.')}
          ${sh('Major global indices', `<a href="${H('/markets/global')}">All global indices →</a>`)}<div class="mgrid">${IDX.slice(0, 8).map(([s, n]) => D.by[s] ? marketCard(D.by[s], n) : '').join('')}</div>
          ${sh('Regional markets')}<div class="rgrid5">${reg.map(([id, n, m, ix]) => { const list = m ? D.stocks.filter(x => x.m === m) : D.all.filter(x => !MKT[x.m]); const up = list.filter(x => x.k.d1 > 0).length; const I = ix && D.by[ix]; return `<a class="regcard" href="${H('/markets/' + id)}"><b>${n}</b>${I ? `<span class="num">${esc(I.n)} ${pct(I.k.d1, 2)}</span>` : `<span>${list.length} indices, currencies, metals and crypto</span>`}<span class="breadth"><i style="width:${list.length ? up / list.length * 100 : 0}%"></i></span><em>${up} of ${list.length} rose in the last session${id === 'europe' ? ' · Sweden only' : id === 'asia' ? ' · India only' : ''}</em></a>` }).join('')}</div>
          <div class="grid2">${'<div>' + sh('Sector performance', `<a href="${H('/research/sectors')}">Sector research →</a>`) + `<div class="card"><div class="ch"><label class="mini">Period <select id="mk-per"><option value="d1">1 day</option><option value="w1">1 week</option><option value="m1" selected>1 month</option><option value="y1">1 year</option></select></label></div><div id="mk-bars">${bars(D.sectors.filter(s => s.id !== 'ai'), 'm1')}</div></div></div>`}
          <div>${sh('Economic indicators', `<a href="${H('/markets/indicators')}">Details →</a>`)}<div class="card">${econ(D, 5)}</div></div></div>
          ${sh('Market news and commentary', `<a href="${H('/markets/news')}">All news →</a>`)}<div class="grid2"><ul class="nlist card">${D.news.filter(n => ['us', 'se', 'in', 'macro'].includes(n.feed)).slice(0, 6).map(n => `<li><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.title)} ↗</a><span>${esc(n.source)} · ${esc(n.label)}</span></li>`).join('')}</ul><div class="card">${D.articles.map(a => articleCard(a)).join('')}</div></div>
          ${sh('Detailed market tools')}<div class="linkgrid"><a href="${H('/markets/heatmap')}"><b>RSI heatmap</b><span>Daily vs weekly RSI for all ${D.all.length} instruments</span></a><a href="${H('/markets/calendar')}"><b>Earnings & central-bank calendar</b><span>Report dates and rate decisions</span></a><a href="${H('/research/screener')}"><b>Stock screener</b><span>Filter companies</span></a><a href="${H('/tools/chartogram')}"><b>Chartogram</b><span>Full charting</span></a></div>
          <p class="src">${esc(srcLine(D))} Coverage: ${D.stocks.length} companies and ${D.all.length - D.stocks.length} indices, currencies, metals and crypto (${D.all.length} instruments).</p>`
        $('mk-per').onchange = e => { $('mk-bars').innerHTML = bars(D.sectors.filter(s => s.id !== 'ai'), e.target.value) }
        return
      }
      if (r.view === 'global') {
        const g = D.all.filter(x => !MKT[x.m])
        host.innerHTML = `${head('Global indices', 'Equity indices, currencies, precious metals and crypto. End-of-day closes.')}<div class="mgrid">${g.map(x => marketCard(x, (IDX.find(i => i[0] === x.t) || [])[1])).join('')}</div><p class="src">${esc(srcLine(D))} Forex, crypto and indices have daily closes only. Gold is shown as spot (XAU/USD) and through the GLD ETF.</p>`
        return
      }
      if (r.view === 'indicators') {
        host.innerHTML = `${head('Economic indicators', 'Central-bank decisions are connected; macro data releases are not yet.')}<div class="grid2"><div class="card"><div class="ch"><h3>Central-bank calendar</h3>${tag('v')}</div>${econ(D, 12)}</div><div class="card"><div class="ch"><h3>Macro releases</h3>${tag('n')}</div><ul class="risk">${['Inflation (CPI, PCE)', 'Employment (payrolls, unemployment)', 'GDP growth', 'Purchasing managers’ indices', 'Retail sales'].map(t => `<li><b>${t}</b><span>Not connected yet</span></li>`).join('')}</ul><p class="note">These need an economic data source. Until then, see <a href="${H('/markets/news/banks')}">central-bank news</a> and the <a href="${H('/markets/calendar')}">calendar</a>.</p></div></div><p class="src">FOMC dates from federalreserve.gov; Riksbank dates from riksbank.se when available. ${esc(srcLine(D))}</p>`
        return
      }
      const [t, m, ix, lead] = REG[r.view]
      const list = D.stocks.filter(x => x.m === m)
      const st = { s: '', sort: 'd1' }
      host.innerHTML = `${head(t, lead)}<div class="mgrid">${ix.map(s => D.by[s] ? marketCard(D.by[s], (IDX.find(i => i[0] === s) || [])[1]) : '').join('')}</div>
        ${sh(`Companies (${list.length})`)}<div class="fbar"><label>Sector<select id="rg-s"><option value="">All sectors</option>${D.sectors.filter(s => list.some(x => s.id === 'ai' ? x.cls?.[2] : x.cls?.[0] === s.id)).map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><label>Sort<select id="rg-o"><option value="d1">1 day change</option><option value="m1">1 month change</option><option value="y1">1 year change</option><option value="n">Name</option></select></label></div><div id="rg-t"></div><p class="src">${esc(srcLine(D))}</p>`
      const draw = () => {
        const a = list.filter(x => !st.s || (st.s === 'ai' ? x.cls?.[2] : x.cls?.[0] === st.s)).sort((p, q) => st.sort === 'n' ? p.n.localeCompare(q.n) : (q.k[st.sort] ?? -1e9) - (p.k[st.sort] ?? -1e9))
        $('rg-t').innerHTML = a.length ? `<div class="tscroll"><table class="ftable"><thead><tr><th>Company</th><th class="hm2">Sector</th><th class="r">Price</th><th class="r">Change</th><th class="r">1D</th><th class="r hs">1M</th><th class="r hs">1Y</th></tr></thead><tbody>${a.map(x => `<tr><td><a class="co-l" href="${coHref(x.t)}">${mono(x.t)}<span><b>${esc(x.n)}</b><span>${short(x.t)}</span></span></a></td><td class="hm2">${esc(SECT[x.cls?.[0]]?.name || '')}</td><td class="r num">${num(x.k.last)} <small>${esc(x.cur)}</small></td><td class="r num">${x.k.chg >= 0 ? '+' : '−'}${num(Math.abs(x.k.chg))}</td><td class="r num">${pct(x.k.d1, 2)}</td><td class="r num hs">${pct(x.k.m1)}</td><td class="r num hs">${pct(x.k.y1)}</td></tr>`).join('')}</tbody></table></div>` : empty('No companies match.', '', '<button class="btn sm" type="button" id="rg-r">Reset filters</button>')
        $('rg-r') && ($('rg-r').onclick = () => { st.s = ''; $('rg-s').value = ''; draw() })
      }
      $('rg-s').onchange = e => { st.s = e.target.value; draw() }; $('rg-o').onchange = e => { st.sort = e.target.value; draw() }; draw()
    }, 'Market data')
  }
  function econ(D, n) {
    const next = D.cb.filter(c => c.date >= todayIso()).slice(0, n)
    return next.length ? `<ul class="elist">${next.map(c => `<li><b>${fdate(c.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</b><span>${esc(c.bank)} rate decision${c.proj ? ' · with economic projections' : ''}</span></li>`).join('')}</ul>` : empty('No upcoming decisions loaded.', 'The calendar refreshes daily.')
  }

  // ================= EDUCATION =================
  const PATH = [['Beginner', 'Start here: how markets work, investing basics and reading a chart.', ['mk', 'iv', 'ta']], ['Intermediate', 'Macro drivers and price-action trading.', ['mc', 'pa']], ['Advanced', 'A complete tested trading process and a specialist method.', ['rtt', 'tri']]]
  const TOPICS = { fundamentals: ['Investing fundamentals', ['mk', 'iv'], 'How markets work, compounding, diversification and valuation basics.'], macro: ['Macro and the economy', ['mc'], 'Interest rates, inflation, bonds, currencies and the business cycle.'], technical: ['Technical analysis', ['ta', 'pa'], 'Trend, structure, levels, patterns and indicators on real charts.'], strategies: ['Trading strategies', ['pa', 'rtt', 'tri'], 'Rule-based strategies, testing, risk management and specialist methods.'] }
  const prog = () => { try { return JSON.parse(localStorage.getItem('rig-academy:v1') || '{}').done || {} } catch { return {} } }
  function courseCard(c, i) {
    const items = c.modules.flatMap(m => m.items), les = items.filter(x => x.kind === 'lesson'), qz = items.filter(x => x.kind === 'quiz').length
    const done = les.filter(l => prog()[l.key]).length
    return `<a class="coursecard" href="${H('/education/courses/course/' + c.id)}"><div class="cc-top"><span class="cc-num">Course ${i + 1}</span><span class="badge lvl">${esc(c.level)}</span></div><h3>${esc(c.name)}</h3><p>${esc(c.tagline || c.description)}</p><dl><div><dt>Duration</dt><dd>${c.min < 60 ? c.min + ' min' : Math.round(c.min / 60 * 10) / 10 + ' h'}</dd></div><div><dt>Lessons</dt><dd>${les.length}</dd></div><div><dt>Quizzes</dt><dd>${qz}</dd></div></dl><div class="cc-f">${done ? `<span class="prog"><i style="width:${done / les.length * 100}%"></i></span><span>${done}/${les.length} lessons done</span>` : '<span class="badge acc-free">Free · open access</span>'}</div></a>`
  }
  function education(r) {
    const host = $('education-view'); host.innerHTML = skel(5, 'big')
    C.loadCourses().then(K => {
      const cs = K.courses, idx = id => cs.findIndex(c => c.id === id)
      if (r.view === 'topic') {
        const t = TOPICS[r.id]; if (!t) { host.innerHTML = empty('Topic not found.', `<a href="${H('/education')}">Back to the Learning Centre</a>`); return }
        document.querySelector('#education .crumb-last').textContent = t[0]
        const ls = t[1].flatMap(id => { const c = cs[idx(id)]; return c.modules.flatMap(m => m.items.filter(i => i.kind === 'lesson').map(i => ({ ...i, c, m }))) })
        host.innerHTML = `${head(esc(t[0]), esc(t[2]))}<div class="coursegrid">${t[1].map(id => courseCard(cs[idx(id)], idx(id))).join('')}</div>${sh('Lessons in this topic')}<ul class="lessonlist">${ls.map(l => `<li><a href="${H('/education/courses/' + l.key)}"><b>${esc(l.title)}</b><span>${esc(l.c.name)} · ${esc(l.m.title)} · ${l.min} min</span></a></li>`).join('')}</ul>`
        return
      }
      const totalL = cs.reduce((a, c) => a + c.modules.flatMap(m => m.items).filter(i => i.kind === 'lesson').length, 0)
      const doneL = cs.reduce((a, c) => a + c.modules.flatMap(m => m.items).filter(i => i.kind === 'lesson' && prog()[i.key]).length, 0)
      host.innerHTML = `<section class="ehero"><div><p class="eyebrow">Learning Centre</p><h1>Build your investment knowledge</h1><p class="lead">${esc(K.program.sub)}</p>${searchBoxPlain()}<div class="row-act"><a class="btn primary" href="${H('/education/courses' + (doneL ? '' : '/course/mk'))}">${doneL ? 'Continue learning' : 'Start course 1'}</a><a class="btn" href="${H('/education/glossary')}">Glossary</a></div></div>
        <div class="eprog card"><h2 class="side-h">Your progress</h2>${doneL ? `<b class="big num">${Math.round(doneL / totalL * 100)}%</b><span class="prog"><i style="width:${doneL / totalL * 100}%"></i></span><p class="note">${doneL} of ${totalL} lessons completed in this browser.</p>` : `<p class="note">Not started yet. Progress is saved in this browser as you complete lessons.</p>`}<dl class="kv"><div><dt>Courses</dt><dd>${cs.length}</dd></div><div><dt>Lessons</dt><dd>${totalL}</dd></div><div><dt>Certificates</dt><dd>One per course</dd></div><div><dt>Access</dt><dd>Free</dd></div></dl></div></section>
        <div id="ed-results" hidden></div>
        <div id="ed-main">${sh('Learning paths')}<div class="paths">${PATH.map(([lvl, d, ids]) => `<div class="pathcol"><div class="pc-h"><span class="badge lvl">${lvl}</span><p>${d}</p></div>${ids.map(id => { const c = cs[idx(id)]; return `<a class="pathitem" href="${H('/education/courses/course/' + id)}"><span class="cm-n">${idx(id) + 1}</span><span><b>${esc(c.name)}</b><span>${c.modules.flatMap(m => m.items).filter(i => i.kind === 'lesson').length} lessons</span></span></a>` }).join('')}</div>`).join('')}</div>
        ${sh('Featured courses')}<div class="coursegrid">${[0, 5, 4].map(i => courseCard(cs[i], i)).join('')}</div>
        ${sh('Course categories')}<div class="linkgrid">${Object.entries(TOPICS).map(([id, [n, ids, d]]) => `<a href="${H('/education/topic/' + id)}"><b>${n}</b><span>${d}</span><em>${ids.length} course${ids.length > 1 ? 's' : ''}</em></a>`).join('')}</div>
        ${sh('All courses', `<a href="${H('/education/courses')}">Open the Academy →</a>`)}<div class="coursegrid">${cs.map(courseCard).join('')}</div></div>`
      const q = $('ed-q'), res = $('ed-results'), main = $('ed-main')
      q.oninput = () => {
        const s = q.value.trim().toLowerCase(); if (!s) { res.hidden = true; main.hidden = false; return }
        const cm = cs.map((c, i) => [c, i]).filter(([c]) => (c.name + ' ' + c.tagline + ' ' + c.description + ' ' + c.skills.join(' ')).toLowerCase().includes(s))
        const lm = cs.flatMap(c => c.modules.flatMap(m => m.items.filter(i => i.kind === 'lesson' && i.title.toLowerCase().includes(s)).map(i => ({ ...i, c }))))
        res.hidden = false; main.hidden = true
        res.innerHTML = cm.length || lm.length ? `${cm.length ? sh(`Courses (${cm.length})`) + `<div class="coursegrid">${cm.map(([c, i]) => courseCard(c, i)).join('')}</div>` : ''}${lm.length ? sh(`Lessons (${lm.length})`) + `<ul class="lessonlist">${lm.slice(0, 30).map(l => `<li><a href="${H('/education/courses/' + l.key)}"><b>${esc(l.title)}</b><span>${esc(l.c.name)} · ${l.min} min</span></a></li>`).join('')}</ul>` : ''}` : empty(`Nothing matches “${q.value}”.`, 'Try a broader word such as “risk”, “trend” or “valuation”.', '<button class="btn sm" type="button" id="ed-clear">Clear search</button>')
        $('ed-clear') && ($('ed-clear').onclick = () => { q.value = ''; q.oninput() })
      }
    }).catch(() => { host.innerHTML = errorBox('Courses', 'ed-retry'); $('ed-retry').onclick = () => location.reload() })
  }
  const searchBoxPlain = () => `<div class="searchwrap"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13.5 13.5L18 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><input id="ed-q" type="search" placeholder="Search courses and lessons…" aria-label="Search courses and lessons"></div>`

  // ================= SUPPORT & RESISTANCE =================
  // Levels are the owner's sheet values (MarketScreener snapshots), shown exactly as data/levels.json carries them.
  function levels() {
    const host = $('levels-view'); if (!host) return
    host.innerHTML = skel(4, 'big')
    const SIG = { 'Buy call': 'buy', 'Sell call': 'sell', 'Buy and sell levels within 2%': 'both', 'Below support': 'below', 'Above resistance': 'above', 'Neutral': 'neutral' }
    const TERM = { short: 'Short term', mid: 'Mid term', long: 'Long term' }
    const p2 = v => v == null ? '–' : v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const pc = v => v == null ? '–' : (v * 100).toFixed(2) + '%'
    const badge = s => `<span class="lv-sig lv-${SIG[s] || 'neutral'}">${esc(s)}</span>`
    const go = force => Promise.all([rigJSON('data/levels.json', force), rigJSON('markets.json').catch(() => ({ stocks: [] }))]).then(([L, M]) => {
      const mk = Object.fromEntries((M.stocks || []).map(x => [x.t, x]))
      const tech = sym => {
        const x = mk[sym]; if (!x) return null
        const d = x.d?.filter(r => r[2] != null).at(-1), w = x.w?.filter(r => r[2] != null).at(-1)
        return { rd: d?.[2], rw: w?.[2], vr: x.vr, day: x.d?.at(-1)?.[0] }
      }
      const all = L.groups.flatMap(g => g.stocks.map(s => ({ ...s, g })))
      const calls = all.flatMap(s => Object.entries(s.terms).filter(([, t]) => ['Buy call', 'Sell call', 'Buy and sell levels within 2%'].includes(t.signal)).map(([k, t]) => ({ s, k, t })))
      const newest = all.map(s => s.retrieved).sort().at(-1)
      const bar = t => {
        if (t.support == null || t.resistance == null || t.price == null || t.resistance <= t.support) return ''
        const lo = Math.min(t.support, t.price), hi = Math.max(t.resistance, t.price), span = hi - lo || 1
        const x = v => ((v - lo) / span * 100).toFixed(1)
        return `<div class="lv-bar" aria-hidden="true"><i class="lv-z lv-zb" style="left:${x(t.support)}%;width:${(t.support * 0.02 / span * 100).toFixed(1)}%"></i><i class="lv-z lv-zs" style="left:${(x(t.resistance) - t.resistance * 0.02 / span * 100).toFixed(1)}%;width:${(t.resistance * 0.02 / span * 100).toFixed(1)}%"></i><i class="lv-tk" style="left:${x(t.support)}%"></i><i class="lv-tk" style="left:${x(t.resistance)}%"></i><b style="left:${x(t.price)}%"></b></div>`
      }
      // 1-year daily close chart with the sheet levels drawn on it (exact values, labelled on the right)
      const miniChart = s => {
        const x = mk[s.sym], rows = (x?.d || []).filter(r => r[1] != null).slice(-252)
        const W = 340, Hh = 210, L = 4, R = 106, T = 8, B = 20, pw = W - L - R, ph = Hh - T - B
        const lv = []
        for (const k of ['short', 'mid', 'long']) { const t = s.terms[k]; if (t.support != null) lv.push({ k, v: t.support, buy: true }); if (t.resistance != null) lv.push({ k, v: t.resistance, buy: false }) }
        const vals = [...rows.map(r => r[1]), ...lv.map(l => l.v), ...(s.price != null ? [s.price] : [])]
        if (!vals.length) return ''
        let lo = Math.min(...vals), hi = Math.max(...vals); const pad = (hi - lo) * 0.06 || hi * 0.02; lo -= pad; hi += pad
        const Y = v => T + (hi - v) / (hi - lo) * ph, X = i => L + (rows.length > 1 ? i / (rows.length - 1) : 1) * pw
        const dash = { short: '', mid: '5 3', long: '1.5 3' }, TL = { short: 'Short', mid: 'Mid', long: 'Long' }
        // merge identical levels (e.g. short and mid support the same), then spread labels so they don't overlap
        const merged = []
        for (const l of lv) { const m = merged.find(o => o.v === l.v && o.buy === l.buy); if (m) m.ks.push(l.k); else merged.push({ ...l, ks: [l.k] }) }
        merged.sort((a, b) => Y(a.v) - Y(b.v)); let last = -99
        for (const m of merged) { m.ly = Math.max(Y(m.v) + 3.5, last + 12); last = m.ly }
        const over = merged.at(-1) ? merged.at(-1).ly - (Hh - B + 2) : 0
        if (over > 0) { let nxt = Hh - B + 2; for (let i = merged.length - 1; i >= 0; i--) { merged[i].ly = Math.min(merged[i].ly, nxt); nxt = merged[i].ly - 12 } }
        const zones = lv.map(l => { const y1 = Y(l.buy ? l.v * 1.02 : l.v), y2 = Y(l.buy ? l.v : l.v * 0.98); return `<rect x="${L}" y="${Math.min(y1, y2).toFixed(1)}" width="${pw}" height="${Math.abs(y2 - y1).toFixed(1)}" fill="${l.buy ? '#22a05a' : '#d64030'}" opacity=".08"/>` }).join('')
        const lines = lv.map(l => `<line x1="${L}" x2="${L + pw}" y1="${Y(l.v).toFixed(1)}" y2="${Y(l.v).toFixed(1)}" stroke="${l.buy ? '#22a05a' : '#d64030'}" stroke-width="${l.k === 'short' ? 1.4 : 1}" ${dash[l.k] ? `stroke-dasharray="${dash[l.k]}"` : ''}/>`).join('')
        const labels = merged.map(m => `<line x1="${L + pw}" x2="${L + pw + 4}" y1="${Y(m.v).toFixed(1)}" y2="${(m.ly - 3.5).toFixed(1)}" stroke="${m.buy ? '#22a05a' : '#d64030'}" stroke-width=".8"/><text x="${L + pw + 6}" y="${m.ly.toFixed(1)}" fill="${m.buy ? '#22a05a' : '#d64030'}">${m.ks.length === 3 ? 'All' : m.ks.map(k => TL[k]).join('+')} ${m.buy ? 'S' : 'R'} ${p2(m.v)}</text>`).join('')
        const path = rows.length > 1 ? `<path d="${rows.map((r, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(r[1]).toFixed(1)).join('')}" fill="none" stroke="currentColor" stroke-width="1.3"/>` : ''
        const lastP = rows.length ? rows.at(-1)[1] : s.price
        const dot = rows.length ? `<circle cx="${X(rows.length - 1).toFixed(1)}" cy="${Y(lastP).toFixed(1)}" r="3" fill="currentColor"/>` : ''
        const ax = rows.length ? `<text x="${L}" y="${Hh - 5}" class="ax">${fdate(rows[0][0], { month: 'short', year: 'numeric' })}</text><text x="${L + pw}" y="${Hh - 5}" class="ax" text-anchor="end">${fdate(rows.at(-1)[0], { day: 'numeric', month: 'short' })} · close ${p2(lastP)}</text>` : `<text x="${L + pw / 2}" y="${T + ph / 2}" class="ax" text-anchor="middle">Price history not loaded yet: levels only</text>`
        return `<a class="lv-chart" href="chartogram/index.html#s=${encodeURIComponent(s.sym)}&lv=1" aria-label="Open the full-screen chart of ${esc(s.name)} with these levels"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${esc(s.name)}: one-year daily closes with support and resistance levels">${zones}${lines}${path}${dot}${labels}${ax}</svg><span class="lv-open">Open full-screen chart ↗</span></a>`
      }
      const rsiCls = v => v == null ? '' : v < 30 ? ' lo' : v > 70 ? ' hi' : ''
      const card = s => {
        const k = tech(s.sym), chart = 'chartogram/index.html#s=' + encodeURIComponent(s.sym) + '&lv=1', co = mk[s.sym] ? `<a href="${coHref(s.sym)}">Company page</a> · ` : ''
        return `<article class="lv-card" id="lv-c-${C.slug(s.sym)}" data-sig="${Object.values(s.terms).map(t => SIG[t.signal]).join(' ')}">
<header><div><h3>${esc(s.name)}</h3><span class="lv-tk-n">${esc(s.ticker)}</span></div><div class="lv-px"><b>${p2(s.price)}</b><small>latest price</small></div></header>
${miniChart(s)}<div class="lv-terms">${Object.entries(s.terms).map(([key, t]) => `<div class="lv-term"><div class="lv-th"><span>${TERM[key]}</span>${badge(t.signal)}</div>${bar(t)}<dl><div><dt>Support</dt><dd>${p2(t.support)}</dd></div><div><dt>Resistance</dt><dd>${p2(t.resistance)}</dd></div><div><dt>To support</dt><dd>${pc(t.supportToPrice)}</dd></div><div><dt>To resistance</dt><dd>${pc(t.toResistance)}</dd></div><div><dt>Trend</dt><dd>${esc(t.trend || '–')}</dd></div></dl></div>`).join('')}</div>
<div class="lv-tech"><span>RSI daily <b class="${rsiCls(k?.rd)}">${k?.rd != null ? k.rd.toFixed(1) : '–'}</b></span><span>RSI weekly <b class="${rsiCls(k?.rw)}">${k?.rw != null ? k.rw.toFixed(1) : '–'}</b></span><span>Volume vs 20-day avg <b>${k?.vr != null ? k.vr.toFixed(2) + '×' : '–'}</b></span></div>
<footer><span>Levels ${esc(s.retrieved)}${s.levelSource ? ' · ' + esc(s.levelSource) : ''}</span><span>${co}<a href="${chart}">Full-screen chart ↗</a></span></footer></article>`
      }
      const groupHtml = g => `<section class="lv-group" id="lv-${g.id}">${sh(esc(g.name) + ` <small>(${g.stocks.length})</small>`)}<div class="lv-grid">${g.stocks.map(card).join('')}</div>${g.notes.length ? `<ul class="note lv-notes">${g.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</section>`
      host.innerHTML = `${head('Support & resistance', 'Short, mid and long-term support and resistance for Swedish banks and the S&amp;P 500 top 20, with a buy call within 2% above support and a sell call within 2% below resistance.')}
<div class="lv-sum card"><h2>Calls now <small>(${calls.length})</small></h2>${calls.length ? `<ul class="lv-calls">${calls.map(c => `<li>${badge(c.t.signal)} <a href="#lv-c-${C.slug(c.s.sym)}">${esc(c.s.name)}</a> <span class="note">${TERM[c.k]}: price ${p2(c.t.price)}, support ${p2(c.t.support)}, resistance ${p2(c.t.resistance)}</span></li>`).join('')}</ul>` : '<p class="note">No stock is within 2% of a level right now.</p>'}</div>
<div class="lv-bar-f" role="group" aria-label="Show"><button type="button" class="chip on" data-f="all" aria-pressed="true">All</button><button type="button" class="chip" data-f="buy" aria-pressed="false">Buy calls</button><button type="button" class="chip" data-f="sell" aria-pressed="false">Sell calls</button><button type="button" class="chip" data-f="cross" aria-pressed="false">Crossed a level</button></div>
${L.groups.map(groupHtml).join('')}
<div class="card lv-how"><h3>How to read this</h3><ul><li><b>Support and resistance</b> per term are copied exactly from the owner's sheet, where they are MarketScreener snapshots, refreshed weekly (newest: ${esc(newest || '–')}). Nordea is converted from EUR levels, and Arion and Lea use Yahoo low/high ranges; see the notes under each list.</li><li><b>To support</b> = (support − price) ÷ support and <b>To resistance</b> = (resistance − price) ÷ resistance, as in the sheet.</li><li><b>Buy call</b>: price at or above support and within 2% of it. <b>Sell call</b>: price at or below resistance and within 2% of it. <b>Crossed</b>: price below support or above resistance. On the bar, the green and red areas are those 2% zones and the dot is the price.</li><li><b>RSI</b> (14) daily and weekly and <b>volume</b> (latest day ÷ 20-day average) come from our daily price history${Object.keys(mk).length ? '' : ' (not loaded)'}; a dash means the stock has no history with us yet.</li></ul><p class="note">For your own research, not investment advice. Levels are third-party estimates and can be wrong or out of date. Data file updated ${esc(fdate(L.asof.slice(0, 10)))}.</p></div>`
      host.querySelectorAll('.lv-bar-f .chip').forEach(b => b.onclick = () => {
        host.querySelectorAll('.lv-bar-f .chip').forEach(o => { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', o === b) })
        const f = b.dataset.f
        host.querySelectorAll('.lv-card').forEach(c => { const s = c.dataset.sig.split(' '); c.hidden = f === 'all' ? false : f === 'buy' ? !s.some(v => v === 'buy' || v === 'both') : f === 'sell' ? !s.some(v => v === 'sell' || v === 'both') : !s.some(v => v === 'below' || v === 'above') })
        host.querySelectorAll('.lv-group').forEach(gr => gr.hidden = ![...gr.querySelectorAll('.lv-card')].some(c => !c.hidden))
      })
      host.querySelectorAll('.lv-calls a').forEach(a => a.onclick = e => { e.preventDefault(); const c = $(a.getAttribute('href').slice(1)); if (c) { c.hidden = false; c.closest('.lv-group').hidden = false } c?.scrollIntoView({ behavior: 'smooth', block: 'start' }) })
    }).catch(err => { console.error(err); host.innerHTML = errorBox('Support and resistance levels', 'lv-retry'); $('lv-retry').onclick = () => { host.innerHTML = skel(4, 'big'); go(true) } })
    go()
  }

  // ================= STOCK COMPARISON =================
  function compare() {
    const host = $('compare-view'); host.innerHTML = skel(5, 'big')
    withData(host, D => {
      let sel = C.store.get('rig-compare', ['NVDA', 'AMD'])
      const add = sessionStorage.getItem('rig-cmp-add'); if (add) { sessionStorage.removeItem('rig-cmp-add'); if (!sel.includes(add)) sel = [add, ...sel].slice(0, 4) }
      sel = sel.filter(s => D.by[s]); let per = 252
      host.innerHTML = `${head('Stock comparison', 'Compare up to four companies side by side: rebased price performance and key figures.')}<div class="cmp-bar"><div id="cmp-chips" class="chips"></div><div class="searchwrap sm" id="cmp-sw"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13.5 13.5L18 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><input id="cmp-q" type="search" placeholder="Add a company…" aria-label="Add a company to compare"></div><label class="mini">Period <select id="cmp-per"><option value="21">1 month</option><option value="63">3 months</option><option value="126">6 months</option><option value="252" selected>1 year</option></select></label></div><div id="cmp-out"></div>`
      const q = $('cmp-q'); const ac = attachSearch(q)
      // override navigation: picking a suggestion adds the company
      q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.stopImmediatePropagation(); e.preventDefault(); const h = ac.find(q.value)[0]; if (h && h.h.includes('/company/')) pick(decodeURIComponent(h.h.split('/').pop()).replace(/_/g, '.')) } }, true)
      $('cmp-sw').addEventListener('click', e => { const a = e.target.closest('.suggest a'); if (a && a.getAttribute('href').includes('/company/')) { e.preventDefault(); e.stopPropagation(); pick(decodeURIComponent(a.getAttribute('href').split('/').pop()).replace(/_/g, '.')) } }, true)
      const pick = s => { if (!sel.includes(s)) sel = [...sel, s].slice(-4); q.value = ''; q.dispatchEvent(new Event('input')); draw() }
      $('cmp-per').onchange = e => { per = +e.target.value; draw() }
      const draw = () => {
        C.store.set('rig-compare', sel)
        $('cmp-chips').innerHTML = sel.map((s, i) => `<span class="chip on" style="--c:${COLORS[i]}"><i></i>${esc(short(s))}<button type="button" data-rm="${s}" aria-label="Remove ${esc(s)}">×</button></span>`).join('') || '<span class="note">Add companies to compare.</span>'
        $('cmp-chips').querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { sel = sel.filter(x => x !== b.dataset.rm); draw() })
        if (!sel.length) { $('cmp-out').innerHTML = empty('Nothing to compare yet.', 'Search for a company above to add it.'); return }
        const xs = sel.map(s => D.by[s]); const dates = xs[0].d.slice(-per).map(r => r[0])
        const series = xs.map((x, i) => { const m = new Map(x.d.map(r => [r[0], r[1]])); const base = dates.map(d => m.get(d)).find(v => v != null); return { name: short(x.t), color: COLORS[i], rows: dates.map(d => [d, m.get(d) != null && base ? m.get(d) / base * 100 : null]) } })
        const row = (l, f) => `<tr><th>${l}</th>${xs.map(f).map(v => `<td class="r num">${v}</td>`).join('')}</tr>`
        $('cmp-out').innerHTML = `<div class="card">${lineChart({ series, title: 'Relative price performance', unit: 'Index, start = 100', source: 'Rebased end-of-day closes in each company’s own currency. ' + srcLine(D) })}</div>
          <div class="tscroll"><table class="ftable cmp"><thead><tr><th></th>${xs.map((x, i) => `<th class="r"><a href="${coHref(x.t)}" style="color:${COLORS[i]}">${esc(x.n)}</a></th>`).join('')}</tr></thead><tbody>
          ${row('Exchange', x => esc(EXCH(x.t)))}${row('Sector', x => esc(SECT[x.cls?.[0]]?.name || ''))}${row('Price', x => num(x.k.last) + ' ' + esc(x.cur))}${row('1 day', x => pct(x.k.d1, 2))}${row('1 month', x => pct(x.k.m1))}${row('3 months', x => pct(x.k.m3))}${row('1 year', x => pct(x.k.y1))}${row('Volatility (1Y)', x => x.k.vol.toFixed(1) + '%')}${row('Max drawdown (1Y)', x => x.k.mdd.toFixed(1) + '%')}${row('RSI 14', x => x.k.rsi?.toFixed(0))}${row('Trend', x => x.trend + ' 200-day')}${row('Market cap · P/E', () => tag('n'))}</tbody></table></div>`
        drawCharts($('cmp-out'))
      }
      draw()
    }, 'Comparison data')
  }

  // ================= JOURNAL =================
  function journal(r) {
    const host = $('journal-view'); host.innerHTML = skel(5, 'big')
    Promise.all([load(), C.loadCourses().catch(() => null)]).then(([D]) => {
      const ext = D.news.filter(n => ['us', 'se', 'in', 'macro', 'earn'].includes(n.feed)).slice(0, 8)
      const all = [...D.articles, ...lessons()]
      if (r.view === 'article') {
        const a = D.articles.find(z => z.slug === r.id)
        if (!a) { host.innerHTML = empty('Article not found.', `<a href="${H('/journal')}">Back to the Journal</a>`); return }
        document.querySelector('#journal .crumb-last').textContent = a.title; document.title = a.title + ' · RiG Investors'
        const rel = D.articles.filter(z => z !== a)
        host.innerHTML = `<article class="article"><header><span class="badge cat-commentary">${esc(a.cat)}</span><h1>${esc(a.title)}</h1><p class="a-meta">${fdate(a.date, { day: 'numeric', month: 'long', year: 'numeric' })} · ${a.min} min read · ${esc(a.author)}</p><p class="lead">${esc(a.summary)}</p></header><div class="a-body">${a.body()}</div><footer class="a-foot"><p class="note">Generated automatically from verified end-of-day data. It describes past market moves and is not investment advice.</p></footer></article>
          ${sh('Related articles')}<div class="agrid">${rel.map(z => articleCard(z)).join('')}${lessons().filter(l => /risk|trend|market|earn/i.test(l.title)).slice(0, 1).map(z => articleCard(z)).join('')}</div>`
        return
      }
      const cat = r.view === 'commentary' ? 'commentary' : r.view === 'education' ? 'education' : ''
      host.innerHTML = `${head('Journal', 'Market commentary from the RiG data desk and educational articles from the Academy, clearly labelled.')}
        <div class="jtabs tabs" role="tablist"><a href="${H('/journal')}" role="tab" aria-selected="${!cat}">Latest articles</a><a href="${H('/journal/commentary')}" role="tab" aria-selected="${cat === 'commentary'}">Market commentary</a><a href="${H('/journal/education')}" role="tab" aria-selected="${cat === 'education'}">Educational articles</a></div>
        <div class="j-layout"><div><div class="searchwrap sm"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13.5 13.5L18 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><input id="j-q" type="search" placeholder="Search articles…" aria-label="Search articles"></div>
          <div id="j-feat"></div><p class="count" id="j-count"></p><div class="agrid" id="j-list"></div><div id="j-p"></div></div>
          <aside><div class="side-card"><h2 class="side-h">From the news</h2><p class="side-note">External articles from other publishers</p><ul class="nlist">${ext.map(n => `<li><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(n.title)} ↗</a><span>${esc(n.source)}</span></li>`).join('')}</ul><a href="${H('/markets/news')}">All market news →</a></div></aside></div>`
      let page = 1
      const draw = () => {
        const s = $('j-q').value.trim().toLowerCase()
        let a = all.filter(x => (!cat || x.kind === cat) && (!s || (x.title + ' ' + x.summary).toLowerCase().includes(s)))
        const feat = !s && cat !== 'education' ? D.articles[0] : null
        $('j-feat').innerHTML = feat ? articleCard(feat, true) : ''
        if (feat) a = a.filter(x => x !== feat)
        $('j-count').textContent = `${a.length} article${a.length === 1 ? '' : 's'}`
        const per = 12, pg = Math.min(page, Math.max(1, Math.ceil(a.length / per)))
        $('j-list').innerHTML = a.length ? a.slice((pg - 1) * per, pg * per).map(x => articleCard(x)).join('') : empty(`No articles match “${$('j-q').value}”.`, 'Try another word.', '<button class="btn sm" type="button" id="j-clear">Clear search</button>')
        $('j-clear') && ($('j-clear').onclick = () => { $('j-q').value = ''; draw() })
        pager(a.length, pg, per, p => { page = p; draw(); $('j-count').scrollIntoView() }, $('j-p'))
      }
      $('j-q').oninput = () => { page = 1; draw() }; draw()
    }).catch(() => { host.innerHTML = errorBox('Journal', 'j-retry'); $('j-retry').onclick = () => journal(r) })
  }

  // ================= ABOUT & LEGAL =================
  function aboutx(r) {
    const host = $('aboutx-view')
    if (r.view === 'methodology') host.innerHTML = head('Research methodology', 'How we evaluate companies, the metrics we use and the limits of our research.') + `<div class="prose">${$('tpl-method').innerHTML}</div>`
    if (r.view === 'data-sources') host.innerHTML = head('Data sources', 'Where every number on RiG Investors comes from, how often it updates and how delayed it is.') + table(['Data', 'Source', 'Update', 'Delay / basis', 'Coverage'], [['Share prices (end of day)', 'Google Finance via the RiG Google Sheet', 'Weekdays, early morning Stockholm', 'Previous close', '69 companies + 12 indices, FX, metals, crypto'], ['Intraday prices', 'Google Finance via the Google Sheet', 'Every 30 seconds while open', 'Up to 20 minutes', 'Same instruments'], ['Gold spot', 'gold-api.com via the Google Sheet', 'Continuous', 'Near real-time', 'XAU/USD'], ['Report dates', 'stockanalysis.com via the Google Sheet', 'Daily', 'As published; estimated when unconfirmed', '116 companies'], ['Central-bank dates', 'federalreserve.gov, riksbank.se', 'Daily', 'Official schedules', 'Fed, Riksbank'], ['Headlines', 'Google News RSS, Federal Reserve, Riksbank, RBI feeds', 'Every few minutes', 'As published', 'USA, Sweden, India'], ['Sector classification', 'RiG Investors', 'When coverage changes', '—', 'All covered companies'], ['Financial statements, valuation', 'Not connected', '—', '—', '—']]) + '<p class="note">Indicators such as returns, volatility, drawdown, RSI and moving averages are calculated by RiG Investors from these prices.</p>'
    if (r.view === 'contact') host.innerHTML = head('Contact', 'Questions, corrections or feedback.') + `<div class="prose"><p>RiG Investors does not publish a contact email yet. To reach us, use the message field on the <a href="${H('/get-started')}">Get started</a> form; we read every message.</p><p>If you have found an error in our data, please include the company, the figure and where you saw it, so we can check it against the source.</p></div>`
  }
  function legal(r) {
    const host = $('legal-view')
    const draft = '<div class="callout cw"><span><b>Draft.</b> This page is a plain-language summary written by RiG Investors. It has not been reviewed by a lawyer and is not a final legal document.</span></div>'
    if (r.view === 'risk') host.innerHTML = head('Risk disclaimer', '') + `<div class="prose">${draft}<p>Everything on RiG Investors is for education and general information. It is not personal investment, legal or tax advice, and it does not take your circumstances into account.</p><p>Investing and trading involve risk. The value of investments can fall as well as rise, and you can lose some or all of the money you invest. Leveraged products can lose more than the initial deposit.</p><p>Past performance, backtests and calculated indicators describe the past. They do not predict or guarantee future results.</p><p>Market data can be delayed, incomplete or wrong. Check prices and figures with your broker or the original source before acting on them.</p></div>`
    if (r.view === 'privacy') host.innerHTML = head('Privacy policy', '') + `<div class="prose">${draft}<h2>What we collect</h2><p><b>Sign-up form:</b> the name, email address, country, experience level, interests, how you heard about us and any message you enter. These are stored so we can send updates. On claude.ai the entry is saved in the site's database, readable only by the site owner; on our own website it is stored on Cloudflare, readable only with the owner's key.</p><p><b>Trading journal, course progress, watchlist and theme:</b> saved in your browser (local storage), or in your Claude account when you use the site inside Claude. We do not receive them.</p><h2>What we don't do</h2><p>We do not sell personal data, show advertising or use tracking cookies. Fonts are loaded from Google Fonts, which receives your IP address when the page loads.</p><h2>Your choices</h2><p>To have your sign-up deleted, send a request through the message field on the Get started form. You can clear browser-stored data in your browser settings.</p></div>`
    if (r.view === 'terms') host.innerHTML = head('Terms and conditions', '') + `<div class="prose">${draft}<p>By using RiG Investors you agree to use it for personal, non-commercial education and research. Content is provided as is, without any warranty of accuracy or completeness. See the <a href="${H('/legal/risk')}">risk disclaimer</a>.</p><p>Course material, research text and design are owned by RiG Investors. Headlines link to their original publishers, who own them. Market data belongs to its providers.</p><p>We may change or remove features at any time. Premium features are planned and are not on sale; nothing on the site is charged today.</p></div>`
  }

  // ================= ROUTE HOOK =================
  document.addEventListener('rig:route', e => {
    const r = e.detail
    try {
      if (r.sec === 'home') home()
      else if (r.sec === 'research') research(r)
      else if (r.sec === 'company') company(r)
      else if (r.sec === 'markets') markets(r)
      else if (r.sec === 'education') education(r)
      else if (r.sec === 'compare') compare()
      else if (r.sec === 'levels') levels()
      else if (r.sec === 'journal') journal(r)
      else if (r.sec === 'aboutx') aboutx(r)
      else if (r.sec === 'legal') legal(r)
      if (r.notFound) { const n = $('notfound'); if (n) { n.hidden = false; n.querySelector('code').textContent = r.notFound } } else { const n = $('notfound'); if (n) n.hidden = true }
    } catch (err) { console.error(err) }
  })
})()
