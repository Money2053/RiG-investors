"""RiG Investors data pipeline: one command that refreshes every data file the website reads.

    python3 source/data-scripts/update_data.py [stage ...]

Stages (all by default):
  prices  Google Sheet (Google Finance) -> data/stocks.json (daily OHLCV) and markets.json (RSI/SMA/trend)
  quotes  Google Sheet Live tab          -> data/quotes.json (market cap, P/E, EPS, 52-week range, shares, beta)
  news    Google Sheet News/Earnings/Macro -> data/news.json (snapshot used when the live sheet is unreachable)
  sec     SEC EDGAR (US filings)         -> data/fundamentals/<SYM>.json
  esef    filings.xbrl.org (Swedish ESEF annual reports) -> data/fundamentals/<SYM>.json
  levels  owner's sheet, tabs Swedish Banks / US Top 20 Levels -> data/levels.json (MarketScreener levels, exact)

Safety rules:
  * A stage that fails, or returns data that looks broken, keeps the previous files untouched.
  * Every stage records its result, source and time in data/pipeline-status.json.
  * data/pipeline-config.json decides which companies get fundamentals: "pilot" (a few companies,
    for checking against the original filings) or "all".
Needs only the Python standard library and internet access; no API keys.
"""
import json, os, sys, shutil, tempfile, traceback, importlib.util, datetime as dt

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DATA = os.path.join(ROOT, 'data')
NOW = lambda: dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
sys.path.insert(0, HERE)
import sheet_fetch as SF  # noqa: E402


def load_module(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def read_json(path, default=None):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def write_json(path, obj, compact=True):
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':') if compact else None, indent=None if compact else 1, allow_nan=False)
    os.replace(tmp, path)


def config():
    c = read_json(os.path.join(DATA, 'pipeline-config.json'), {}) or {}
    stage = c.get('stage', 'pilot')
    pilot = c.get('pilot', {})
    def limit(market):
        return None if stage == 'all' else set(pilot.get(market, []))
    return stage, limit


def num(s):
    s = (s or '').replace(',', '').strip()
    if s in ('', '-', '#N/A') or s.startswith('#'):
        return None
    try:
        return float(s)
    except ValueError:
        return None


# ------------------------------------------------------------------ stages
PRICE_RANGES = {  # inputs of build_stocks.py, as documented there
    'data': ('Data', 'A1:EJ400'), 'top': ('Top 20', 'A4:Z24'), 'hist': ('Hist', 'A1:KN400'),
    'markets': ('Markets', 'A1:AH700'), 'ohlcv': ('HistOHLCV', 'A1:NT450'), 'gold': ('GoldLive', 'A1:B1'), 'live': ('Live', 'A1:S97'),
}


def stage_prices(tmp):
    paths = {}
    for key, (tab, rng) in PRICE_RANGES.items():
        vals = SF.values(tab, rng)
        if key in ('data', 'hist', 'ohlcv', 'markets') and SF.error_share(vals[2:]) > 0.05:
            raise RuntimeError(f'{tab} tab: more than 5% of cells are errors (Google may block historical data in exports); keeping the old files')
        paths[key] = os.path.join(tmp, key + '.json')
        write_json(paths[key], {'values': vals})
    bs = load_module('build_stocks')
    out = os.path.join(tmp, 'stocks.json')
    stocks, asof = bs.main(paths['data'], paths['top'], paths['hist'], out, paths['markets'], paths['ohlcv'], paths['gold'], paths['live'])
    old = read_json(os.path.join(DATA, 'stocks.json'), {'stocks': [], 'asof': ''})
    good = [s for s in stocks if len(s['rows']) >= 200]
    if len(good) < 0.9 * len(old['stocks']):
        raise RuntimeError(f'only {len(good)} instruments with 200+ sessions (previously {len(old["stocks"])}); keeping the old files')
    if asof < (old.get('asof') or ''):
        raise RuntimeError(f'new data ends {asof}, older than the current {old.get("asof")}; keeping the old files')
    shutil.copyfile(out, os.path.join(DATA, 'stocks.json'))
    load_module('build_markets').main(os.path.join(DATA, 'stocks.json'), os.path.join(ROOT, 'markets.json'))
    return f'{len(stocks)} instruments, data to {asof}'


QUOTE_FIELDS = ['price', 'closeyest', 'changepct', 'priceopen', 'high', 'low', 'volume', 'tradetime', 'datadelay', 'marketcap', 'pe', 'eps', 'high52', 'low52', 'shares', 'beta', 'currency']


