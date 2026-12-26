// RiG Investors on Cloudflare: serves the static site and stores sign-ups.
//
//   POST /api/signup   save a sign-up (JSON: name, email, country, level, interests, heard, message, consent)
//   GET  /api/signups  list sign-ups for the site owner; needs the ADMIN_KEY secret
//                      (open /api/signups in a browser for a password form, or send Authorization: Bearer <key>;
//                       the key is never accepted in the URL, so it cannot leak into logs or browser history)
//   GET  /api/providers, /api/quote/:sym, /api/profile/:sym, /api/estimates/:sym   free data-provider adapters (worker/providers.js)
//   GET  /api/intraday?sym=&tf=, /api/crypto?sym=&tf=   intraday candles for Chartogram (worker/intraday.js;
//                      recorded every 5 minutes by the scheduled handler below)
//   GET  /api/news     latest market headlines from free RSS feeds (Google News USA / Sweden / India,
//                      Federal Reserve, Riksbank, Reserve Bank of India), cached for 10 minutes
//
// Sign-ups live in a SQLite-backed Durable Object, so no database needs to be created by hand.
// Set the ADMIN_KEY secret in the Cloudflare dashboard: Workers & Pages → rig-investors →
// Settings → Variables and Secrets → Add → type Secret, name ADMIN_KEY.
import { DurableObject } from 'cloudflare:workers'
import { providers } from './providers.js'
import { intraday, recordLive } from './intraday.js'
export { UsageStore } from './providers.js'
export { IntradayStore } from './intraday.js'

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
})

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (url.pathname === '/api/news') return news(request)
    if (/^\/api\/(providers|quote|profile|estimates)(\/|$)/.test(url.pathname)) return providers(request, env, ctx)
    if (/^\/api\/(intraday|crypto)(\/|$)/.test(url.pathname)) return intraday(request, env, ctx)
    if (url.pathname.startsWith('/api/')) {
      const stub = env.SIGNUPS.get(env.SIGNUPS.idFromName('all'))
      return stub.fetch(request)
    }
    return env.ASSETS.fetch(request)
  },
  // every 5 minutes: record the Live tab's prices for intraday candles (worker/intraday.js)
  async scheduled(event, env, ctx) {
    ctx.waitUntil(recordLive(env).catch(e => console.log('intraday recorder:', e.message)))
  }
}

// ---------- news ----------
const GN = (q, hl = 'en-US', gl = 'US', ceid = 'US:en') => `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=${hl}&gl=${gl}&ceid=${ceid}`
const FEEDS = [
  ['us', 'USA markets', GN('stock market OR "S&P 500" OR Nasdaq OR "Dow Jones" when:2d')],
  ['se', 'Sweden markets', GN('Stockholmsbörsen OR OMXS30 OR börsen when:2d', 'sv', 'SE', 'SE:sv')],
  ['in', 'India markets', GN('Sensex OR Nifty OR "stock market" when:2d', 'en-IN', 'IN', 'IN:en')],
  ['earn', 'Earnings', GN('earnings results quarter stock when:3d')],
  ['fed', 'Federal Reserve', 'https://www.federalreserve.gov/feeds/press_all.xml'],
  ['rb', 'Riksbank', 'https://www.riksbank.se/en-gb/rss/press-releases/'],
  ['rbi', 'Reserve Bank of India', 'https://www.rbi.org.in/pressreleases_rss.xml'],
  ['macro', 'Economy and rates', GN('inflation OR "interest rates" OR "central bank" economy when:3d')],
]
const decode = t => String(t ?? '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const tag = (x, n) => { const m = x.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`, 'i')); return m ? decode(m[1]) : '' }

async function feedItems(url, max) {
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 RiG-Investors-news' }, cf: { cacheTtl: 600 } })
  if (!r.ok) return []
  const xml = await r.text()
  return [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)].slice(0, max).map(m => {
    const x = m[0]
    return [tag(x, 'title'), tag(x, 'link'), tag(x, 'pubDate') || tag(x, 'dc:date'), tag(x, 'description').slice(0, 400)]
  })
}

async function news(request) {
  const cache = caches.default
  const key = new Request(new URL('/api/news', request.url).toString())
  const hit = await cache.match(key)
  if (hit) return hit
  const lists = await Promise.all(FEEDS.map(([k, , u]) => feedItems(u, ['fed', 'rb', 'rbi'].includes(k) ? 10 : 15).catch(() => [])))
  // same grid as the Google Sheet "News" tab: 6 columns per feed, row 1 key|label, row 2 url, rows 3+ items
  const rows = [[], []]
  FEEDS.forEach(([k, l, u], i) => {
    rows[0].push(`${k}|${l}`, '', '', '', '', ''); rows[1].push(u, '', '', '', '', '')
    lists[i].forEach((it, j) => { const r = (rows[j + 2] ??= []); while (r.length < i * 6) r.push(''); r.push(it[0], it[1], it[2], it[3], '', '') })
  })
  const res = new Response(JSON.stringify({ asof: new Date().toISOString(), values: rows }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=600' }
  })
  await cache.put(key, res.clone())
  return res
}

