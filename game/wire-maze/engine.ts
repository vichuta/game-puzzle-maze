// Wire Maze rules. Every value is derived from the path walked so far,
// so Undo is just "drop the last move" — Spin Node rotations rewind by themselves.
import type { BlockReason, Dir, GameState, Level, Move, MoveResult, Pos, Rot, Tile } from './types'

export const DELTA: Record<Dir, Pos> = {
  up: { r: -1, c: 0 },
  right: { r: 0, c: 1 },
  down: { r: 1, c: 0 },
  left: { r: 0, c: -1 }
}
export const OPPOSITE: Record<Dir, Dir> = { up: 'down', right: 'left', down: 'up', left: 'right' }
const CW: Dir[] = ['up', 'right', 'down', 'left']

export const key = (p: Pos) => p.r * 100 + p.c
export const samePos = (a: Pos, b: Pos) => a.r === b.r && a.c === b.c
export const step = (p: Pos, d: Dir): Pos => ({ r: p.r + DELTA[d].r, c: p.c + DELTA[d].c })

export function dirBetween(a: Pos, b: Pos): Dir | null {
  const dr = b.r - a.r
  const dc = b.c - a.c
  if (dr === -1 && dc === 0) return 'up'
  if (dr === 1 && dc === 0) return 'down'
  if (dr === 0 && dc === 1) return 'right'
  if (dr === 0 && dc === -1) return 'left'
  return null
}

/** Openings of a wire at a given rotation. */
export function wireOpenings(shape: 'straight' | 'corner', rot: number): Dir[] {
  const r = ((rot % 4) + 4) % 4
  if (shape === 'straight') return r % 2 === 0 ? ['left', 'right'] : ['up', 'down']
  const base: Dir[] = ['up', 'right'] // └
  return base.map((d) => CW[(CW.indexOf(d) + r) % 4])
}

export function tileAt(level: Level, p: Pos): Tile | null {
  if (p.r < 0 || p.c < 0 || p.r >= level.rows || p.c >= level.cols) return null
  return level.grid[p.r][p.c]
}

export function portalPair(level: Level, p: Pos): Pos | null {
  const t = tileAt(level, p)
  if (!t || t.t !== 'portal') return null
  for (let r = 0; r < level.rows; r++)
    for (let c = 0; c < level.cols; c++) {
      const o = level.grid[r][c]
      if (o.t === 'portal' && o.id === t.id && !(r === p.r && c === p.c)) return { r, c }
    }
  return null
}

export function levelTotals(level: Level) {
  let chips = 0
  let keys = 0
  for (const row of level.grid)
    for (const t of row) {
      if (t.t === 'chip') chips++
      if (t.t === 'key') keys = Math.max(keys, t.n)
    }
  return { chips, keys, total: chips + keys }
}

/** Everything the UI and the rules need, replayed from the path. */
export interface Derived {
  path: Pos[]
  visited: Set<number>
  pos: Pos
  spins: number
  chips: number
  keys: number // highest key collected so far (keys are taken in order)
  collected: number
  total: number
  /** quarter-turns of every wire cell (not wrapped to 0..3): fixed when walked over, live otherwise */
  wireRot: Map<number, number>
  /** direction the player entered the current cell with (null at start / after a portal) */
  enteredBy: Dir | null
  won: boolean
}

export function newGame(level: Level): GameState {
  return { level, moves: [] }
}

export function derive(state: GameState): Derived {
  const { level } = state
  const path: Pos[] = [level.start]
  for (const m of state.moves) path.push(...m)
  const visited = new Set<number>()
  const frozen = new Map<number, number>()
  let spins = 0
  let chips = 0
  let keys = 0
  for (const p of path) {
    visited.add(key(p))
    const t = tileAt(level, p)!
    if (t.t === 'wire') frozen.set(key(p), t.rot + spins)
    if (t.t === 'spin') spins++
    if (t.t === 'chip') chips++
    if (t.t === 'key') keys = Math.max(keys, t.n)
  }
  const wireRot = new Map<number, number>()
  for (let r = 0; r < level.rows; r++)
    for (let c = 0; c < level.cols; c++) {
      const t = level.grid[r][c]
      if (t.t !== 'wire') continue
      const k = key({ r, c })
      wireRot.set(k, frozen.has(k) ? frozen.get(k)! : t.rot + spins) // unbounded: UI animates turns
    }
  const pos = path[path.length - 1]
  const last = state.moves[state.moves.length - 1]
  let enteredBy: Dir | null = null
  if (last) {
    const before = last.length > 1 ? last[last.length - 2] : path[path.length - 2]
    enteredBy = dirBetween(before, pos) // null after a portal jump
  }
  const totals = levelTotals(level)
  const endTile = tileAt(level, pos)!
  return {
    path,
    visited,
    pos,
    spins,
    chips,
    keys,
    collected: chips + keys,
    total: totals.total,
    wireRot,
    enteredBy,
    won: endTile.t === 'exit'
  }
}

