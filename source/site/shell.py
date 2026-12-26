# Usage (from the site root): python source/site/shell.py source/site/base-sections.html index.html
# Assembles index.html: new header, pages and footer, reusing the working sections and scripts
# (RSI heatmap, calculator, glossary, sign-up, embedded apps) from the previous version.
import re, sys
src = open(sys.argv[1]).read()
out_path = sys.argv[2]

def section(id_):
    m = re.search(r'<section[^>]*id="%s"[^>]*>' % id_, src)
    start = m.start()
    # sections may contain nested tags; find the matching </section>
    depth, i = 0, start
    for mm in re.finditer(r'<section\b|</section>', src[start:]):
        depth += 1 if mm.group(0).startswith('<section') else -1
        if depth == 0:
            return src[start:start + mm.end()]
    raise SystemExit('no end for ' + id_)

def inner(sec):
    a = sec.index('>') + 1; b = sec.rindex('</section>')
    return sec[a:b]

scripts = re.findall(r'<script>\n\{.*?\n</script>|<script type="module">.*?</script>|<script>\n// ---------- Sign up.*?</script>', src, re.S)
calc_js = [s for s in scripts if "$('calc')" in s][0]
mk_js = [s for s in scripts if "markets.json" in s and 'f-mkt' in s][0]
hot_js = [s for s in scripts if 'claude?.hot' in s][0]
su_js = [s for s in scripts if 'Sign up' in s][0]
head = src[:src.index('</head>')]
head = re.sub(r'<link rel="stylesheet" href="ds/phase2.css">\n', '', head)
head = head.replace('<link rel="stylesheet" href="ds/phase1.css">', '<link rel="stylesheet" href="ds/phase1.css">\n<link rel="stylesheet" href="ds/phase2.css">\n<link rel="stylesheet" href="ds/phase3.css">')
# theme: dark by default (the brand palette), light if chosen
head = head.replace('document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")', 'document.documentElement.dataset.theme=t||"dark"')
# real paths on hosts that serve the site for every path (not inside claude.ai)
base = '<script>window.rigJSON=function(u,force){var c=window.__rj||(window.__rj={});if(force||!c[u]){c[u]=fetch(u,{cache:force?\'reload\':\'default\'}).then(function(r){if(!r.ok)throw new Error(u+\' \'+r.status);return r.json()});c[u].catch(function(){delete c[u]})}return c[u]};(function(){var h=location.hash.replace(/^#\\/?/,\'\'),p=location.pathname.replace(/index\\.html$/,\'\');if((p&&p!==\'/\'&&!/claude|anthropic/.test(location.hostname))||(h&&h!==\'home\'))document.documentElement.className+=\' deep\'})();window.RIG_PATHS=!/claude|anthropic/.test(location.hostname)&&location.protocol!=="file:"&&!/[?&]hashmode/.test(location.search);if(window.RIG_PATHS)document.write(\'<base href="/">\')</script>\n'
head = head.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + base, 1)

heatmap = inner(section('markets')).replace('<h2>Where <span id="mk-n">all</span> markets stand: daily vs weekly RSI</h2>', '<div class="crumbs-slot"></div><h1 class="ptitle">RSI heatmap: where <span id="mk-n">all</span> markets stand</h1>')
heatmap = heatmap.replace('<div class="wrap">', '<div class="wrap">', 1)
def frame(id_, new_id, title, note):
    s = section(id_)
    ifr = re.search(r'<iframe.*?</iframe>', s, re.S).group(0)
    return f'<section class="band frame" id="{new_id}"><div class="crumbs-slot fwrap"></div><div class="sechead"><h1>{title}</h1><p class="note">{note}</p></div>{ifr}</section>'
