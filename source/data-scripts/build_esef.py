"""Swedish fundamentals from ESEF annual reports, via filings.xbrl.org (free, no key).

Listed companies in the EU/EEA must publish their annual financial report in ESEF format
(inline XBRL, IFRS taxonomy). filings.xbrl.org (run by XBRL International) collects these
reports and offers each one converted to xBRL-JSON. This script:

  1. lists the Swedish filings:  https://filings.xbrl.org/api/filings?filter[country]=SE&include=entity
  2. matches each RiG Swedish company to a filer by its exact legal name (normalised). No fuzzy
     matching: a company that does not match exactly is reported as unavailable, never guessed.
  3. downloads the xBRL-JSON of every annual report of that filer, converts the facts into the
     same structure as SEC company facts, and runs the same, tested calculations as the SEC
     builder (build_fundamentals.build): statements, ratios, checks, restatements.
  4. writes data/fundamentals/<SYM>.json with origin "esef" (annual figures only; ESEF covers
     annual reports, not quarterly reports) and updates data/fundamentals/index.json.

Only facts without extra dimensions are used (consolidated group totals).
"""
import json, os, re, sys, urllib.parse, datetime as dt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_fundamentals as bf  # noqa: E402

BASE = 'https://filings.xbrl.org'
OUT = bf.OUT
ROOT = bf.ROOT
NOW = bf.NOW

# The exact legal names of the filers (lower case, after normalise()). Each was chosen by hand;
# a filer is used only when its normalised name equals this value exactly.
LEGAL = {
    'SAAB-B.ST': 'saab', 'MILDEF.ST': 'mildef group', 'ATCO-A.ST': 'atlas copco', 'SAND.ST': 'sandvik',
    'ADDT-B.ST': 'addtech', 'VOLV-B.ST': 'volvo', 'ALFA.ST': 'alfa laval', 'MTRS.ST': 'munters group',
    'NIBE-B.ST': 'nibe industrier', 'HEXA-B.ST': 'hexagon', 'ERIC-B.ST': 'telefonaktiebolaget lm ericsson',
    'MYCR.ST': 'mycronic', 'SKA-B.ST': 'skanska', 'BOL.ST': 'boliden',
}
# Listed in Stockholm but not Swedish filers (no Swedish ESEF report): shown as unavailable with the reason.
FOREIGN = {'ABB.ST': 'ABB Ltd is a Swiss company; it does not file a Swedish ESEF report.',
           'AZN.ST': 'AstraZeneca PLC is a UK company; it does not file a Swedish ESEF report.'}

ESEF_FORM = 'ESEF'
if '@' not in bf.UA:  # filings.xbrl.org needs no contact email; identify the project honestly
    bf.UA = 'RiG Investors data pipeline (github.com/Money2053/RiG-investors)'
bf.FORMS_ANNUAL.add(ESEF_FORM)
bf.FORMS_ALL.add(ESEF_FORM)


def normalise(name):
    n = (name or '').lower()
    n = re.sub(r'\(publ\)|\bpubl\b', ' ', n)
    n = re.sub(r'[^a-z0-9åäöéü ]', ' ', n)
    words = [w for w in n.split() if w not in ('ab', 'aktiebolag', 'aktiebolaget', 'the')]
    return ' '.join(words)


def list_swedish_filings(max_pages=80):
    """All Swedish filings with their entity (JSON:API pagination via links.next)."""
    url = BASE + '/api/filings?' + urllib.parse.urlencode({'filter[country]': 'SE', 'include': 'entity', 'page[size]': 200})
    filings, entities, pages = [], {}, 0
    while url and pages < max_pages:
        j = bf.get(url)
        if not j or 'data' not in j:
            raise RuntimeError('unexpected answer from filings.xbrl.org: ' + str(j)[:200])
        for inc in j.get('included', []) or []:
            if inc.get('type') in ('entity', 'entities'):
                entities[inc['id']] = inc.get('attributes', {})
        for d in j['data']:
            a = d.get('attributes', {})
            ent = ((d.get('relationships') or {}).get('entity') or {}).get('data') or {}
            if a.get('country', 'SE') != 'SE':
                continue
            filings.append({'id': d.get('id'), 'entity': ent.get('id'), **a})
        nxt = (j.get('links') or {}).get('next')
        url = (nxt if nxt.startswith('http') else BASE + nxt) if nxt else None
        pages += 1
    return filings, entities