def stage_quotes(tmp):
    vals = SF.values('Live', 'A1:S97')
    head = vals[0][2:]
    quotes = {}
    for r in vals[1:]:
        if not r or not r[0]:
            continue
        r = r + [''] * (19 - len(r))
        q = {}
        for k, cell in zip(head, r[2:]):
            if k not in QUOTE_FIELDS:
                continue
            q[k] = (cell or None) if k in ('tradetime', 'currency') else num(cell)
        if q.get('price') is None:
            continue
        # Google Finance's market cap and share count do not always agree (several share classes, stale
        # counts). Publish the market cap only when it matches price x shares within 5 %.
        if q.get('marketcap') and q.get('shares'):
            diff = q['marketcap'] / (q['price'] * q['shares']) - 1
            q['marketcapCheck'] = round(diff, 4)
            q['marketcapConsistent'] = abs(diff) <= 0.05
        elif q.get('marketcap'):
            q['marketcapConsistent'] = False
        quotes[r[0]] = q
    if len(quotes) < 40:
        raise RuntimeError(f'only {len(quotes)} quotes in the Live tab; keeping the old file')
    write_json(os.path.join(DATA, 'quotes.json'), {
        'asof': NOW(), 'source': 'Google Finance via the RiG Google Sheet (Live tab), GOOGLEFINANCE attributes; third-party data, up to 20 minutes delayed',
        'fields': {k: 'GOOGLEFINANCE("' + k + '")' for k in QUOTE_FIELDS}, 'quotes': quotes})
    return f'{len(quotes)} quotes'


def stage_news(tmp):
    paths = {}
    for key, (tab, rng) in {'news': ('News', 'A1:AV18'), 'earnings': ('Earnings', 'A1:E140'), 'macro': ('Macro', 'A1:F22')}.items():
        paths[key] = os.path.join(tmp, key + '.json')
        write_json(paths[key], {'values': SF.values(tab, rng)})
    out = os.path.join(tmp, 'news_out.json')
    load_module('build_news').main(paths['news'], paths['earnings'], paths['macro'], out)
    if not os.path.exists(out):
        raise RuntimeError('news builder wrote nothing')
    # Central-bank dates come from official pages (IMPORTXML). If this read found fewer complete dates than the
    # current snapshot (a page that has not loaded yet), keep the previous dates instead of losing them.
    def complete_dates(macro):
        return sum(1 for r in macro for i in (1, 4) if len(r) > i + 1 and r[i] and r[i + 1])
    new, old = read_json(out), read_json(os.path.join(DATA, 'news.json'), {}) or {}
    note = ''
    old_macro = (old.get('raw') or {}).get('macro') or []
    items = lambda g: sum(1 for r in (g or [])[2:] for c in r if c)
    old_news = (old.get('raw') or {}).get('news') or []
    if items(new['raw']['news']) < 0.5 * items(old_news):  # feeds not loaded (e.g. external data not allowed yet)
        new['raw']['news'] = old_news
        new['newsFrom'] = old.get('newsFrom') or old.get('asof')
        note += '; headlines kept from ' + str(new['newsFrom'])
    dated = lambda e: sum(1 for r in (e or [])[1:] if len(r) > 4 and r[4])
    old_earn = (old.get('raw') or {}).get('earnings') or []
    if dated(new['raw']['earnings']) < dated(old_earn):  # report-date formulas not loaded: keep the earlier dates
        new['raw']['earnings'] = old_earn
        new['earningsFrom'] = old.get('earningsFrom') or old.get('asof')
        note += '; report dates kept from ' + str(new['earningsFrom'])
    if complete_dates(new['raw']['macro']) < complete_dates(old_macro):
        new['raw']['macro'] = old_macro
        new['macroFrom'] = old.get('macroFrom') or old.get('asof')
        note += '; central-bank dates kept from ' + str(new['macroFrom'])
    write_json(os.path.join(DATA, 'news.json'), new)
    return 'news snapshot updated' + note


def stage_sec(tmp):
    _, limit = config()
    lim = limit('US')
    load_module('build_fundamentals').main(lim)
    idx = read_json(os.path.join(DATA, 'fundamentals', 'index.json'), {})
    ok = sum(1 for c in idx.get('companies', {}).values() if c.get('status') == 'ok')
    return f'{ok} US companies with SEC data' + (f' (pilot: {", ".join(sorted(lim))})' if lim is not None else '')


def stage_esef(tmp):
    _, limit = config()
    lim = limit('Sweden')
    return load_module('build_esef').main(lim)