const clip = (v, n) => String(v ?? '').trim().slice(0, n)
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function sameKey(a, b) {
  if (!a || !b || a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

export class SignupStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.env = env
    this.sql = ctx.storage.sql
    this.sql.exec(`CREATE TABLE IF NOT EXISTS signups (
      email TEXT PRIMARY KEY, name TEXT, country TEXT, level TEXT, interests TEXT,
      heard TEXT, message TEXT, consent INTEGER, created TEXT, updated TEXT)`)
    this.sql.exec('CREATE TABLE IF NOT EXISTS hits (ip TEXT, at INTEGER)')
  }

  async fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === '/api/signup' && request.method === 'POST') return this.add(request)
    if (url.pathname === '/api/signups' && (request.method === 'GET' || request.method === 'POST')) return this.list(request, url)
    return json({ error: 'Not found.' }, 404)
  }

  async add(request) {
    const now = Date.now()
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
    this.sql.exec('DELETE FROM hits WHERE at < ?', now - 3600_000)
    const recent = this.sql.exec('SELECT COUNT(*) AS n FROM hits WHERE ip = ?', ip).one().n
    if (recent >= 10) return json({ error: 'Too many sign-ups from this connection. Please try again in an hour.' }, 429)
    this.sql.exec('INSERT INTO hits (ip, at) VALUES (?, ?)', ip, now)

    let b
    try { b = await request.json() } catch { return json({ error: 'The sign-up could not be read.' }, 400) }
    if (b.website) return json({ ok: true })                                   // bot trap
    const name = clip(b.name, 100), email = clip(b.email, 200).toLowerCase()
    if (name.length < 2) return json({ error: 'Please enter your name.' }, 400)
    if (!EMAIL.test(email)) return json({ error: 'Please enter a valid email address.' }, 400)
    if (b.consent !== true) return json({ error: 'Please agree that we can store your details.' }, 400)
    const interests = (Array.isArray(b.interests) ? b.interests : []).slice(0, 10).map(x => clip(x, 60)).join(', ')
    const at = new Date(now).toISOString()
    this.sql.exec(
      `INSERT INTO signups (email, name, country, level, interests, heard, message, consent, created, updated)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
       ON CONFLICT(email) DO NOTHING`,  // an existing sign-up is never overwritten by someone else typing the same email
      email, name, clip(b.country, 60), clip(b.level, 40), interests, clip(b.heard, 120), clip(b.message, 1000), at, at)
    return json({ ok: true })
  }

  async list(request, url) {
    const key = this.env.ADMIN_KEY
    if (url.searchParams.has('key')) return json({ error: 'For safety the key is not accepted in the address. Open /api/signups and type it in the form.' }, 400)
    let given = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''), format = url.searchParams.get('format')
    if (!given && request.method === 'POST') {
      const form = await request.formData().catch(() => null)
      given = String(form?.get('key') || ''); format = String(form?.get('format') || format || '')
    }
    if (!given && request.method === 'GET') return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sign-ups</title><body style="font:16px system-ui;max-width:420px;margin:40px auto;padding:0 16px"><h1 style="font-size:22px">Download sign-ups</h1><form method="post"><label>Admin key<br><input type="password" name="key" required autocomplete="current-password" style="width:100%;font-size:16px;padding:10px;margin:6px 0 14px"></label><label><input type="radio" name="format" value="csv" checked> Spreadsheet (CSV)</label> <label><input type="radio" name="format" value="json"> JSON</label><p><button style="font-size:16px;padding:10px 18px">Download</button></p></form>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } })
    if (!key) return json({ error: 'Set the ADMIN_KEY secret in Cloudflare to read sign-ups.' }, 403)
    // slow down key guessing: at most 10 wrong keys per connection per hour
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown', now = Date.now()
    this.sql.exec('CREATE TABLE IF NOT EXISTS fails (ip TEXT, at INTEGER)')
    this.sql.exec('DELETE FROM fails WHERE at < ?', now - 3600_000)
    if (this.sql.exec('SELECT COUNT(*) AS n FROM fails WHERE ip = ?', ip).one().n >= 10) return json({ error: 'Too many attempts. Try again in an hour.' }, 429)
    if (!sameKey(given, key)) { this.sql.exec('INSERT INTO fails (ip, at) VALUES (?, ?)', ip, now); return json({ error: 'Wrong key.' }, 401) }
    const rows = this.sql.exec('SELECT * FROM signups ORDER BY created DESC').toArray()
    if (format === 'csv') {
      const cols = ['created', 'updated', 'name', 'email', 'country', 'level', 'interests', 'heard', 'message']
      // values starting with = + - @ would run as formulas in Excel or Sheets: prefix them with an apostrophe
      const esc = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }
      const csv = [cols.join(','), ...rows.map(r => cols.map(c => esc(r[c])).join(','))].join('\n')
      return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="rig-signups.csv"', 'cache-control': 'no-store' } })
    }
    return json({ count: rows.length, signups: rows })
  }
}
