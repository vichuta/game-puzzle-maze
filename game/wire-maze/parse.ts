// Text format for levels — one token per cell, separated by spaces:
//   .  empty        #  Firewall     S  start        E  Core (exit)
//   o  Data Chip    1..9 Key Chip
//   ─ │  straight Wire (base rotation)     └ ┌ ┐ ┘  corner Wire
//   @  Spin Node    > < ^ v  Boost         A B C  Portal pairs
import type { Level, Pos, Rot, Tile } from './types'

const CORNER: Record<string, Rot> = { '└': 0, '┌': 1, '┐': 2, '┘': 3 }
const BOOST = { '>': 'right', '<': 'left', '^': 'up', v: 'down' } as const

export function parseTile(tok: string): Tile {
  if (tok === '.') return { t: 'empty' }
  if (tok === '#') return { t: 'wall' }
  if (tok === 'S') return { t: 'start' }
  if (tok === 'E') return { t: 'exit' }
  if (tok === 'o') return { t: 'chip' }
  if (tok === '@') return { t: 'spin' }
  if (/^[1-9]$/.test(tok)) return { t: 'key', n: Number(tok) }
  if (tok === '─') return { t: 'wire', shape: 'straight', rot: 0 }
  if (tok === '│') return { t: 'wire', shape: 'straight', rot: 1 }
  if (tok in CORNER) return { t: 'wire', shape: 'corner', rot: CORNER[tok] }
  if (tok in BOOST) return { t: 'boost', dir: BOOST[tok as keyof typeof BOOST] }
  if (/^[A-D]$/.test(tok)) return { t: 'portal', id: tok }
  throw new Error(`Unknown tile token "${tok}"`)
}

export function tileToken(t: Tile): string {
  switch (t.t) {
    case 'empty': return '.'
    case 'wall': return '#'
    case 'start': return 'S'
    case 'exit': return 'E'
    case 'chip': return 'o'
    case 'spin': return '@'
    case 'key': return String(t.n)
    case 'wire':
      if (t.shape === 'straight') return t.rot % 2 === 0 ? '─' : '│'
      return ['└', '┌', '┐', '┘'][t.rot]
    case 'boost': return { right: '>', left: '<', up: '^', down: 'v' }[t.dir]
    case 'portal': return t.id
  }
}

export function parseLevel(meta: { id: string; chapter: number; index: number; name: string }, map: string): Level {
  const rows = map
    .trim()
    .split('\n')
    .map((l) => l.trim().split(/\s+/))
  const cols = rows[0].length
  let start: Pos | null = null
  const grid = rows.map((row, r) => {
    if (row.length !== cols) throw new Error(`${meta.id}: row ${r} has ${row.length} cells, expected ${cols}`)
    return row.map((tok, c) => {
      const t = parseTile(tok)
      if (t.t === 'start') start = { r, c }
      return t
    })
  })
  if (!start) throw new Error(`${meta.id}: no start`)
  return { ...meta, rows: rows.length, cols, grid, start }
}

export function levelToText(level: Level): string {
  return level.grid.map((row) => row.map(tileToken).join(' ')).join('\n')
}