def end_date(s):
    """xBRL-JSON period ends are exclusive midnights: '2024-01-01T00:00:00' is the end of 2023-12-31."""
    if 'T' in s:
        d, t = s.split('T', 1)
        if t.startswith('00:00:00'):
            return (dt.date.fromisoformat(d) - dt.timedelta(days=1)).isoformat()
        return d
    return s


def start_date(s):
    return s.split('T', 1)[0]


def unit_of(u):
    """'iso4217:SEK' -> 'SEK'; 'iso4217:SEK/xbrli:shares' -> 'SEK/shares'; 'xbrli:shares' -> 'shares'."""
    if not u:
        return None
    parts = [p.split(':', 1)[-1] for p in u.split('/')]
    return '/'.join(parts)


def facts_from_xbrl_json(doc, filing):
    """Convert one xBRL-JSON report into {taxonomy: {concept: {'units': {unit: [fact, ...]}}}} like SEC company facts."""
    out = {}
    filed = (filing.get('date_added') or filing.get('processed') or '')[:10]
    for f in (doc.get('facts') or {}).values():
        dims = f.get('dimensions') or {}
        extra = [k for k in dims if k not in ('concept', 'entity', 'period', 'unit', 'language')]
        if extra or 'period' not in dims or 'concept' not in dims:
            continue
        try:
            val = float(f.get('value'))
        except (TypeError, ValueError):
            continue
        tax, _, concept = dims['concept'].partition(':')
        p = dims['period']
        rec = {'val': val, 'form': ESEF_FORM, 'filed': filed, 'accn': filing['id'], 'fy': None, 'fp': 'FY'}
        if '/' in p:
            a, b = p.split('/', 1)
            rec['start'], rec['end'] = start_date(a), end_date(b)
        else:
            rec['end'] = end_date(p)
        unit = unit_of(dims.get('unit')) or 'pure'
        out.setdefault(tax, {}).setdefault(concept, {'units': {}})['units'].setdefault(unit, []).append(rec)
    return out


def merge(into, more):
    for tax, concepts in more.items():
        for c, node in concepts.items():
            for u, recs in node['units'].items():
                into.setdefault(tax, {}).setdefault(c, {'units': {}})['units'].setdefault(u, []).extend(recs)


FILING_URLS = {}


def esef_src(r, cik):
    f = FILING_URLS.get(r.get('accn'), {})
    return {'concept': r['c'], 'form': 'ESEF annual report', 'filed': r['filed'], 'accn': r.get('accn'), 'url': f.get('viewer') or f.get('report')}


def absolute(u):
    if not u:
        return None
    return u if u.startswith('http') else BASE + ('' if u.startswith('/') else '/') + u


