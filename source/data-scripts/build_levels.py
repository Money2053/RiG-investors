"""Support and resistance levels for Chartogram and the Support & resistance page.

Source: the owner's Google Sheet tabs "Swedish Banks" and "US Top 20 Levels". The levels (columns E and G),
market trend (J) and "levels retrieved" (K) are MarketScreener snapshots written there weekly by the owner's
scheduled task; latest price (F) and the two spreads (H, I) are the sheet's own live formulas; N is the sheet's
call. Every value is copied exactly as the sheet shows it. Nothing is averaged or recalculated.

Each stock has three rows: Short term, Mid term, Long term.
Spreads (the sheet's definitions):  H = (resistance - price) / resistance,  I = (support - price) / support.
Signal per term, from those spreads (the owner's 2 % rule):
  Buy call   price at or above support and within 2 % of it   (-2 % <= I <= 0)
  Sell call  price at or below resistance and within 2 % of it (0 <= H <= 2 %)
  Below support / Above resistance when the price has crossed the level; otherwise Neutral.
"""
import json, re, sys
from datetime import datetime, timezone

TERMS = [('short', 'Short term'), ('mid', 'Mid term'), ('long', 'Long term')]


def num(s):
    s = (s or '').replace(',', '').replace('\u2212', '-').strip()
    try:
        return float(s)
    except ValueError:
        return None


def pct(s):
    s = (s or '').strip()
    if not s.endswith('%'):
        return None
    v = num(s[:-1])
    return None if v is None else v / 100


def site_symbol(ticker):
    ex, _, t = ticker.rpartition(':')
    if ex == 'STO' or (not ex and t == 'AVARDA'):
        return t + '.ST'
    return t


def signal(to_res, sup_to):
    buy = sup_to is not None and -0.02 <= sup_to <= 0
    sell = to_res is not None and 0 <= to_res <= 0.02
    if buy and sell:
        return 'Buy and sell levels within 2%'
    if buy:
        return 'Buy call'
    if sell:
        return 'Sell call'
    if sup_to is not None and sup_to > 0:
        return 'Below support'
    if to_res is not None and to_res < 0:
        return 'Above resistance'
    return 'Neutral'


def parse(rows):
    """rows: the tab from row 4 (header) down, as displayed values."""
    stocks, notes = [], []
    i = 1
    while i < len(rows):
        r = rows[i] + [''] * 15
        if r[2] and r[3] == 'Short term':
            block = [rows[i + k] + [''] * 15 if i + k < len(rows) else [''] * 15 for k in range(3)]
            terms = {}
            for (key, label), b in zip(TERMS, block):
                if b[3] != label:
                    raise ValueError(f'{r[1]}: expected "{label}" on row {i + 4 + TERMS.index((key, label))}, found "{b[3]}"')
                to_res, sup_to = pct(b[7]), pct(b[8])
                terms[key] = {'support': num(b[4]), 'resistance': num(b[6]), 'price': num(b[5]), 'toResistance': to_res, 'supportToPrice': sup_to,
                              'trend': b[9] or None, 'call': b[13] or None, 'signal': signal(to_res, sup_to)}
            retrieved = r[10]
            m = re.match(r'(\d{4}-\d{2}-\d{2} \d{2}:\d{2} \w+)\s*\((.*)\)', retrieved)
            stocks.append({'sym': site_symbol(r[2]), 'ticker': r[2], 'name': r[1], 'price': num(r[5]),
                           'retrieved': m.group(1) if m else retrieved, 'levelSource': m.group(2) if m else None, 'terms': terms,
                           'signals': sorted({t['signal'] for t in terms.values() if t['signal'] in ('Buy call', 'Sell call', 'Buy and sell levels within 2%')})})
            i += 3
            continue
        if r[0] and not r[1] and not r[2] and len(r[0]) > 40:
            notes.append(r[0])
        i += 1
    return stocks, notes


def build(tabs):
    groups = []
    for gid, name, tab, rows in tabs:
        stocks, notes = parse(rows)
        groups.append({'id': gid, 'name': name, 'sheetTab': tab, 'stocks': stocks, 'notes': notes})
    return {'asof': datetime.now(timezone.utc).isoformat(timespec='seconds'),
            'source': 'Owner\'s Google Sheet, tabs "Swedish Banks" and "US Top 20 Levels": support, resistance and trend are MarketScreener snapshots (weekly; see each stock\'s retrieved date), latest price and spreads are the sheet\'s live Google Finance formulas. Values copied exactly.',
            'rule': 'Buy call: price within 2% above support. Sell call: price within 2% below resistance. Spreads as defined in the sheet: (resistance - price) / resistance and (support - price) / support.',
            'groups': groups}


if __name__ == '__main__':
    tabs = [('se-banks', 'Swedish banks', 'Swedish Banks', json.load(open(sys.argv[1]))['values']),
            ('us-top20', 'S&P 500 top 20', 'US Top 20 Levels', json.load(open(sys.argv[2]))['values'])]
    json.dump(build(tabs), open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