/** Can the player step into `p` moving in direction `d`? Returns the cells entered. */
function enter(level: Level, d: Derived, p: Pos, dir: Dir, extraSpins = 0): MoveResult {
  const t = tileAt(level, p)
  if (!t) return { ok: false, reason: 'edge', at: p }
  if (t.t === 'wall') return { ok: false, reason: 'wall', at: p }
  if (d.visited.has(key(p)) || t.t === 'start') return { ok: false, reason: 'visited', at: p }
  switch (t.t) {
    case 'key':
      if (t.n !== d.keys + 1) return { ok: false, reason: 'key-order', at: p }
      return { ok: true, move: [p] }
    case 'exit': {
      const totals = levelTotals(level)
      if (d.chips < totals.chips || d.keys < totals.keys) return { ok: false, reason: 'exit-locked', at: p }
      return { ok: true, move: [p] }
    }
    case 'wire': {
      const rot = d.wireRot.get(key(p))! + extraSpins
      if (!wireOpenings(t.shape, rot).includes(OPPOSITE[dir])) return { ok: false, reason: 'wire-side', at: p }
      return { ok: true, move: [p] }
    }
    case 'portal': {
      const pair = portalPair(level, p)
      if (!pair || d.visited.has(key(pair))) return { ok: false, reason: 'portal-used', at: p }
      return { ok: true, move: [p, pair] }
    }
    case 'boost': {
      if (dir === OPPOSITE[t.dir]) return { ok: false, reason: 'boost-against', at: p }
      // slide along the chain until it ends, then land on the next cell
      const cells: Pos[] = [p]
      const seen = new Set<number>([key(p)])
      let cur = p
      let curDir = t.dir
      for (;;) {
        const nxt = step(cur, curDir)
        const nt = tileAt(level, nxt)
        if (nt && nt.t === 'boost' && !d.visited.has(key(nxt)) && !seen.has(key(nxt)) && nt.dir !== OPPOSITE[curDir]) {
          cells.push(nxt)
          seen.add(key(nxt))
          cur = nxt
          curDir = nt.dir
          continue
        }
        const landing = enter(level, d, nxt, curDir)
        if (!landing.ok || seen.has(key(nxt))) return { ok: false, reason: 'boost-blocked', at: nxt }
        return { ok: true, move: [...cells, ...landing.move] }
      }
    }
    default:
      return { ok: true, move: [p] } // empty, chip, spin
  }
}

export function tryMove(state: GameState, dir: Dir, derived?: Derived): MoveResult {
  const d = derived ?? derive(state)
  const { level } = state
  if (d.won) return { ok: false, reason: 'finished', at: d.pos }
  const here = tileAt(level, d.pos)!
  if (here.t === 'wire') {
    const rot = d.wireRot.get(key(d.pos))!
    const open = wireOpenings(here.shape, rot)
    const exitDir = d.enteredBy ? open.find((o) => o !== OPPOSITE[d.enteredBy!]) : null
    if (dir !== exitDir) return { ok: false, reason: 'wire-exit', at: d.pos }
  }
  return enter(level, d, step(d.pos, dir), dir)
}

/** True when `dir` points back at the cell the player just came from — the UI treats that key as Undo. */
export function isStepBack(state: GameState, dir: Dir, derived?: Derived): boolean {
  if (!state.moves.length) return false
  const d = derived ?? derive(state)
  if (d.won) return false
  const last = state.moves[state.moves.length - 1]
  // A portal jump leaves the last two cells apart: walking back the way Bot came
  // into the portal rewinds the whole move, like stepping back off a Boost slide.
  if (endsInJump(last)) {
    const prev = d.path[d.path.length - 1 - last.length]
    const entry = prev && dirBetween(prev, last[0])
    // ...but never steal a real move: if that way is open from the exit portal, Bot walks on.
    return !!entry && dir === OPPOSITE[entry] && !tryMove(state, dir).ok
  }
  return samePos(step(d.pos, dir), d.path[d.path.length - 2])
}

/** Rewind the path so the player stands on `p` again. A cell passed through mid-move
 *  (inside a Boost slide, a Portal entry) rewinds to just before that move. Null if `p` is not on the path. */
export function rewindTo(state: GameState, p: Pos): GameState | null {
  if (samePos(p, state.level.start)) return { ...state, moves: [] }
  for (let i = 0; i < state.moves.length; i++) {
    const m = state.moves[i]
    const at = m.findIndex((q) => samePos(q, p))
    if (at < 0) continue
    return settle({ ...state, moves: state.moves.slice(0, at === m.length - 1 ? i + 1 : i) })
  }
  return null
}

export function applyMove(state: GameState, move: Move): GameState {
  return { ...state, moves: [...state.moves, move] }
}

/** True when a move ends with a Portal jump (its last two cells are not neighbours). */
function endsInJump(m: Move): boolean {
  return m.length >= 2 && !dirBetween(m[m.length - 2], m[m.length - 1])
}

/** Bot never rests on an exit Portal after going back: rewinding onto one also undoes the jump,
 *  so the player lands on the cell before the entry Portal and can choose again. */
function settle(state: GameState): GameState {
  const last = state.moves[state.moves.length - 1]
  return last && endsInJump(last) ? { ...state, moves: state.moves.slice(0, -1) } : state
}

export function undo(state: GameState): GameState {
  return settle({ ...state, moves: state.moves.slice(0, -1) })
}

export function reset(state: GameState): GameState {
  return { ...state, moves: [] }
}

export const REASON_TEXT: Record<BlockReason, string> = {
  edge: 'Edge of the board',
  wall: 'Firewall! Find another way',
  visited: 'Already walked here',
  'wire-side': 'Enter a wire from its open end',
  'wire-exit': 'Follow the wire out',
  'key-order': 'Take the Key Chips in order',
  'exit-locked': 'Collect every chip first',
  'boost-against': "Can't go against a Boost",
  'boost-blocked': 'The Boost would crash',
  'portal-used': 'This Portal is used up',
  finished: 'The Core is fixed!'
}

export type { Rot }