academy = frame('education', 'academy', 'Courses', 'Seven courses in order, with quizzes, grades and certificates. <a href="chartogram/edu.html" target="_blank">Open on its own page</a>')
news = frame('news', 'news', 'Market news &amp; calendar', 'Headlines for the USA, Sweden and India, quarterly report dates and central-bank decisions. <a href="chartogram/news.html" target="_blank">Open on its own page</a>')
tj = frame('journal', 'tradingjournal', 'Trading journal', 'Your private trading notebook: trades, daily pages, weekly reviews and statistics. <a href="chartogram/journal.html" target="_blank">Open on its own page</a>')
chart = frame('chartogram', 'chartogram', 'Chartogram', 'Charts, indicators, drawing tools, a scanner and live gold. <a href="chartogram/index.html" target="_blank">Open on its own page</a> for the most room.')
about = inner(section('about'))
signup = inner(section('signup')).replace('<div class="wrap">', '<div class="wrap"><div class="crumbs-slot"></div>', 1)
calc = inner(section('tools')).replace('<div class="wrap">', '<div class="wrap"><div class="crumbs-slot"></div>', 1).replace('<h2>Position size and risk-reward calculator</h2>', '<h1 class="ptitle">Calculators</h1><h2>Position size and risk-reward calculator</h2>')
gloss = inner(section('glossary')).replace('<div class="wrap">', '<div class="wrap"><div class="crumbs-slot"></div>', 1).replace('<h2>Glossary and formulas</h2>', '<h1 class="ptitle">Glossary and formulas</h1>')
login = inner(section('login')).replace('<div class="wrap narrow">', '<div class="wrap narrow"><div class="crumbs-slot"></div>', 1)
method = re.search(r'<div class="method">.*?</div>\n</div></div>', src, re.S).group(0)
method = method[:-len('</div></div>')]
P = open('source/site/pages.html').read()
compound = open('source/site/compound.html').read()
calc = calc.replace('</div>\n</div>\n</div>', '</div>\n</div>\n' + compound + '\n</div>', 1) if False else calc
calc = calc[:calc.rindex('</div>')] + compound + '</div>'

body = P.replace('%%HEATMAP%%', heatmap).replace('%%ACADEMY%%', academy).replace('%%NEWS%%', news).replace('%%TJ%%', tj).replace('%%CHART%%', chart).replace('%%ABOUT%%', about).replace('%%SIGNUP%%', signup).replace('%%CALC%%', calc).replace('%%GLOSS%%', gloss).replace('%%LOGIN%%', login).replace('%%METHOD%%', method)
html = head + '</head>\n<body>\n' + body + '\n' + calc_js + '\n' + mk_js + '\n' + hot_js + '\n' + su_js + '\n<script src="ds/sectors.js"></script>\n<script src="ds/core.js"></script>\n<script src="ds/pages.js"></script>\n<script src="ds/fund.js"></script>\n<script src="ds/site.js"></script>\n<script src="ds/calc2.js"></script>\n<script src="ds/router.js"></script>\n</body>\n</html>\n'
old_mk = "fetch('markets.json').then(r=>r.json()).then(j=>{D=j;$('mk-n').textContent=j.stocks.length;all()}).catch(()=>{$('mk-lead').textContent='Market data could not be loaded. Refresh the page to try again.'});"
new_mk = """const loadMk=()=>{$('mk-lead').textContent='Loading market data…';$('mk-kpis').innerHTML='<div class="skel"><i></i><i></i></div>';$('hm-empty').hidden=true;$('hm').style.gridTemplateColumns='';$('hm').innerHTML='<div class="skel big" role="status" aria-label="Loading the heatmap" style="grid-column:1/-1"><i></i><i></i><i></i><i></i><i></i><span class="sr">Loading…</span></div>';$('dt-title').textContent='Loading…';$('dt-sub').textContent='';rigJSON('markets.json',D===null&&window.__mkTried).then(j=>{if(!j||!Array.isArray(j.stocks)||!j.stocks.length)throw new Error('empty');D=j;$('mk-n').textContent=j.stocks.length;all()}).catch(()=>{window.__mkTried=true;D=null;$('mk-lead').textContent='Market data could not be loaded, so no RSI values are shown. This is a loading problem, not an empty result.';$('mk-kpis').innerHTML='';$('hm-empty').hidden=true;$('hm').style.gridTemplateColumns='';$('hm').innerHTML='<div class="err-st" role="alert" style="grid-column:1/-1"><b>Market data could not be loaded.</b><p>The daily RSI file (markets.json) did not arrive. Check your connection and try again.</p><button class="btn sm" type="button" id="mk-retry">Retry</button></div>';$('dt-title').textContent='No data';$('dt-sub').textContent='The chart appears once market data has loaded.';$('pc').innerHTML='';$('rc').innerHTML='';$('sc').innerHTML='';$('mk-retry').onclick=loadMk})};loadMk();"""
html = html.replace(old_mk, new_mk)
if '--abs' in sys.argv:  # Cloudflare build: absolute asset paths, so deep links never request /research/.../ds/*.js
    html = re.sub(r'(href|src)="(ds|chartogram)/', r'\1="/\2/', html)
open(out_path, 'w').write(html)
print('ok', len(html))
