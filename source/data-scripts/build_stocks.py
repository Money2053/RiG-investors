"""Build stocks.json (real daily history) from the 'Top 20 S&P 500 Signals (live)' Google Sheet.
Inputs (JSON as returned by the Google Sheets get_values tool):
  data.json  -> range Data!A1:EJ400   (Top 20: Date, Open, High, Low, Close, Volume per ticker, 7 columns each)
  top.json   -> range 'Top 20'!A4:Z24 (names)
  hist.json  -> range Hist!A1:KN400   (growth stocks: Date/High, Date/Low, Date/Close pairs, 6 columns each)
  markets.json -> range Markets!A1:AH700 (optional): forex, crypto, indices (Date/Close pairs) and the
                  gold and silver ETFs GLD and SLV (Date, Open, High, Low, Close, Volume). Google Finance
                  has no spot gold or silver, so the ETFs stand in for them.
  ohlcv.json -> range HistOHLCV!A1:NT450 (optional): full daily Open/High/Low/Close/Volume for the Hist
                  tickers, one 6-column block each (ticker in row 1, GOOGLEFINANCE "all" in row 2). When a
                  ticker has 200+ rows here it replaces the Hist high/low/close data (which has no opens or volume).
  gold.json  -> range GoldLive!A1:B1 (optional): spot gold price and its UTC time (api.gold-api.com via IMPORTDATA).
                  XAUUSD is always built from GLD x 10.87; with gold.json it also gets today's spot bar.
  live.json  -> range Live!A1:K97 (optional): GOOGLEFINANCE quotes for every instrument. Adds the latest
                  session (and a missing previous close) that Google Finance's daily history does not have yet.
Usage: python3 build_stocks.py data.json top.json hist.json out.json [markets.json] [ohlcv.json] [gold.json] [live.json]
"""
import json, sys
from datetime import datetime, timedelta

NAMES = {
 'CRWD':'CrowdStrike','PANW':'Palo Alto Networks','NOW':'ServiceNow','TSM':'TSMC (ADR)','AMD':'AMD','MU':'Micron Technology','CEG':'Constellation Energy','VST':'Vistra','ETN':'Eaton','GEV':'GE Vernova','VRTX':'Vertex Pharmaceuticals','ISRG':'Intuitive Surgical','TMO':'Thermo Fisher Scientific','SCHW':'Charles Schwab','GS':'Goldman Sachs','VRT':'Vertiv','LMT':'Lockheed Martin','FCX':'Freeport-McMoRan',
 'HDFCBANK':'HDFC Bank','ICICIBANK':'ICICI Bank','SBIN':'State Bank of India','LT':'Larsen & Toubro','SIEMENS':'Siemens India','CGPOWER':'CG Power','HAL':'Hindustan Aeronautics','BEL':'Bharat Electronics','NTPC':'NTPC','POWERGRID':'Power Grid','POLYCAB':'Polycab India','BHARTIARTL':'Bharti Airtel','ETERNAL':'Eternal (Zomato)','M&M':'Mahindra & Mahindra','TITAN':'Titan Company',
 'SEB-A':'SEB A','NDA-SE':'Nordea Bank','SHB-A':'Handelsbanken A','SWED-A':'Swedbank A','AVARDA':'Avarda Bank','SAVE':'Nordnet','AZA':'Avanza Bank Holding','NOBA':'NOBA Bank Group','ARION-SDB':'Arion Bank (SDB)','HOFI':'Hoist Finance','NORION':'Norion Bank','INTRUM':'Intrum','MORROW':'Morrow Bank','ENITY':'Enity Holding','LEA':'Lea Bank',
 'SAAB-B':'Saab B','MILDEF':'MilDef','ATCO-A':'Atlas Copco A','SAND':'Sandvik','ADDT-B':'Addtech B','VOLV-B':'Volvo B','ABB':'ABB','ALFA':'Alfa Laval','MTRS':'Munters','NIBE-B':'NIBE B','HEXA-B':'Hexagon B','ERIC-B':'Ericsson B','MYCR':'Mycronic','AZN':'AstraZeneca','SKA-B':'Skanska B','BOL':'Boliden'}

def num(s):
    try: return float(str(s).replace(',', ''))
    except: return None

def serial(x):
    v = num(x)
    if v is None or v < 20000: return None
    return (datetime(1899, 12, 30) + timedelta(days=v)).strftime('%Y-%m-%d')

def us_date(s):
    try: return datetime.strptime(str(s).split(' ')[0], '%m/%d/%Y').strftime('%Y-%m-%d')
    except: return None

