// RiG Investors on Cloudflare: serves the static site and stores sign-ups.
//
//   POST /api/signup   save a sign-up (JSON: name, email, country, level, interests, heard, message, consent)
//   GET  /api/signups  list sign-ups for the site owner; needs the ADMIN_KEY secret
//                      (Authorization: Bearer <key>, or ?key=<key>; add &format=csv for a spreadsheet)
//
// Sign-ups live in a SQLite-backed Durable Object, so no database needs to be created by hand.
// Set the ADMIN_KEY secret in the Cloudflare dashboard: Workers & Pages → rig-investors →
// Settings → Variables and Secrets → Add → type Secret, name ADMIN_KEY.
import { DurableObject } from 'cloudflare:workers'

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
})

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) {
      const stub = env.SIGNUPS.get(env.SIGNUPS.idFromName('all'))
      return stub.fetch(request)
    }
    return env.ASSETS.fetch(request)
  }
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
    if (url.pathname === '/api/signups' && request.method === 'GET') return this.list(request, url)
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
       ON CONFLICT(email) DO UPDATE SET name = excluded.name, country = excluded.country, level = excluded.level,
         interests = excluded.interests, heard = excluded.heard, message = excluded.message, updated = excluded.updated`,
      email, name, clip(b.country, 60), clip(b.level, 40), interests, clip(b.heard, 120), clip(b.message, 1000), at, at)
    return json({ ok: true })
  }

  async list(request, url) {
    const key = this.env.ADMIN_KEY
    const given = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '') || url.searchParams.get('key') || ''
    if (!key) return json({ error: 'Set the ADMIN_KEY secret in Cloudflare to read sign-ups.' }, 403)
    if (!sameKey(given, key)) return json({ error: 'Wrong key.' }, 401)
    const rows = this.sql.exec('SELECT * FROM signups ORDER BY created DESC').toArray()
    if (url.searchParams.get('format') === 'csv') {
      const cols = ['created', 'updated', 'name', 'email', 'country', 'level', 'interests', 'heard', 'message']
      const esc = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }
      const csv = [cols.join(','), ...rows.map(r => cols.map(c => esc(r[c])).join(','))].join('\n')
      return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="rig-signups.csv"', 'cache-control': 'no-store' } })
    }
    return json({ count: rows.length, signups: rows })
  }
}
