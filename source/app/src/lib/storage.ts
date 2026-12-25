import { useEffect, useState } from 'react'

const NS = 'chartogram-v2:'

export function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(NS + key); return v ? { ...(fallback as any), ...JSON.parse(v) } as T : fallback } catch { return fallback }
}
export function loadRaw<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(NS + key); return v ? JSON.parse(v) as T : fallback } catch { return fallback }
}
export function save(key: string, v: unknown) { try { localStorage.setItem(NS + key, JSON.stringify(v)) } catch { /* storage unavailable */ } }

/** useState that persists to localStorage in this browser. */
export function usePersisted<T>(key: string, fallback: T, merge = true) {
  const [v, setV] = useState<T>(() => (merge && typeof fallback === 'object' && !Array.isArray(fallback) ? load(key, fallback) : loadRaw(key, fallback)))
  useEffect(() => { save(key, v) }, [key, v])
  return [v, setV] as const
}

export const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–')
export const uid = () => Math.random().toString(36).slice(2, 10)