# Markets tab layout: (first column, symbol, name, market, currency, kind)
MARKETS = [
 (0, 'EURUSD', 'Euro / US dollar', 'Forex', 'USD', 'close'), (2, 'USDSEK', 'US dollar / Swedish krona', 'Forex', 'SEK', 'close'),
 (4, 'EURSEK', 'Euro / Swedish krona', 'Forex', 'SEK', 'close'), (8, 'BTCUSD', 'Bitcoin', 'Crypto', 'USD', 'close'),
 (10, 'ETHUSD', 'Ethereum', 'Crypto', 'USD', 'close'), (12, 'SPX', 'S&P 500 index', 'Indices', 'USD', 'close'),
 (14, 'NDX', 'Nasdaq 100 index', 'Indices', 'USD', 'close'), (16, 'OMXS30', 'OMX Stockholm 30 index', 'Indices', 'SEK', 'close'),
 (18, 'NIFTY50', 'Nifty 50 index', 'Indices', 'INR', 'close'),
 (22, 'GLD', 'Gold (SPDR Gold Shares ETF)', 'Metals', 'USD', 'ohlcv'), (28, 'SLV', 'Silver (iShares Silver Trust ETF)', 'Metals', 'USD', 'ohlcv')]

def markets(mp):
    v = json.load(open(mp))['values']; out = []
    for col, sym, name, market, cur, kind in MARKETS:
        bars = []
        if kind == 'close':
            by = {}
            for row in v[1:]:
                if len(row) <= col + 1: continue
                d = us_date(row[col]); c = num(row[col + 1])
                if d and c is not None: by[d] = c
            prev = None
            for d in sorted(by):
                c = by[d]; o = prev if prev is not None else c
                bars.append([d, o, max(o, c), min(o, c), c, 0]); prev = c
        else:
            for row in v[1:]:
                if len(row) <= col + 5: continue
                d = us_date(row[col]); o, h, l, c, vol = [num(x) for x in row[col + 1:col + 6]]
                if d and None not in (o, h, l, c): bars.append([d, o, h, l, c, int(vol or 0)])
        if bars: out.append({'s': sym, 'n': name, 'm': market, 'cur': cur, 'kind': kind, 'rows': bars})
    return out

def ohlcv_blocks(op):
    v = json.load(open(op))['values']; out = {}
    head = v[0]
    for col in range(0, len(head), 6):
        t = head[col]
        if not t: continue
        bars = []
        for row in v[2:]:
            if len(row) <= col + 5: continue
            d = us_date(row[col]); o, h, l, c, vol = [num(x) for x in row[col + 1:col + 6]]
            if d and None not in (o, h, l, c) and vol is not None: bars.append([d, o, h, l, c, int(vol)])
        if len(bars) >= 200: out[t] = bars
    return out

def main(dp, tp, hp, out, mp=None, op=None, gp=None, lp=None):
    full = ohlcv_blocks(op) if op else {}
    data = json.load(open(dp))['values']; top = json.load(open(tp))['values']; hist = json.load(open(hp))['values']
    hdr = top[0]; rows = top[1:]
    stocks = []
    for k, r in enumerate(rows):
        if len(r) < 3 or not r[1]: continue
        t = r[1]; col = k * 7
        if len(data[1]) <= col or data[1][col] != t: continue
        bars = []
        for row in data[3:]:
            if len(row) <= col + 5: continue
            d = us_date(row[col]); o, h, l, c, v = [num(x) for x in row[col + 1:col + 6]]
            if d and None not in (o, h, l, c): bars.append([d, o, h, l, c, int(v or 0)])
        stocks.append({'s': t, 'n': r[2], 'm': 'US', 'cur': 'USD', 'kind': 'ohlcv', 'rows': bars})
    have = {s['s'] for s in stocks}
    head = hist[0]
    for col in range(0, len(head), 6):
        raw = head[col]
        if not raw: continue
        ex, _, t = raw.rpartition(':')
        market = {'NSE': 'India', 'STO': 'Sweden'}.get(ex, 'US'); cur = {'India': 'INR', 'Sweden': 'SEK'}.get(market, 'USD')
        sym = t if market == 'US' else t + ('.ST' if market == 'Sweden' else '.NS')
        if sym in have: continue
        if raw in full:
            stocks.append({'s': sym, 'n': NAMES.get(t, t), 'm': market, 'cur': cur, 'kind': 'ohlcv', 'rows': full[raw]}); continue
        parts = {}
        for j, key in enumerate(['h', 'l', 'c']):
            for row in hist[2:]:
                if len(row) <= col + 2 * j + 1: continue
                d = serial(row[col + 2 * j]); v = num(row[col + 2 * j + 1])
                if d and v is not None: parts.setdefault(d, {})[key] = v
        bars = []; prev = None
        for d in sorted(parts):
            p = parts[d]
            if not all(k in p for k in 'hlc'): continue
            o = prev if prev is not None else p['c']
            hi = max(p['h'], o, p['c']); lo = min(p['l'], o, p['c'])
            bars.append([d, round(o, 4), hi, lo, p['c'], 0]); prev = p['c']
        if bars: stocks.append({'s': sym, 'n': NAMES.get(t, t), 'm': market, 'cur': cur, 'kind': 'hlc', 'rows': bars})
    # tickers that only have a HistOHLCV block (no Hist block), e.g. the Swedish banks added in Dec 2026
    have = {s['s'] for s in stocks}
    for raw, bars in full.items():
        ex, _, t = raw.rpartition(':')
        market = {'NSE': 'India', 'STO': 'Sweden'}.get(ex, 'US'); cur = {'India': 'INR', 'Sweden': 'SEK'}.get(market, 'USD')
        sym = t if market == 'US' else t + ('.ST' if market == 'Sweden' else '.NS')
        if sym not in have: stocks.append({'s': sym, 'n': NAMES.get(t, t), 'm': market, 'cur': cur, 'kind': 'ohlcv', 'rows': bars})
    if mp: stocks += markets(mp)
    stocks += gold_spot(gp, stocks)
    if lp: live_merge(lp, stocks)
    asof = max(s['rows'][-1][0] for s in stocks if s['rows'] and s['m'] in ('US', 'Sweden', 'India'))
    json.dump({'asof': asof, 'source': "Google Sheet 'RiG Investors – public website data', Google Finance daily data", 'stocks': stocks}, open(out, 'w'), separators=(',', ':'))
    return stocks, asof

