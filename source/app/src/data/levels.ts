// Support / resistance levels from the owner's sheet (MarketScreener snapshots), published by the data pipeline
// as data/levels.json. Values are used exactly as published; nothing here recalculates them.
export interface LevelTerm { support: number | null; resistance: number | null; price: number | null; toResistance: number | null; supportToPrice: number | null; trend: string | null; signal: string }
export interface SheetLevels { sym: string; name: string; ticker: string; price: number | null; retrieved: string; levelSource: string | null; terms: Record<'short' | 'mid' | 'long', LevelTerm> }

let cache: Promise<Record<string, SheetLevels>> | null = null
export function loadLevels(): Promise<Record<string, SheetLevels>> {
  return cache ??= fetch('../data/levels.json', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : { groups: [] }))
    .then(j => Object.fromEntries((j.groups ?? []).flatMap((g: any) => g.stocks).map((s: SheetLevels) => [s.sym, s])))
    .catch(() => { cache = null; return {} })
}
export const TERM_LABEL = { short: 'Short term', mid: 'Mid term', long: 'Long term' } as const