def main(limit=None):
    os.makedirs(OUT, exist_ok=True)
    markets = bf.json.load(open(os.path.join(ROOT, 'markets.json')))
    universe = [s for s in markets['stocks'] if s['m'] == 'Sweden']
    if limit is not None:
        universe = [s for s in universe if s['t'] in limit]
    index_path = os.path.join(OUT, 'index.json')
    index = json.load(open(index_path)) if os.path.exists(index_path) else {'companies': {}}
    filings, entities = list_swedish_filings()
    by_name = {}
    for f in filings:
        ent = entities.get(f.get('entity'), {})
        by_name.setdefault(normalise(ent.get('name')), []).append((f, ent))
    bf.src_of = esef_src  # statement sources point to the ESEF report, not to SEC
    done = 0
    for s in universe:
        sym = s['t']
        if sym in FOREIGN:
            index['companies'][sym] = {'status': 'unavailable', 'reason': FOREIGN[sym], 'origin': 'esef'}
            continue
        key = LEGAL.get(sym)
        matches = by_name.get(key) if key else None
        if not matches:
            index['companies'][sym] = {'status': 'unavailable', 'reason': f'no ESEF filer named "{key}" found on filings.xbrl.org', 'origin': 'esef'}
            print(sym, 'no exact filer match for', key)
            continue
        ent = matches[0][1]
        lei = ent.get('identifier') or ent.get('lei')
        annual_reports = [f for f, _ in matches if f.get('json_url')]
        annual_reports.sort(key=lambda f: (f.get('period_end') or '', f.get('date_added') or ''))
        try:
            facts = {}
            used = []
            for f in annual_reports[-8:]:  # up to eight annual reports (each also holds the prior year)
                doc = bf.get(absolute(f['json_url']))
                if not doc:
                    continue
                FILING_URLS[f['id']] = {'viewer': absolute(f.get('viewer_url')), 'report': absolute(f.get('report_url')), 'json': absolute(f.get('json_url'))}
                merge(facts, facts_from_xbrl_json(doc, f))
                used.append(f)
            if not used:
                raise RuntimeError('no readable xBRL-JSON report')
            sub = {'name': ent.get('name')}
            currency, annual, quarterly, ttm, metrics, checks, restated, shares = bf.build(sym, lei, {'facts': facts}, sub)
            if not annual['periods']:
                raise RuntimeError('no full fiscal year found in the reports')
            # shares: no cover-page share count in ESEF; use the latest annual weighted diluted share count (all classes)
            sd = annual['items'].get('sharesDiluted') or []
            last_i = max((i for i, v in enumerate(sd) if v), default=None)
            if last_i is not None:
                shares = {'value': sd[last_i], 'date': annual['periods'][last_i]['end'], 'concept': 'ifrs-full:AdjustedWeightedAverageShares (weighted average diluted shares for the fiscal year, all share classes)', 'filed': None, 'form': 'ESEF annual report', 'classes': None}
            else:
                shares = None
            doc = {
                'sym': sym, 'origin': 'esef', 'lei': lei, 'name': ent.get('name'), 'currency': currency, 'retrieved': NOW,
                'country': 'SE', 'industry': None, 'headquarters': None, 'website': None, 'fiscalYearEnd': None,
                'sources': {'filer': f'{BASE}/api/entities/{matches[0][0].get("entity")}', 'lei': f'https://search.gleif.org/#/record/{lei}' if lei else None, 'index': BASE},
                'shares': shares, 'annual': annual, 'quarterly': {'periods': [], 'items': {}, 'src': {}, 'calc': {}, 'derived': {}}, 'ttm': {'periods': [], 'end': None, 'items': {}, 'method': None},
                'metrics': {'annual': metrics['annual'], 'quarterly': {}}, 'segments': [], 'checks': [c for c in checks if c.get('block') == 'annual'], 'restated': restated[-40:],
                'filings': [{'form': 'ESEF annual report', 'filed': (f.get('date_added') or '')[:10], 'report': f.get('period_end'), 'desc': 'Annual financial report (ESEF)', 'url': absolute(f.get('viewer_url') or f.get('report_url'))} for f in reversed(used)],
            }
            doc['coverage'] = bf.coverage(doc)
            doc['coverage']['Quarterly statements'] = 'Unavailable'
            json.dump(doc, open(os.path.join(OUT, sym + '.json'), 'w'), separators=(',', ':'), allow_nan=False)
            index['companies'][sym] = {'status': 'ok', 'origin': 'esef', 'name': doc['name'], 'lei': lei, 'currency': currency, 'latestFiling': 'ESEF annual report ' + (used[-1].get('period_end') or ''), 'coverage': doc['coverage'], 'built': NOW}
            done += 1
            print(sym, 'ok', ent.get('name'), lei, currency, len(annual['periods']), 'years')
        except Exception as e:
            print(sym, 'FAILED', repr(e))
            index['companies'][sym] = {'status': 'error: ' + str(e)[:200], 'origin': 'esef'}
    index['updated'] = NOW
    index['sources'] = ['SEC EDGAR (data.sec.gov) for US companies', 'filings.xbrl.org ESEF annual reports for Swedish companies']
    json.dump(index, open(index_path, 'w'), indent=1)
    return f'{done} Swedish companies with ESEF data' + (f' (pilot: {", ".join(sorted(limit))})' if limit is not None else '')


if __name__ == '__main__':
    print(main(set(sys.argv[1:]) or None))