def stage_diagnose(tmp):
    """Try each official source with a few request styles and print what answers (writes no data)."""
    import urllib.request, ssl, subprocess
    tests = [('https://www.sec.gov/files/company_tickers.json', ['RiG Investors research (github.com/Money2053/RiG-investors) rig-investors@users.noreply.github.com', 'RiG Investors rig-investors@users.noreply.github.com', 'RiGInvestors admin@riginvestors.com']),
             ('https://data.sec.gov/submissions/CIK0000320193.json', ['RiG Investors rig-investors@users.noreply.github.com']),
             ('https://filings.xbrl.org/api/filings?filter%5Bcountry%5D=SE&page%5Bsize%5D=2', ['RiG Investors rig-investors@users.noreply.github.com', 'Mozilla/5.0 (compatible; RiG Investors data pipeline)'])]
    out = []
    for url, uas in tests:
        for ua in uas:
            try:
                req = urllib.request.Request(url, headers={'User-Agent': ua, 'Accept': '*/*', 'Accept-Encoding': 'gzip'})
                with urllib.request.urlopen(req, timeout=30) as r:
                    out.append(f'{r.status} {url[:60]} UA={ua[:40]}')
            except Exception as e:
                out.append(f'ERR {getattr(e, "code", "")} {str(e)[:120]} {url[:60]} UA={ua[:40]}')
        try:
            c = subprocess.run(['curl', '-sS', '-o', '/dev/null', '-w', '%{http_code}', '-A', uas[-1], url], capture_output=True, text=True, timeout=40)
            out.append(f'curl {c.stdout} {c.stderr[:120]} {url[:60]}')
        except Exception as e:
            out.append(f'curl ERR {e}')
    print('\n'.join(out))
    return ' | '.join(out)[:280]


def stage_levels(tmp):
    """Support and resistance (MarketScreener snapshots in the owner's sheet), copied exactly."""
    if not SF.LEVELS_SHEET_ID:
        raise RuntimeError('LEVELS_SHEET_ID is not set (add it as a GitHub Actions secret); keeping the old file')
    bl = load_module('build_levels')
    tabs = [('se-banks', 'Swedish banks', 'Swedish Banks', SF.level_values('Swedish Banks', 'A4:N60')),
            ('us-top20', 'S&P 500 top 20', 'US Top 20 Levels', SF.level_values('US Top 20 Levels', 'A4:N70'))]
    doc = bl.build(tabs)
    n = sum(len(g['stocks']) for g in doc['groups'])
    if n < 30:
        raise RuntimeError(f'only {n} stocks with levels found in the sheet (expected 35); keeping the old file')
    old = read_json(os.path.join(DATA, 'levels.json'), {}) or {}
    write_json(os.path.join(DATA, 'levels.json'), doc, compact=False)
    newest = max(s['retrieved'] for g in doc['groups'] for s in g['stocks'])
    return f'{n} stocks, levels retrieved up to {newest}'


STAGES = {'prices': stage_prices, 'quotes': stage_quotes, 'news': stage_news, 'sec': stage_sec, 'esef': stage_esef, 'levels': stage_levels, 'diagnose': stage_diagnose}


def main(names):
    names = names or [n for n in STAGES if n != 'diagnose']
    os.makedirs(os.path.join(DATA, 'fundamentals'), exist_ok=True)
    status_path = os.path.join(DATA, 'pipeline-status.json')
    status = read_json(status_path, {}) or {}
    status.setdefault('stages', {})
    failed = 0
    with tempfile.TemporaryDirectory() as tmp:
        for n in names:
            started = NOW()
            try:
                msg = STAGES[n](tmp)
                status['stages'][n] = {'ok': True, 'message': msg, 'started': started, 'finished': NOW()}
                print(f'[{n}] ok: {msg}')
            except Exception as e:  # one failing source must never stop the others
                failed += 1
                prev = status['stages'].get(n, {})
                status['stages'][n] = {'ok': False, 'message': str(e)[:300], 'started': started, 'finished': NOW(), 'lastSuccess': prev.get('finished') if prev.get('ok') else prev.get('lastSuccess')}
                print(f'[{n}] FAILED: {e}')
                traceback.print_exc()
    stage, _ = config()
    status['updated'] = NOW(); status['fundamentalsStage'] = stage
    write_json(status_path, status, compact=False)
    return failed


if __name__ == '__main__':
    bad = main(sys.argv[1:])
    sys.exit(0)  # partial failures are recorded in pipeline-status.json; the run still commits what succeeded
