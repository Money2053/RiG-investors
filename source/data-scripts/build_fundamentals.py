"""RiG Investors fundamentals builder: free, official data from SEC EDGAR only.

Runs in GitHub Actions (see .github/workflows/fundamentals.yml). For every US company in
markets.json it fetches, without an API key and within SEC fair-access rules:
  * https://www.sec.gov/files/company_tickers.json        ticker -> CIK
  * https://data.sec.gov/submissions/CIK##########.json  profile, filings list
  * https://data.sec.gov/api/xbrl/companyfacts/CIK##########.json  XBRL facts
  * the XBRL instance + label file of the latest 10-K and 10-Q (segment, product and
    geographic breakdowns, which companyfacts does not contain)
and writes data/fundamentals/<SYMBOL>.json plus data/fundamentals/index.json.

Rules followed:
  * Values are exactly as reported in the filings (latest filing wins when a period was
    restated; earlier values are kept in `restated`).
  * Missing values are null, never zero.  Derived values carry a method and a flag.
  * Ratios are not calculated when a denominator is zero or negative.
  * Annual, quarterly and TTM figures are kept apart and labelled.
  * Currencies are never mixed: each file states its reporting currency.
"""
import json, os, re, sys, time, urllib.request, urllib.error, gzip, datetime as dt
import xml.etree.ElementTree as ET

# SEC requires 'Name contact-email' with a real, monitored address and rejects no-reply addresses (tested: HTTP 403).
# The address comes from the repository variable SEC_CONTACT_EMAIL (GitHub > Settings > Secrets and variables > Actions > Variables).
UA = os.environ.get('SEC_USER_AGENT', '').strip()
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'data', 'fundamentals')
TODAY = dt.date.today().isoformat()
NOW = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
_last = [0.0]
REQUESTS = [0]


