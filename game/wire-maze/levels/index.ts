import { parseLevel } from '../parse'
import type { Level, TileKind } from '../types'
import { CHAPTER_TITLES, LEVEL_SOURCES } from './data'

export const LEVELS: Level[] = LEVEL_SOURCES.map((s) => parseLevel(s, s.map))

export interface ChapterInfo {
  number: number
  title: string
  levels: Level[]
}

export const CHAPTERS: ChapterInfo[] = CHAPTER_TITLES.map((title, i) => ({
  number: i + 1,
  title,
  levels: LEVELS.filter((l) => l.chapter === i + 1)
}))

/** Tile kinds that matter for tutorials (start/empty need no explanation). */
export type TeachKind = Exclude<TileKind, 'start' | 'empty'>

export function kindsIn(level: Level): Set<TeachKind> {
  const s = new Set<TeachKind>()
  for (const row of level.grid) for (const t of row) if (t.t !== 'start' && t.t !== 'empty') s.add(t.t)
  return s
}

export function levelById(id: string): Level | undefined {
  return LEVELS.find((l) => l.id === id)
}
