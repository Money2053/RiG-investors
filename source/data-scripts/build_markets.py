"""Build markets.json (RSI heatmap data for the site) from stocks.json. Usage: python3 build_markets.py stocks.json markets.json"""
import json, sys
from datetime import date

def rsi(cl, n=14):
    out = [None] * len(cl)
    if len(cl) <= n: return out
    g = l = 0.0
    for i in range(1, n + 1):
        ch = cl[i] - cl[i - 1]; g += max(ch, 0); l += max(-ch, 0)
    ag, al = g / n, l / n
    out[n] = 100 if al == 0 else 100 - 100 / (1 + ag / al)
    for i in range(n + 1, len(cl)):
        ch = cl[i] - cl[i - 1]
        ag = (ag * (n - 1) + max(ch, 0)) / n; al = (al * (n - 1) + max(-ch, 0)) / n
        out[i] = 100 if al == 0 else 100 - 100 / (1 + ag / al)
    return out

def sma(cl, n):
    return [None if i < n - 1 else sum(cl[i - n + 1:i + 1]) / n for i in range(len(cl))]

def main(src, out):
    d = json.load(open(src)); res = []
    for s in d['stocks']:
        rows = s['rows']; cl = [r[4] for r in rows]
        wk = {}
        for r in rows:
            y, w, _ = date.fromisoformat(r[0]).isocalendar(); wk[(y, w)] = r
        wrows = [wk[k] for k in sorted(wk)]; wcl = [r[4] for r in wrows]
        rd, rw = rsi(cl), rsi(wcl)
        s21, s100, s200 = sma(cl, 21), sma(cl, 100), sma(cl, 200)
        w21 = sma(wcl, 21)
        rr = lambda x: None if x is None else round(x, 2)
        vols = [r[5] for r in rows]
        vr = None
        if s['kind'] == 'ohlcv' and len(vols) > 21:
            avg = sum(vols[-21:-1]) / 20
            vr = round(vols[-1] / avg, 2) if avg else None
        trend = None if s200[-1] is None else ('Above' if cl[-1] > s200[-1] else 'Below')
        res.append({'t': s['s'], 'n': s['n'], 'm': s['m'], 'cur': s['cur'], 'trend': trend, 'vr': vr,
                    'd': [[r[0], rr(r[4]), rr(rd[i]), rr(s21[i]), rr(s100[i]), rr(s200[i])] for i, r in enumerate(rows)],
                    'w': [[r[0], rr(r[4]), rr(rw[i]), rr(w21[i])] for i, r in enumerate(wrows)]})
    json.dump({'asof': d['asof'], 'stocks': res}, open(out, 'w'), separators=(',', ':'))
    return res

if __name__ == '__main__':
    r = main(sys.argv[1], sys.argv[2]); print(len(r), 'stocks')