def get(url, as_json=True, retries=3):
    """GET with an identifiable User-Agent, max ~5 requests a second (SEC allows 10)."""
    for attempt in range(retries):
        wait = 0.2 - (time.time() - _last[0])
        if wait > 0:
            time.sleep(wait)
        _last[0] = time.time()
        REQUESTS[0] += 1
        req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Encoding': 'gzip', 'Accept': '*/*'})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
                if r.headers.get('Content-Encoding') == 'gzip':
                    data = gzip.decompress(data)
                return json.loads(data) if as_json else data
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code in (429, 503) and attempt < retries - 1:
                time.sleep(5 * (attempt + 1)); continue
            raise
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if attempt < retries - 1:
                time.sleep(5 * (attempt + 1)); continue
            raise
    return None


# ---------------------------------------------------------------- concept map
# item -> list of (taxonomy, concept); first concept with data for a period wins.
D, I = 'duration', 'instant'
ITEMS = {
    # income statement
    'revenue': (D, [('us-gaap', 'RevenueFromContractWithCustomerExcludingAssessedTax'), ('us-gaap', 'Revenues'), ('us-gaap', 'SalesRevenueNet'), ('us-gaap', 'RevenueFromContractWithCustomerIncludingAssessedTax'), ('us-gaap', 'RevenuesNetOfInterestExpense'), ('ifrs-full', 'Revenue')]),
    'costOfRevenue': (D, [('us-gaap', 'CostOfRevenue'), ('us-gaap', 'CostOfGoodsAndServicesSold'), ('us-gaap', 'CostOfGoodsSold'), ('ifrs-full', 'CostOfSales')]),
    'grossProfit': (D, [('us-gaap', 'GrossProfit'), ('ifrs-full', 'GrossProfit')]),
    'rnd': (D, [('us-gaap', 'ResearchAndDevelopmentExpense'), ('us-gaap', 'ResearchAndDevelopmentExpenseExcludingAcquiredInProcessCost'), ('ifrs-full', 'ResearchAndDevelopmentExpense')]),
    'sga': (D, [('us-gaap', 'SellingGeneralAndAdministrativeExpense'), ('ifrs-full', 'SellingGeneralAndAdministrativeExpense')]),
    'opex': (D, [('us-gaap', 'OperatingExpenses')]),
    'operatingIncome': (D, [('us-gaap', 'OperatingIncomeLoss'), ('ifrs-full', 'ProfitLossFromOperatingActivities')]),
    'interestExpense': (D, [('us-gaap', 'InterestExpense'), ('us-gaap', 'InterestExpenseNonoperating'), ('us-gaap', 'InterestExpenseDebt'), ('ifrs-full', 'FinanceCosts')]),
    'pretaxIncome': (D, [('us-gaap', 'IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest'), ('us-gaap', 'IncomeLossFromContinuingOperationsBeforeIncomeTaxesMinorityInterestAndIncomeLossFromEquityMethodInvestments'), ('ifrs-full', 'ProfitLossBeforeTax')]),
    'incomeTax': (D, [('us-gaap', 'IncomeTaxExpenseBenefit'), ('ifrs-full', 'IncomeTaxExpenseContinuingOperations')]),
    'netIncome': (D, [('us-gaap', 'NetIncomeLoss'), ('ifrs-full', 'ProfitLossAttributableToOwnersOfParent'), ('us-gaap', 'ProfitLoss'), ('ifrs-full', 'ProfitLoss')]),
    'epsBasic': (D, [('us-gaap', 'EarningsPerShareBasic'), ('ifrs-full', 'BasicEarningsLossPerShare')]),
    'epsDiluted': (D, [('us-gaap', 'EarningsPerShareDiluted'), ('ifrs-full', 'DilutedEarningsLossPerShare')]),
    'sharesBasic': (D, [('us-gaap', 'WeightedAverageNumberOfSharesOutstandingBasic'), ('ifrs-full', 'WeightedAverageShares')]),
    'sharesDiluted': (D, [('us-gaap', 'WeightedAverageNumberOfDilutedSharesOutstanding'), ('ifrs-full', 'AdjustedWeightedAverageShares')]),
    # balance sheet
    'totalAssets': (I, [('us-gaap', 'Assets'), ('ifrs-full', 'Assets')]),
    'currentAssets': (I, [('us-gaap', 'AssetsCurrent'), ('ifrs-full', 'CurrentAssets')]),
    'cash': (I, [('us-gaap', 'CashAndCashEquivalentsAtCarryingValue'), ('ifrs-full', 'CashAndCashEquivalents'), ('us-gaap', 'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents')]),
    'shortTermInvestments': (I, [('us-gaap', 'ShortTermInvestments'), ('us-gaap', 'MarketableSecuritiesCurrent'), ('us-gaap', 'AvailableForSaleSecuritiesDebtSecuritiesCurrent')]),
    'receivables': (I, [('us-gaap', 'AccountsReceivableNetCurrent'), ('ifrs-full', 'TradeAndOtherCurrentReceivables')]),
    'inventory': (I, [('us-gaap', 'InventoryNet'), ('ifrs-full', 'Inventories')]),
    'ppe': (I, [('us-gaap', 'PropertyPlantAndEquipmentNet'), ('ifrs-full', 'PropertyPlantAndEquipment')]),
    'intangibles': (I, [('us-gaap', 'IntangibleAssetsNetExcludingGoodwill'), ('us-gaap', 'FiniteLivedIntangibleAssetsNet'), ('ifrs-full', 'IntangibleAssetsOtherThanGoodwill')]),
    'goodwill': (I, [('us-gaap', 'Goodwill'), ('ifrs-full', 'Goodwill')]),
    'totalLiabilities': (I, [('us-gaap', 'Liabilities'), ('ifrs-full', 'Liabilities')]),
    'currentLiabilities': (I, [('us-gaap', 'LiabilitiesCurrent'), ('ifrs-full', 'CurrentLiabilities')]),
    'payables': (I, [('us-gaap', 'AccountsPayableCurrent'), ('ifrs-full', 'TradeAndOtherCurrentPayables')]),
    'debtCurrent': (I, [('us-gaap', 'DebtCurrent'), ('ifrs-full', 'CurrentBorrowingsAndCurrentPortionOfNoncurrentBorrowings')]),
    'ltdCurrent': (I, [('us-gaap', 'LongTermDebtCurrent')]),
    'commercialPaper': (I, [('us-gaap', 'CommercialPaper')]),
    'shortBorrowings': (I, [('us-gaap', 'ShortTermBorrowings')]),
    'longTermDebt': (I, [('us-gaap', 'LongTermDebtNoncurrent'), ('us-gaap', 'LongTermDebtAndCapitalLeaseObligations'), ('ifrs-full', 'NoncurrentPortionOfNoncurrentBorrowings'), ('ifrs-full', 'NoncurrentPortionOfNoncurrentBondsIssued')]),
    'operatingLeaseLiability': (I, [('us-gaap', 'OperatingLeaseLiability')]),
    'equity': (I, [('us-gaap', 'StockholdersEquity'), ('ifrs-full', 'EquityAttributableToOwnersOfParent'), ('us-gaap', 'StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest'), ('ifrs-full', 'Equity')]),
    'liabilitiesAndEquity': (I, [('us-gaap', 'LiabilitiesAndStockholdersEquity'), ('ifrs-full', 'EquityAndLiabilities')]),
    'retainedEarnings': (I, [('us-gaap', 'RetainedEarningsAccumulatedDeficit'), ('ifrs-full', 'RetainedEarnings')]),
    'treasuryStock': (I, [('us-gaap', 'TreasuryStockValue'), ('us-gaap', 'TreasuryStockCommonValue')]),
    'cashInclRestricted': (I, [('us-gaap', 'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents'), ('us-gaap', 'CashAndCashEquivalentsAtCarryingValue'), ('ifrs-full', 'CashAndCashEquivalents')]),
    'sharesOutstandingBS': (I, [('us-gaap', 'CommonStockSharesOutstanding')]),
    # cash flow
    'operatingCashFlow': (D, [('us-gaap', 'NetCashProvidedByUsedInOperatingActivities'), ('us-gaap', 'NetCashProvidedByUsedInOperatingActivitiesContinuingOperations'), ('ifrs-full', 'CashFlowsFromUsedInOperatingActivities')]),
    'depreciationAmortization': (D, [('us-gaap', 'DepreciationDepletionAndAmortization'), ('us-gaap', 'DepreciationAmortizationAndAccretionNet'), ('us-gaap', 'DepreciationAndAmortization'), ('ifrs-full', 'DepreciationAndAmortisationExpense'), ('ifrs-full', 'AdjustmentsForDepreciationAndAmortisationExpense')]),
    'changeWorkingCapital': (D, [('us-gaap', 'IncreaseDecreaseInOperatingCapital')]),
    'changeReceivables': (D, [('us-gaap', 'IncreaseDecreaseInAccountsReceivable')]),
    'changeInventory': (D, [('us-gaap', 'IncreaseDecreaseInInventories')]),
    'changePayables': (D, [('us-gaap', 'IncreaseDecreaseInAccountsPayable')]),
    'capex': (D, [('us-gaap', 'PaymentsToAcquirePropertyPlantAndEquipment'), ('us-gaap', 'PaymentsToAcquireProductiveAssets'), ('ifrs-full', 'PurchaseOfPropertyPlantAndEquipmentClassifiedAsInvestingActivities')]),
    'acquisitions': (D, [('us-gaap', 'PaymentsToAcquireBusinessesNetOfCashAcquired')]),
    'purchasesOfInvestments': (D, [('us-gaap', 'PaymentsToAcquireAvailableForSaleSecuritiesDebt'), ('us-gaap', 'PaymentsToAcquireMarketableSecurities'), ('us-gaap', 'PaymentsToAcquireInvestments')]),
    'assetSaleProceeds': (D, [('us-gaap', 'ProceedsFromSaleOfPropertyPlantAndEquipment')]),
    'debtIssued': (D, [('us-gaap', 'ProceedsFromIssuanceOfLongTermDebt'), ('us-gaap', 'ProceedsFromIssuanceOfDebt')]),
    'debtRepaid': (D, [('us-gaap', 'RepaymentsOfLongTermDebt'), ('us-gaap', 'RepaymentsOfDebt')]),
    'shareIssuance': (D, [('us-gaap', 'ProceedsFromIssuanceOfCommonStock')]),
    'buybacks': (D, [('us-gaap', 'PaymentsForRepurchaseOfCommonStock')]),
    'dividendsPaid': (D, [('us-gaap', 'PaymentsOfDividends'), ('us-gaap', 'PaymentsOfDividendsCommonStock'), ('ifrs-full', 'DividendsPaidClassifiedAsFinancingActivities')]),
    'netChangeInCash': (D, [('us-gaap', 'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalentsPeriodIncreaseDecreaseIncludingExchangeRateEffect'), ('us-gaap', 'CashAndCashEquivalentsPeriodIncreaseDecrease'), ('ifrs-full', 'IncreaseDecreaseInCashAndCashEquivalents')]),
    'dividendPerShare': (D, [('us-gaap', 'CommonStockDividendsPerShareDeclared'), ('us-gaap', 'CommonStockDividendsPerShareCashPaid'), ('ifrs-full', 'DividendsRecognisedAsDistributionsToOwnersPerShare')]),
}
PER_SHARE = {'epsBasic', 'epsDiluted', 'dividendPerShare'}
SHARE_ITEMS = {'sharesBasic', 'sharesDiluted', 'sharesOutstandingBS'}
# flows that can be turned into discrete quarters by subtracting year-to-date figures
FLOW = {k for k, (t, _) in ITEMS.items() if t == D and k not in PER_SHARE and k not in SHARE_ITEMS}
FORMS_ANNUAL = {'10-K', '10-K/A', '20-F', '20-F/A', '40-F', '40-F/A', '10-KT'}
FORMS_ALL = FORMS_ANNUAL | {'10-Q', '10-Q/A'}


def days(a, b):
    return (dt.date.fromisoformat(b) - dt.date.fromisoformat(a)).days


def pick_unit(units, item, currency):
    if item in PER_SHARE:
        for u in units:
            if u.endswith('/shares') and (currency is None or u.startswith(currency)):
                return u
        return None
    if item in SHARE_ITEMS:
        return 'shares' if 'shares' in units else None
    if currency and currency in units:
        return currency
    return None


def detect_currency(facts):
    for tax, c in [('us-gaap', 'Assets'), ('ifrs-full', 'Assets'), ('us-gaap', 'Revenues'), ('ifrs-full', 'Revenue')]:
        u = facts.get(tax, {}).get(c, {}).get('units', {})
        for k in u:
            if '/' not in k and k != 'shares' and k != 'pure':
                return k
    return 'USD'


def series(facts, item, currency):
    """All facts for one item: {(start,end): rec} (durations) or {end: rec} (instants).
    Latest-filed value wins; differing earlier values are kept as restatements."""
    kind, concepts = ITEMS[item]
    out, restated = {}, []
    for tax, concept in concepts:
        node = facts.get(tax, {}).get(concept)
        if not node:
            continue
        unit = pick_unit(node.get('units', {}), item, currency)
        if not unit:
            continue
        for f in node['units'][unit]:
            if f.get('form') not in FORMS_ALL or f.get('val') is None:
                continue
            key = (f.get('start'), f['end']) if kind == D else f['end']
            if kind == D and not f.get('start'):
                continue
            rec = {'v': f['val'], 'c': f'{tax}:{concept}', 'u': unit, 'filed': f.get('filed'), 'form': f['form'], 'accn': f.get('accn'), 'fy': f.get('fy'), 'fp': f.get('fp')}
            prev = out.get(key)
            if prev is None:
                out[key] = rec
            elif prev['c'] == rec['c']:
                if (rec['filed'] or '') > (prev['filed'] or ''):
                    if prev['v'] and abs(rec['v'] - prev['v']) > abs(prev['v']) * 0.005:
                        restated.append({'item': item, 'period': key if kind == I else list(key), 'old': prev['v'], 'oldFiled': prev['filed'], 'new': rec['v'], 'newFiled': rec['filed']})
                    out[key] = rec
            # a lower-priority concept never overrides a higher-priority one for the same period
    return out, restated


def build_periods(facts, currency):
    """Fiscal years from annual revenue/net income/assets facts in annual reports."""
    years = {}
    for item in ('revenue', 'netIncome', 'operatingCashFlow'):
        s, _ = series(facts, item, currency)
        for (start, end), r in s.items():
            if 350 <= days(start, end) <= 380 and r['form'] in FORMS_ANNUAL:
                years.setdefault(end, start)
    ends = sorted(years)
    # drop overlapping (e.g. transition periods): keep periods whose end is >300 days apart
    clean = []
    for e in ends:
        if not clean or days(clean[-1], e) > 300:
            clean.append(e)
        else:
            clean[-1] = e
    return [(years[e], e) for e in clean]


def add_days(d, n):
    return (dt.date.fromisoformat(d) + dt.timedelta(days=n)).isoformat()


def quarters_for(fy_list):
    """Quarter boundaries are taken from reported 3/6/9-month facts, so they follow each company's fiscal calendar."""
    return fy_list


def discrete_quarters(s, fy_start, fy_end):
    """Return {(qstart,qend): (value, derived, sources)} for one fiscal year of a flow item."""
    res = {}
    cum = {}  # end -> rec for facts starting at fy_start
    three = {}
    for (start, end), r in s.items():
        if end <= fy_start or end > fy_end or start < fy_start:
            continue
        d = days(start, end)
        if start == fy_start:
            cum[end] = (d, r)
        if 80 <= d <= 100:
            three[(start, end)] = r
    # reported three-month figures first
    for k, r in three.items():
        res[k] = (r['v'], False, [r])
    ordered = sorted(cum.items())  # by end date
    prev_end, prev_val, prev_rec = None, None, None
    for end, (d, r) in ordered:
        if prev_end is None:
            if 80 <= d <= 100:
                res.setdefault((fy_start, end), (r['v'], False, [r]))
            prev_end, prev_val, prev_rec = end, r['v'], r
            continue
        q = (add_days(prev_end, 1), end)
        if q not in res and not any(abs(days(k[1], end)) <= 5 and abs(days(k[0], q[0])) <= 5 for k in res):
            res[q] = (r['v'] - prev_val, True, [r, prev_rec])
        prev_end, prev_val, prev_rec = end, r['v'], r
    return res


def build(sym, cik, facts_json, sub):
    facts = facts_json.get('facts', {})
    currency = detect_currency(facts)
    fys = build_periods(facts, currency)[-10:]
    ser, restated = {}, []
    for item in ITEMS:
        s, rs = series(facts, item, currency)
        ser[item] = s; restated += rs

    def annual_val(item, start, end):
        s = ser[item]
        if ITEMS[item][0] == I:
            r = s.get(end)
            return r
        r = s.get((start, end))
        if r:
            return r
        for (a, b), rr in s.items():  # tolerate a day or two of difference in the period start
            if b == end and abs(days(a, start)) <= 7:
                return rr
        return None

    annual = {'periods': [], 'items': {}, 'src': {}}
    for start, end in fys:
        annual['periods'].append({'start': start, 'end': end, 'label': 'FY ' + fy_label(end, sub)})
    for item in ITEMS:
        vals, srcs = [], []
        for start, end in fys:
            r = annual_val(item, start, end)
            vals.append(r['v'] if r else None)
            srcs.append(src_of(r, cik) if r else None)
        annual['items'][item] = vals; annual['src'][item] = srcs

    # quarters: discrete periods inside each fiscal year, plus the current, unfinished year
    q_map = {}
    fy_spans = list(fys)
    if fys:
        nxt_start = add_days(fys[-1][1], 1)
        fy_spans.append((nxt_start, add_days(nxt_start, 371)))
    for item in ITEMS:
        kind = ITEMS[item][0]
        if kind == I:
            continue
        for fs, fe in fy_spans:
            if item in FLOW:
                dq = discrete_quarters(ser[item], fs, fe)
            else:  # per-share and share counts: reported three-month values only
                dq = {k: (r['v'], False, [r]) for k, r in ser[item].items() if k[0] >= fs and k[1] <= fe and 80 <= days(*k) <= 100}
            for k, val in dq.items():
                q_map.setdefault(k, {})[item] = val
        # annual derivation for the fourth quarter: FY minus nine months
        if item in FLOW:
            for fs, fe in fys:
                r_fy = annual_val(item, fs, fe)
                nine = next((rr for (a, b), rr in ser[item].items() if a == fs and 255 <= days(a, b) <= 290), None)
                if r_fy and nine:
                    k = (add_days(nine_end(ser[item], fs), 1), fe)
                    if not any(abs(days(kk[1], fe)) <= 5 for kk in q_map if item in q_map[kk] and 80 <= days(*kk) <= 100):
                        q_map.setdefault(k, {})[item] = (r_fy['v'] - nine['v'], True, [r_fy, nine])
    # keep only quarter-length periods, merge near-identical ends
    qkeys = sorted(k for k in q_map if 80 <= days(*k) <= 100)
    merged = []
    for k in qkeys:
        if merged and abs(days(merged[-1][1], k[1])) <= 5:
            for it, v in q_map[k].items():
                q_map[merged[-1]].setdefault(it, v)
            continue
        merged.append(k)
    merged = merged[-12:]
    quarterly = {'periods': [{'start': a, 'end': b, 'label': q_label(b, fys)} for a, b in merged], 'items': {}, 'src': {}, 'derived': {}}
    for item in ITEMS:
        if ITEMS[item][0] == I:
            s = ser[item]
            vals = [s[b]['v'] if b in s else None for a, b in merged]
            srcs = [src_of(s[b], cik) if b in s else None for a, b in merged]
            der = [False] * len(merged)
        else:
            vals, srcs, der = [], [], []
            for k in merged:
                t = q_map.get(k, {}).get(item)
                vals.append(t[0] if t else None); der.append(bool(t and t[1])); srcs.append(src_of(t[2][0], cik) if t else None)
        quarterly['items'][item] = vals; quarterly['src'][item] = srcs; quarterly['derived'][item] = der

    for blk in (annual, quarterly):
        complete(blk)
    ttm = ttm_block(quarterly, annual)
    ttm_eps(ttm, ser['epsDiluted'], fys)
    metrics = {'annual': ratios(annual), 'quarterly': ratios(quarterly, quarterly=True)}
    checks = reconcile(annual, quarterly)
    shares = latest_shares(facts, ser)
    return currency, annual, quarterly, ttm, metrics, checks, restated, shares


def nine_end(s, fs):
    return max(b for (a, b) in s if a == fs and 255 <= days(a, b) <= 290)


def fy_label(end, sub):
    return end[:4]


def q_label(end, fys):
    for fs, fe in fys + ([(add_days(fys[-1][1], 1), add_days(fys[-1][1], 372))] if fys else []):
        if fs <= end <= fe:
            n = max(1, min(4, round(days(fs, end) / 91.3)))
            return f'Q{n} FY{fe[:4]}'
    return end


def src_of(r, cik):
    accn = (r.get('accn') or '').replace('-', '')
    return {'concept': r['c'], 'form': r['form'], 'filed': r['filed'], 'accn': r.get('accn'), 'url': f'https://www.sec.gov/Archives/edgar/data/{int(cik)}/{accn}/' if accn else None}


def complete(blk):
    """Fill calculable totals (gross profit, total debt, FCF, EBITDA ...) and mark them as calculated."""
    it, n = blk['items'], len(blk['periods'])
    calc = blk.setdefault('calc', {})

    def g(k, i):
        return it.get(k, [None] * n)[i]

    for k in ['grossProfitCalc', 'totalDebt', 'freeCashFlow', 'ebitda', 'ebit', 'netDebt', 'workingCapital', 'beginningCash', 'endingCash', 'liabilitiesCalc', 'tangibleEquity']:
        it.setdefault(k, [None] * n)
    for i in range(n):
        rev, cogs, gp = g('revenue', i), g('costOfRevenue', i), g('grossProfit', i)
        if gp is None and rev is not None and cogs is not None:
            it['grossProfit'][i] = rev - cogs; calc.setdefault('grossProfit', [False] * n)[i] = True
        dc = g('debtCurrent', i)
        if dc is None:
            parts = [g('ltdCurrent', i), g('commercialPaper', i), g('shortBorrowings', i)]
            dc = sum(p for p in parts if p is not None) if any(p is not None for p in parts) else None
        ltd = g('longTermDebt', i)
        if dc is not None or ltd is not None:
            it['totalDebt'][i] = (dc or 0) + (ltd or 0)
        it.setdefault('shortTermDebt', [None] * n)[i] = dc
        ocf, capex = g('operatingCashFlow', i), g('capex', i)
        if ocf is not None and capex is not None:
            it['freeCashFlow'][i] = ocf - abs(capex)
        oi, da = g('operatingIncome', i), g('depreciationAmortization', i)
        it['ebit'][i] = oi
        if oi is not None and da is not None:
            it['ebitda'][i] = oi + da
        cash, sti, td = g('cash', i), g('shortTermInvestments', i), it['totalDebt'][i]
        if td is not None and cash is not None:
            it['netDebt'][i] = td - cash - (sti or 0)
        ca, cl = g('currentAssets', i), g('currentLiabilities', i)
        if ca is not None and cl is not None:
            it['workingCapital'][i] = ca - cl
        ta, tl, eq, le = g('totalAssets', i), g('totalLiabilities', i), g('equity', i), g('liabilitiesAndEquity', i)
        if tl is None and le is not None and eq is not None:
            it['liabilitiesCalc'][i] = le - eq
        it['endingCash'][i] = g('cashInclRestricted', i)
        if i > 0:
            it['beginningCash'][i] = it['endingCash'][i - 1] if blk['periods'][i - 1]['end'] else None
        if eq is not None:
            it['tangibleEquity'][i] = eq - (g('goodwill', i) or 0) - (g('intangibles', i) or 0)


def div(a, b, pct=False, pos=True):
    if a is None or b is None or b == 0 or (pos and b < 0):
        return None
    v = a / b
    return round(v * 100, 2) if pct else round(v, 4)


def growth(cur, prev):
    if cur is None or prev is None or prev <= 0:
        return None
    return round((cur / prev - 1) * 100, 2)


def ratios(blk, quarterly=False):
    it, n = blk['items'], len(blk['periods'])
    out = {k: [None] * n for k in ['grossMargin', 'operatingMargin', 'ebitdaMargin', 'netMargin', 'fcfMargin', 'capexIntensity', 'cashConversion', 'revenueGrowth', 'grossProfitGrowth', 'operatingIncomeGrowth', 'ebitdaGrowth', 'netIncomeGrowth', 'epsGrowth', 'roe', 'roa', 'roic', 'roce', 'assetTurnover', 'interestCoverage', 'currentRatio', 'quickRatio', 'debtToEquity', 'netDebtToEbitda', 'equityRatio', 'payoutRatio', 'effectiveTaxRate', 'dividendGrowth', 'shareCountChange']}
    lag = 4 if quarterly else 1  # growth versus the same quarter a year earlier
    g = lambda k, i: it.get(k, [None] * n)[i] if 0 <= i < n else None
    for i in range(n):
        rev = g('revenue', i)
        out['grossMargin'][i] = div(g('grossProfit', i), rev, True)
        out['operatingMargin'][i] = div(g('operatingIncome', i), rev, True)
        out['ebitdaMargin'][i] = div(g('ebitda', i), rev, True)
        out['netMargin'][i] = div(g('netIncome', i), rev, True)
        out['fcfMargin'][i] = div(g('freeCashFlow', i), rev, True)
        capex = g('capex', i)
        out['capexIntensity'][i] = div(abs(capex) if capex is not None else None, rev, True)
        out['cashConversion'][i] = div(g('operatingCashFlow', i), g('netIncome', i))
        for k, src in [('revenueGrowth', 'revenue'), ('grossProfitGrowth', 'grossProfit'), ('operatingIncomeGrowth', 'operatingIncome'), ('ebitdaGrowth', 'ebitda'), ('netIncomeGrowth', 'netIncome'), ('epsGrowth', 'epsDiluted'), ('dividendGrowth', 'dividendPerShare')]:
            out[k][i] = growth(g(src, i), g(src, i - lag))
        sh, shp = g('sharesDiluted', i), g('sharesDiluted', i - lag)
        out['shareCountChange'][i] = growth(sh, shp)
        out['currentRatio'][i] = div(g('currentAssets', i), g('currentLiabilities', i))
        quick = None
        if g('cash', i) is not None and g('currentLiabilities', i):
            quick = (g('cash', i) or 0) + (g('shortTermInvestments', i) or 0) + (g('receivables', i) or 0)
        out['quickRatio'][i] = div(quick, g('currentLiabilities', i))
        out['debtToEquity'][i] = div(g('totalDebt', i), g('equity', i))
        out['equityRatio'][i] = div(g('equity', i), g('totalAssets', i), True)
        ebitda = g('ebitda', i)
        if not quarterly:
            out['netDebtToEbitda'][i] = div(g('netDebt', i), ebitda) if ebitda and ebitda > 0 else None
        tax, pre = g('incomeTax', i), g('pretaxIncome', i)
        etr = div(tax, pre) if pre and pre > 0 else None
        out['effectiveTaxRate'][i] = round(etr * 100, 2) if etr is not None else None
        ie = g('interestExpense', i)
        out['interestCoverage'][i] = div(g('operatingIncome', i), abs(ie) if ie else None)
        dp, ni = g('dividendsPaid', i), g('netIncome', i)
        out['payoutRatio'][i] = div(abs(dp) if dp is not None else None, ni, True) if ni and ni > 0 else None
        if quarterly:
            continue  # return ratios on quarterly figures would need annualising: annual only
        avg = lambda k: (g(k, i) + g(k, i - 1)) / 2 if g(k, i) is not None and g(k, i - 1) is not None else None
        out['roe'][i] = div(ni, avg('equity'), True)
        out['roa'][i] = div(ni, avg('totalAssets'), True)
        out['assetTurnover'][i] = div(rev, avg('totalAssets'))
        ebit = g('operatingIncome', i)
        if ebit is not None and etr is not None and 0 <= etr <= 0.6:
            nopat = ebit * (1 - etr)
            ic = lambda j: (g('equity', j) + (g('totalDebt', j) or 0) - (g('cash', j) or 0)) if g('equity', j) is not None else None
            ic_avg = (ic(i) + ic(i - 1)) / 2 if ic(i) is not None and ic(i - 1) is not None else None
            out['roic'][i] = div(nopat, ic_avg, True)
        ce = lambda j: (g('totalAssets', j) - g('currentLiabilities', j)) if g('totalAssets', j) is not None and g('currentLiabilities', j) is not None else None
        ce_avg = (ce(i) + ce(i - 1)) / 2 if ce(i) is not None and ce(i - 1) is not None else None
        out['roce'][i] = div(ebit, ce_avg, True)
    return out


def ttm_block(q, a):
    """Trailing twelve months: sum of the last four discrete quarters, only when all four exist and are consecutive."""
    per, it, n = q['periods'], q['items'], len(q['periods'])
    out = {'periods': [], 'items': {}, 'method': 'Sum of the four most recent discrete quarters (fourth quarter = annual minus nine months where not reported separately).'}
    if n < 4:
        return out
    last4 = per[-4:]
    ok = all(70 <= days(last4[j]['end'], last4[j + 1]['end']) <= 110 for j in range(3))
    if not ok:
        return out
    out['periods'] = [p['label'] for p in last4]
    out['end'] = last4[-1]['end']
    for k in list(it):
        if k in FLOW or k in ('grossProfit', 'freeCashFlow', 'ebitda', 'ebit'):
            vals = it[k][-4:]
            out['items'][k] = sum(vals) if all(v is not None for v in vals) else None
        elif ITEMS.get(k, (None,))[0] == I or k in ('totalDebt', 'netDebt', 'workingCapital', 'tangibleEquity', 'shortTermDebt'):
            out['items'][k] = it[k][-1]
    eps = it.get('epsDiluted', [None] * n)[-4:]
    out['items']['epsDiluted'] = round(sum(eps), 4) if all(v is not None for v in eps) else None
    out['epsMethod'] = 'Sum of four reported quarterly diluted EPS figures' if out['items']['epsDiluted'] is not None else 'Unavailable: a quarterly EPS figure is not reported separately (often the fourth quarter)'
    return out


def ttm_eps(ttm, s, fys):
    """TTM diluted EPS = last full-year EPS + current year-to-date EPS − prior-year same-period EPS.
    Quarterly EPS cannot be derived by subtraction (share counts change), so this standard
    approximation is used and labelled."""
    if not fys or not ttm.get('end'):
        return
    fs, fe = fys[-1]
    if ttm['end'] == fe or abs(days(ttm['end'], fe)) <= 5:
        r = s.get((fs, fe)) or next((v for (a, b), v in s.items() if b == fe and 350 <= days(a, b) <= 380), None)
        if r:
            ttm['items']['epsDiluted'] = r['v']; ttm['epsMethod'] = 'Latest fiscal-year diluted EPS (the latest quarter closes the fiscal year)'
        return
    cur_start = add_days(fe, 1)
    ytd = next((v for (a, b), v in s.items() if abs(days(a, cur_start)) <= 7 and abs(days(b, ttm['end'])) <= 5), None)
    fy = s.get((fs, fe)) or next((v for (a, b), v in s.items() if b == fe and 350 <= days(a, b) <= 380), None)
    if not (ytd and fy):
        return
    dur = days(cur_start, ttm['end'])
    prior = next((v for (a, b), v in s.items() if abs(days(a, fs)) <= 7 and abs(days(fs, b) - dur) <= 7), None)
    if prior:
        ttm['items']['epsDiluted'] = round(fy['v'] + ytd['v'] - prior['v'], 4)
        ttm['epsMethod'] = 'Fiscal-year diluted EPS + current year-to-date EPS − prior-year year-to-date EPS (standard approximation)'


def reconcile(a, q):
    out = []
    for blk, name in ((a, 'annual'), (q, 'quarterly')):
        it = blk['items']
        for i, p in enumerate(blk['periods']):
            ta, le = it['totalAssets'][i], it['liabilitiesAndEquity'][i]
            if ta is not None and le is not None:
                out.append({'check': 'Total assets = total liabilities and equity', 'period': p['label'], 'block': name, 'status': 'pass' if abs(ta - le) <= max(1, abs(ta) * 0.001) else 'fail', 'detail': f'{ta} vs {le}'})
            rev, cogs, gp = it['revenue'][i], it['costOfRevenue'][i], it['grossProfit'][i]
            calc = blk.get('calc', {}).get('grossProfit', [False] * len(blk['periods']))[i]
            if rev is not None and cogs is not None and gp is not None and not calc:
                out.append({'check': 'Gross profit = revenue − cost of revenue', 'period': p['label'], 'block': name, 'status': 'pass' if abs(rev - cogs - gp) <= max(1, abs(gp) * 0.01) else 'flag', 'detail': f'reported {gp}, calculated {rev - cogs}'})
    return out


def latest_shares(facts, ser):
    """Shares outstanding from the cover page (dei), else the balance sheet. Multi-class totals are summed per date."""
    node = facts.get('dei', {}).get('EntityCommonStockSharesOutstanding', {}).get('units', {}).get('shares', [])
    by = {}
    for f in node:
        by.setdefault(f['end'], {})[f.get('accn')] = f
    if by:
        end = max(by)
        recs = list(by[end].values())
        latest = max(recs, key=lambda r: r.get('filed') or '')
        same = [r for r in recs if r.get('accn') == latest.get('accn')]
        return {'value': sum(r['val'] for r in same), 'date': end, 'concept': 'dei:EntityCommonStockSharesOutstanding', 'filed': latest.get('filed'), 'form': latest.get('form'), 'classes': len(same)}
    s = ser.get('sharesOutstandingBS', {})
    if s:
        end = max(s)
        return {'value': s[end]['v'], 'date': end, 'concept': s[end]['c'], 'filed': s[end]['filed'], 'form': s[end]['form'], 'classes': 1}
    return None


# ---------------------------------------------------------------- segment / KPI extraction from XBRL instances
REV_CONCEPTS = {'RevenueFromContractWithCustomerExcludingAssessedTax', 'Revenues', 'RevenueFromContractWithCustomerIncludingAssessedTax', 'Revenue', 'SalesRevenueNet'}
SEG_CONCEPTS = REV_CONCEPTS | {'OperatingIncomeLoss', 'ProfitLossFromOperatingActivities'}
AXIS_LABEL = {'ProductOrServiceAxis': 'Revenue by product or service', 'StatementBusinessSegmentsAxis': 'By business segment', 'StatementGeographicalAxis': 'By geography', 'SegmentReportingInformationBySegmentAxis': 'By business segment'}
XL = '{http://www.w3.org/1999/xlink}'


def pretty(qname):
    local = qname.split(':')[-1]
    local = re.sub(r'(Member|Axis)$', '', local)
    return re.sub(r'(?<=[a-z0-9])(?=[A-Z])', ' ', local).strip()


def labels_from(lab_xml):
    if not lab_xml:
        return {}
    root = ET.fromstring(lab_xml)
    locs, res, arcs = {}, {}, []
    for el in root.iter():
        tag = el.tag.split('}')[-1]
        if tag == 'loc':
            locs[el.get(XL + 'label')] = (el.get(XL + 'href') or '').split('#')[-1]
        elif tag == 'label':
            role = el.get(XL + 'role') or ''
            if role.endswith('/label'):
                res[el.get(XL + 'label')] = (el.text or '').strip()
        elif tag == 'labelArc':
            arcs.append((el.get(XL + 'from'), el.get(XL + 'to')))
    out = {}
    for f, t in arcs:
        if f in locs and t in res:
            out[locs[f]] = re.sub(r'\s*\[(Member|Axis|Domain)\]\s*$', '', res[t])
    return out


def segments_from_filing(cik, accn, form, filing_date, primary):
    acc = accn.replace('-', '')
    base = f'https://www.sec.gov/Archives/edgar/data/{int(cik)}/{acc}/'
    idx = get(base + 'index.json')
    if not idx:
        return []
    names = [x['name'] for x in idx.get('directory', {}).get('item', [])]
    inst = next((n for n in names if n.endswith('_htm.xml')), None) or next((n for n in names if n.endswith('.xml') and not re.search(r'(_cal|_def|_lab|_pre|FilingSummary|^R\d+)', n)), None)
    lab = next((n for n in names if n.endswith('_lab.xml')), None)
    if not inst:
        return []
    raw = get(base + inst, as_json=False)
    labels = labels_from(get(base + lab, as_json=False)) if lab else {}
    root = ET.fromstring(raw)
    ctx = {}
    for c in root.iter():
        if c.tag.split('}')[-1] != 'context':
            continue
        start = end = None; dims = []
        for el in c.iter():
            t = el.tag.split('}')[-1]
            if t == 'startDate': start = el.text.strip()
            elif t in ('endDate', 'instant'): end = el.text.strip()
            elif t == 'explicitMember': dims.append((el.get('dimension'), el.text.strip()))
        ctx[c.get('id')] = (start, end, dims)
    groups = {}
    totals = {}
    for el in root:
        tag = el.tag.split('}')[-1]
        if tag not in SEG_CONCEPTS or el.text is None:
            continue
        c = ctx.get(el.get('contextRef'))
        if not c or not c[0]:
            continue
        start, end, dims = c
        d = days(start, end)
        kind = 'annual' if 350 <= d <= 380 else 'quarter' if 80 <= d <= 100 else None
        if not kind:
            continue
        try:
            val = float(el.text)
        except ValueError:
            continue
        unit = el.get('unitRef')
        dims2 = [x for x in dims if not (x[0].endswith('ConsolidationItemsAxis') and x[1].endswith('OperatingSegmentsMember'))]
        concept = 'revenue' if tag in REV_CONCEPTS else 'operatingIncome'
        if not dims:
            totals.setdefault((concept, start, end), val)
            continue
        if len(dims2) != 1:
            continue
        axis, member = dims2[0]
        key = (concept, axis, start, end, kind)
        groups.setdefault(key, {})
        groups[key].setdefault(member, (val, tag, unit))
    out = []
    for (concept, axis, start, end, kind), mem in groups.items():
        if len(mem) < 2:
            continue
        ax_local = axis.split(':')[-1]
        members = [{'member': m, 'label': labels.get(m.replace(':', '_'), pretty(m)), 'value': v[0], 'unit': v[2], 'element': v[1]} for m, v in mem.items()]
        members.sort(key=lambda x: -abs(x['value']))
        total = totals.get((concept, start, end))
        s = sum(x['value'] for x in members)
        note = None
        if total and abs(s - total) > abs(total) * 0.01:
            for m in members:  # a member that is a subtotal of the others (e.g. "Products" next to iPhone, Mac, iPad)
                if abs((s - m['value']) - total) <= abs(total) * 0.01:
                    m['subtotal'] = True; note = f"{m['label']} is a subtotal of other members"; s -= m['value']; break
        out.append({'note': note,'metric': ('Revenue' if concept == 'revenue' else 'Operating income') + ' — ' + labels.get(axis.replace(':', '_'), AXIS_LABEL.get(ax_local, pretty(axis))),
                    'concept': concept, 'axis': axis, 'period': {'start': start, 'end': end, 'type': kind}, 'form': form, 'filed': filing_date,
                    'url': base + primary, 'members': members, 'unit': members[0]['unit'],
                    'reconciles': (abs(s - total) <= abs(total) * 0.01) if total else None, 'consolidatedTotal': total, 'extracted': TODAY})
    # keep the most recent period per (concept, axis, kind)
    best = {}
    for g in out:
        k = (g['concept'], g['axis'], g['period']['type'])
        if k not in best or g['period']['end'] > best[k]['period']['end']:
            best[k] = g
    return sorted(best.values(), key=lambda g: (g['concept'] != 'revenue', g['period']['type'] != 'annual', g['axis']))


# ---------------------------------------------------------------- main
def coverage(doc):
    a, ttm = doc['annual'], doc['ttm']
    def has(block, item, need=2):
        vals = block['items'].get(item) or []
        return sum(v is not None for v in vals) >= need
    calc = lambda ok: 'Calculated' if ok else 'Unavailable'
    av = lambda ok: 'Available' if ok else 'Unavailable'
    cov = {
        'Income statement': av(has(a, 'revenue') and has(a, 'netIncome')),
        'Balance sheet': av(has(a, 'totalAssets') and has(a, 'equity')),
        'Cash flow statement': av(has(a, 'operatingCashFlow')),
        'Historical revenue': av(has(a, 'revenue', 3)),
        'Historical EPS': av(has(a, 'epsDiluted', 3)),
        'Quarterly statements': av(sum(v is not None for v in doc['quarterly']['items'].get('revenue', [])) >= 4),
        'Trailing twelve months': calc(bool(ttm.get('items', {}).get('revenue'))),
        'Free cash flow': calc(has(a, 'freeCashFlow', 1)),
        'EBITDA': calc(has(a, 'ebitda', 1)),
        'Shares outstanding': av(bool(doc.get('shares'))),
        'Segment or product revenue': av(any(s['concept'] == 'revenue' and 'Geograph' not in s['axis'] for s in doc['segments'])),
        'Geographical revenue': av(any(s['concept'] == 'revenue' and 'Geograph' in s['axis'] for s in doc['segments'])),
        'Dividends per share': av(has(a, 'dividendPerShare', 1)),
        'Analyst estimates': 'Unavailable',
        'Forward P/E': 'Unavailable',
    }
    return cov


def main(limit=None):
    if '@' not in UA:
        raise RuntimeError('SEC needs a real contact email: set the repository variable SEC_CONTACT_EMAIL in GitHub (Settings > Secrets and variables > Actions > Variables)')
    os.makedirs(OUT, exist_ok=True)
    markets = json.load(open(os.path.join(ROOT, 'markets.json')))
    universe = [s for s in markets['stocks'] if s['m'] == 'US']
    if limit:
        universe = [s for s in universe if s['t'] in limit]
    tickers = get('https://www.sec.gov/files/company_tickers.json')
    by_ticker = {v['ticker'].upper(): v for v in tickers.values()}
    state_path = os.path.join(OUT, '_state.json')
    state = json.load(open(state_path)) if os.path.exists(state_path) else {}
    index = json.load(open(os.path.join(OUT, 'index.json'))) if os.path.exists(os.path.join(OUT, 'index.json')) else {'companies': {}}
    for s in universe:
        sym = s['t']
        sec_t = sym.replace('.', '-')
        ent = by_ticker.get(sec_t)
        if not ent:
            index['companies'][sym] = {'status': 'not found in SEC ticker list'}
            continue
        cik = str(ent['cik_str']).zfill(10)
        try:
            sub = get(f'https://data.sec.gov/submissions/CIK{cik}.json')
            recent = sub['filings']['recent']
            filings = [dict(form=recent['form'][i], filed=recent['filingDate'][i], accn=recent['accessionNumber'][i], doc=recent['primaryDocument'][i], desc=recent.get('primaryDocDescription', [''] * len(recent['form']))[i], report=recent.get('reportDate', [''] * len(recent['form']))[i]) for i in range(len(recent['form']))]
            fin = [f for f in filings if f['form'] in FORMS_ALL]
            latest_accn = fin[0]['accn'] if fin else None
            path = os.path.join(OUT, sym + '.json')
            if state.get(sym, {}).get('accn') == latest_accn and os.path.exists(path) and not os.environ.get('FORCE'):
                print(sym, 'unchanged', latest_accn); continue
            facts = get(f'https://data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json')
            if not facts:
                index['companies'][sym] = {'status': 'no XBRL company facts'}; continue
            currency, annual, quarterly, ttm, metrics, checks, restated, shares = build(sym, cik, facts, sub)
            segs = []
            for form_set in (FORMS_ANNUAL, {'10-Q'}):
                f = next((x for x in fin if x['form'] in form_set), None)
                if f:
                    try:
                        segs += segments_from_filing(cik, f['accn'], f['form'], f['filed'], f['doc'])
                    except Exception as e:  # a malformed instance must not stop the run
                        print(sym, 'segment extraction failed', f['accn'], e)
            seen = set(); segments = []
            for g in segs:
                k = (g['concept'], g['axis'], g['period']['type'])
                if k in seen: continue
                seen.add(k); segments.append(g)
            addr = (sub.get('addresses') or {}).get('business') or {}
            doc = {
                'sym': sym, 'cik': cik, 'name': sub.get('name') or ent['title'], 'tickers': sub.get('tickers'), 'exchanges': sub.get('exchanges'),
                'sic': sub.get('sic'), 'industry': sub.get('sicDescription'), 'fiscalYearEnd': sub.get('fiscalYearEnd'), 'stateOfIncorporation': sub.get('stateOfIncorporationDescription') or sub.get('stateOfIncorporation'),
                'headquarters': ', '.join(x for x in [addr.get('city'), addr.get('stateOrCountryDescription') or addr.get('stateOrCountry')] if x) or None,
                'website': sub.get('website') or None, 'filerCategory': sub.get('category'), 'entityType': sub.get('entityType'),
                'currency': currency, 'retrieved': NOW,
                'sources': {'submissions': f'https://data.sec.gov/submissions/CIK{cik}.json', 'companyfacts': f'https://data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json', 'edgar': f'https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK={cik}'},
                'shares': shares, 'annual': annual, 'quarterly': quarterly, 'ttm': ttm, 'metrics': metrics, 'segments': segments,
                'checks': checks, 'restated': restated[-40:],
                'filings': [{'form': f['form'], 'filed': f['filed'], 'report': f['report'], 'desc': f['desc'], 'url': f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/{f['accn'].replace('-', '')}/{f['doc']}"} for f in filings if f['form'] in FORMS_ALL | {'8-K', '6-K', 'DEF 14A'}][:30],
            }
            doc['coverage'] = coverage(doc)
            json.dump(doc, open(path, 'w'), separators=(',', ':'), allow_nan=False)
            state[sym] = {'accn': latest_accn, 'built': NOW}
            index['companies'][sym] = {'status': 'ok', 'name': doc['name'], 'cik': cik, 'currency': currency, 'latestFiling': fin[0]['form'] + ' ' + fin[0]['filed'] if fin else None, 'coverage': doc['coverage'], 'built': NOW}
            print(sym, 'ok', currency, len(annual['periods']), 'years', len(quarterly['periods']), 'quarters', len(segments), 'segment tables', sum(c['status'] != 'pass' for c in checks), 'flags')
        except Exception as e:
            print(sym, 'FAILED', repr(e))
            index['companies'][sym] = {'status': 'error: ' + str(e)[:200]}
    index['updated'] = NOW; index['requests'] = REQUESTS[0]
    index['source'] = 'SEC EDGAR (data.sec.gov), free and keyless; built by source/data-scripts/build_fundamentals.py'
    json.dump(index, open(os.path.join(OUT, 'index.json'), 'w'), indent=1)
    json.dump(state, open(state_path, 'w'), indent=1)
    print('requests', REQUESTS[0])


if __name__ == '__main__':
    main(set(sys.argv[1:]) or None)
