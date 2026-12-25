/**
 * Journal storage. Entries are private to each person:
 *  - signed in to claude.ai and allowed to save: the artifact database, under data/users/<id>/,
 *    which nobody else can read (not even the site owner);
 *  - otherwise: this browser's localStorage, with a backup/restore button.
 * Every entry is one document: { id, kind: 'trade' | 'day' | 'week' | 'settings', ... }.
 */
import { useEffect, useState } from 'react'

export type Kind = 'trade' | 'day' | 'week' | 'settings'
export interface Doc { id: string; kind: Kind; updated: string; [k: string]: any }
export type Mode = 'loading' | 'account' | 'browser'

const LKEY = 'rig-journal:v1'
let docs = new Map<string, Doc>()
let mode: Mode = 'loading'
let note = ''
let db: any = null
let base = ''
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())

const readLocal = (): Map<string, Doc> => {
  try { const o = JSON.parse(localStorage.getItem(LKEY) || '{}'); return new Map(Object.entries(o) as [string, Doc][]) } catch { return new Map() }
}
const writeLocal = () => { try { localStorage.setItem(LKEY, JSON.stringify(Object.fromEntries(docs))) } catch { note = 'This browser would not save. Download a backup now.'; emit() } }

function useLocal(why: string) {
  db = null; mode = 'browser'; note = why
  docs = readLocal(); emit()
}

function claudeApi(): any {
  const w = window as any
  if (w.claude?.use) return w.claude
  try { if (w.parent !== w && w.parent.claude?.use) return w.parent.claude } catch { /* cross-origin */ }
  return null
}

let started = false
export async function startStore() {
  if (started) return
  started = true
  docs = readLocal()                                   // show something at once
  let c = claudeApi()
  for (let i = 0; !c && i < 24; i++) { await new Promise(r => setTimeout(r, 250)); c = claudeApi() }
  if (!c) return useLocal('Saved in this browser only. Open the site in the Claude app while signed in to save to your account.')
  let user: any = null
  try { [db, user] = await Promise.all([c.use('db'), c.use('user')]) } catch { db = null }
  let uid = ''
  try { uid = db && user ? String(await user.id()) : '' } catch { uid = '' }
  if (!db || !uid) return useLocal('Saved in this browser only. Sign in to claude.ai to keep your journal in your account.')
  base = 'data/users/' + uid
  const timer = setTimeout(() => { if (mode === 'loading') useLocal('Your account storage did not answer, so this session saves in this browser. Download a backup.') }, 10000)
  try {
    db.collection(base).onSnapshot((snap: any) => {
      if (mode === 'browser') return
      clearTimeout(timer)
      const m = new Map<string, Doc>()
      for (const d of snap.docs ?? []) { const v = d.data?.(); if (v && v.kind) m.set(d.id, { ...v, id: d.id }) }
      docs = m
      if (mode === 'loading') {
        mode = 'account'; note = 'Saved to your claude.ai account. Private: only you can see it.'
        // first time on this account: offer what this browser already holds
        const local = readLocal(); if (local.size && !m.size) note += ` ${local.size} entries from this browser can be copied in under Backup.`
      }
      emit()
    }, () => { clearTimeout(timer); useLocal('Your account storage refused access, so entries save in this browser. Download a backup.') })
  } catch { clearTimeout(timer); useLocal('Saved in this browser only.') }
}

export async function put(d: Doc) {
  const v = { ...d, updated: new Date().toISOString() }
  docs = new Map(docs); docs.set(v.id, v); emit()
  if (mode === 'account' && db) {
    try { await db.doc(base + '/' + v.id).set(v) }
    catch { useLocal('Your account would not save that entry (people outside the organization can only read). It is saved in this browser instead.'); docs.set(v.id, v); writeLocal(); emit() }
  } else writeLocal()
}
export async function remove(id: string) {
  docs = new Map(docs); docs.delete(id); emit()
  if (mode === 'account' && db) { try { await db.doc(base + '/' + id).delete() } catch { /* stays deleted locally */ } }
  else writeLocal()
}
export const localCopy = () => readLocal()
export const all = () => docs
export const storeInfo = () => ({ mode, note })
export function useStore() {
  const [, set] = useState(0)
  useEffect(() => { startStore(); const f = () => set(x => x + 1); subs.add(f); return () => { subs.delete(f) } }, [])
  return docs
}
export const newId = (p: string) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
