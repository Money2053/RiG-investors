"""Build data/news.json, the news-portal snapshot used when the live sheet cannot be read.

Input: three JSON files saved from the Google Sheet (Sheets API get_values results):
    News!A1:AV18, Earnings!A1:E140, Macro!A1:F22
Usage:
    python build_news.py news.json earnings.json macro.json ../../data/news.json

The page (source/app/src/news/data.ts) does all interpretation itself, so the snapshot only
keeps the raw grids plus a timestamp. Rows without content are dropped to keep it small.
"""
import json
import sys
from datetime import datetime, timezone


def grid(path):
    with open(path, encoding='utf-8') as f:
        j = json.load(f)
    v = j.get('values') or j.get('content', {}).get('values') or []
    return [[str(c) for c in r] for r in v]


def main(news_p, earn_p, macro_p, out_p):
    news = grid(news_p)
    earnings = [r for r in grid(earn_p) if r and r[0]]
    macro = grid(macro_p)
    if len(news) < 3:
        sys.exit('News tab looks empty; keeping the old snapshot.')
    # trim long feed summaries
    news = [[c[:400] for c in r] for r in news]
    out = {'asof': datetime.now(timezone.utc).isoformat(timespec='seconds'),
           'source': 'Google Sheet "RiG Investors – public website data": tabs News, Earnings, Macro',
           'raw': {'news': news, 'earnings': earnings, 'macro': macro}}
    with open(out_p, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    dated = sum(1 for r in earnings[1:] if len(r) > 4 and r[4])
    print(f'news.json: {len(news) - 2} feed rows, {len(earnings) - 1} stocks ({dated} with a report date)')


if __name__ == '__main__':
    main(*sys.argv[1:5])
