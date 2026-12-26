"""Read tabs of the RiG Google Sheet without any API key.

The sheet is shared as "Anyone with the link: View", so each tab can be downloaded as CSV from
    https://docs.google.com/spreadsheets/d/<ID>/export?format=csv&gid=<GID>
The CSV holds the displayed (formatted) values, the same as the Sheets API's default
FORMATTED_VALUE, so the existing build scripts can read it unchanged. `values()` returns the
same shape as a Sheets API values.get result: a list of rows, trailing empty cells and rows removed.
"""
import os
import csv, io, re, time, urllib.request, urllib.error

SHEET_ID = '1hjo5mjIxOV5JFsRx2A0Vgww3Pao6o_mOswtXhDwpaqg'
GIDS = {  # tab name -> gid (from the sheet's metadata)
    'Top 20': 0, 'Data': 2, 'Hist': 12, 'Markets': 738244780, 'HistOHLCV': 1903608691,
    'GoldLive': 24425077, 'Live': 1377440290, 'News': 803875361, 'Earnings': 407750840, 'Macro': 975720347,
}
UA = 'RiG Investors data pipeline (github.com/Money2053/RiG-investors)'


def col_index(letters):
    n = 0
    for ch in letters.upper():
        n = n * 26 + ord(ch) - 64
    return n - 1


def parse_range(a1):
    """'A4:Z24' -> (row0, col0, row1, col1), zero-based and inclusive."""
    m = re.fullmatch(r'([A-Z]+)(\d+):([A-Z]+)(\d+)', a1.upper())
    if not m:
        raise ValueError('bad range ' + a1)
    return int(m[2]) - 1, col_index(m[1]), int(m[4]) - 1, col_index(m[3])


# The owner's own sheet with the weekly MarketScreener levels. Its ID is not kept in this public repo:
# it comes from the GitHub secret LEVELS_SHEET_ID.
LEVELS_SHEET_ID = os.environ.get('LEVELS_SHEET_ID', '')
LEVELS_GIDS = {'Swedish Banks': 4, 'US Top 20 Levels': 5}


def download(tab, retries=3, sheet_id=None, gid=None):
    url = f'https://docs.google.com/spreadsheets/d/{sheet_id or SHEET_ID}/export?format=csv&gid={GIDS[tab] if gid is None else gid}'
    last = None
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                body = r.read().decode('utf-8')
            if body.lstrip().startswith('<'):
                raise RuntimeError('got an HTML page instead of CSV: is the sheet still shared by link?')
            return list(csv.reader(io.StringIO(body)))
        except (urllib.error.URLError, RuntimeError, TimeoutError) as e:
            last = e
            time.sleep(3 * (i + 1))
    raise RuntimeError(f'could not download tab {tab}: {last}')


def crop(rows, a1):
    r0, c0, r1, c1 = parse_range(a1)
    out = []
    for row in rows[r0:r1 + 1]:
        cells = row[c0:c1 + 1]
        while cells and cells[-1] == '':
            cells.pop()
        out.append(cells)
    while out and not out[-1]:
        out.pop()
    return out


def values(tab, a1):
    return crop(download(tab), a1)


def level_values(tab, a1):
    return crop(download(tab, sheet_id=LEVELS_SHEET_ID, gid=LEVELS_GIDS[tab]), a1)


ERROR_CELLS = ('#N/A', '#REF!', '#ERROR!', '#VALUE!', 'Loading...')


def error_share(rows):
    """Share of non-empty cells that are spreadsheet errors (e.g. Google blocking historical data in exports)."""
    cells = [c for r in rows for c in r if c != '']
    if not cells:
        return 1.0
    return sum(1 for c in cells if c.startswith(ERROR_CELLS)) / len(cells)