GLD_OZ = 10.87   # spot gold / GLD share price, 2025-2026 average

def gold_spot(gp, stocks):
    """XAUUSD: live spot price (GoldLive!A1:B1, api.gold-api.com via IMPORTDATA) plus daily
    history from GLD x GLD_OZ (one GLD share holds about 1/10.87 oz of gold, so the shape matches
    spot gold; the ratio drifts only slowly). No volume (spot has none). Without a spot price
    the history is still built; the website adds live prices itself."""
    spot, ts = None, ''
    try:
        v = json.load(open(gp)).get('values', [[]])[0]
        spot, ts = float(v[0]), str(v[1])
    except Exception:
        pass                                     # no spot price: history only (the page adds live prices itself)
    g = next((x for x in stocks if x['s'] == 'GLD'), None)
    if not g: return []
    k = GLD_OZ                                   # fixed: today's spot and GLD's last close are taken at different times
    if spot is not None and not (spot > 0 and 10.3 < spot / g['rows'][-1][4] < 11.4): spot = None   # disagrees with GLD: ignore it
    rows = [[r[0]] + [round(x * k, 2) for x in r[1:5]] + [0] for r in g['rows']]
    day = ts[:10]
    if spot is not None and day > rows[-1][0]:                        # today's live bar, from the previous close to spot
        o = rows[-1][4]; rows.append([day, o, round(max(o, spot), 2), round(min(o, spot), 2), round(spot, 2), 0])
    return [{'s': 'XAUUSD', 'n': 'Gold (USD per ounce; history derived from the GLD ETF)', 'm': 'Metals', 'cur': 'USD', 'kind': 'spot',
             'ratio': round(k, 4), 'spot': round(spot, 2) if spot else None, 'spotAt': ts, 'rows': rows}]

def prev_weekday(d):
    x = datetime.strptime(d, '%Y-%m-%d') - timedelta(days=1)
    while x.weekday() >= 5: x -= timedelta(days=1)
    return x.strftime('%Y-%m-%d')

def live_merge(lp, stocks):
    """Live!A1:K97 (GOOGLEFINANCE price, closeyest, changepct, priceopen, high, low, volume, tradetime).
    Google Finance's daily history only has a day once it is over, often a day late, so the last
    session (and for some indices the one before it) is missing. Add it from the live quote:
    today's bar from open/high/low/price/volume at the exchange's trade date, and yesterday's close
    when the history stops two sessions back."""
    try: v = json.load(open(lp))['values']
    except Exception: return
    by = {x['s'].upper(): x for x in stocks}
    for r in v[1:]:
        r = list(r) + [''] * (11 - len(r))
        x = by.get(str(r[0]).upper())
        if not x or x['s'] == 'XAUUSD' or not x['rows']: continue
        p, prev, o, h, l, vol = [num(c) for c in (r[2], r[3], r[5], r[6], r[7], r[8])]
        day = str(r[9])[:10]
        if not p or len(day) != 10: continue
        rows = x['rows']; last = rows[-1]
        if prev and last[0] < prev_weekday(day) and x['kind'] != 'spot':
            lc = last[4]; rows.append([prev_weekday(day), lc, max(lc, prev), min(lc, prev), prev, 0]); last = rows[-1]
        if day <= last[0] or x['m'] in ('Forex', 'Crypto'): continue   # FX/crypto trade around the clock: wait for the close
        o = o or last[4]
        rows.append([day, o, max(h or p, o, p), min(l or p, o, p), p, int(vol or 0) if x['kind'] == 'ohlcv' else 0])

if __name__ == '__main__':
    st, asof = main(*sys.argv[1:9])
    print('as of', asof, 'stocks', len(st))
    for s in st: print(f"{s['s']:12} {s['m']:6} {s['kind']:5} {len(s['rows']):4} {s['rows'][0][0]} {s['rows'][-1][0]} last={s['rows'][-1][4]}")
