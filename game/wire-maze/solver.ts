// Depth-first solver with dead-state memo + reachability pruning.
// Used for: level verification (tests), difficulty measuring, and the in-game Hint.
import { DIRS, type Dir, type GameState, type Move } from './types'
import { applyMove, derive, key, portalPair, step, tileAt, tryMove, type Derived } from './engine'

export interface SolveResult {
  solution: Dir[] | null
  moves: Move[] | null
  nodes: number
  deadEnds: number
  capped: boolean
}

function stateKey(d: Derived): string {
  return [...d.visited].sort((a, b) => a - b).join(',') + '|' + key(d.pos) + '|' + (d.enteredBy ?? '-')
}

/** Can every remaining chip/key and the exit still be reached through unvisited cells? (optimistic) */
function stillPossible(s: GameState, d: Derived): boolean {
  const { level } = s
  const seen = new Set<number>([key(d.pos)])
  const queue = [d.pos]
  while (queue.length) {
    const p = queue.pop()!
    for (const dir of DIRS) {
      const n = step(p, dir)
      const t = tileAt(level, n)
      if (!t || t.t === 'wall' || t.t === 'start') continue
      const k = key(n)
      if (seen.has(k) || d.visited.has(k)) continue
      seen.add(k)
      queue.push(n)
      if (t.t === 'portal') {
        const pair = portalPair(level, n)
        if (pair && !d.visited.has(key(pair)) && !seen.has(key(pair))) {
          seen.add(key(pair))
          queue.push(pair)
        }
      }
    }
  }
  for (let r = 0; r < level.rows; r++)
    for (let c = 0; c < level.cols; c++) {
      const t = level.grid[r][c]
      const k = key({ r, c })
      if ((t.t === 'chip' || t.t === 'key' || t.t === 'exit') && !d.visited.has(k) && !seen.has(k)) return false
    }
  return true
}

export function solve(state: GameState, opts: { maxNodes?: number; order?: () => Dir[] } = {}): SolveResult {
  const maxNodes = opts.maxNodes ?? 400_000
  const dead = new Set<string>()
  let nodes = 0
  let deadEnds = 0
  let capped = false
  const dirs: Dir[] = []
  const moves: Move[] = []

  function dfs(s: GameState): boolean {
    const d = derive(s)
    if (d.won) return true
    if (++nodes > maxNodes) {
      capped = true
      return false
    }
    const k = stateKey(d)
    if (dead.has(k)) return false
    if (!stillPossible(s, d)) {
      dead.add(k)
      deadEnds++
      return false
    }
    let any = false
    for (const dir of opts.order ? opts.order() : DIRS) {
      const res = tryMove(s, dir, d)
      if (!res.ok) continue
      any = true
      dirs.push(dir)
      moves.push(res.move)
      if (dfs(applyMove(s, res.move))) return true
      if (capped) return false
      dirs.pop()
      moves.pop()
    }
    if (!any) deadEnds++
    dead.add(k)
    return false
  }

  const ok = dfs(state)
  return { solution: ok ? dirs : null, moves: ok ? moves : null, nodes, deadEnds, capped }
}

/** Average search effort over shuffled move orders — a rough "how many wrong turns exist" score. */
export function difficulty(state: GameState, runs = 6): number {
  let seed = 7
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  let total = 0
  for (let i = 0; i < runs; i++) {
    const res = solve(state, {
      maxNodes: 60_000,
      order: () => [...DIRS].sort(() => rand() - 0.5)
    })
    total += res.nodes
  }
  return Math.round(total / runs)
}

/** Next step for the Hint button: a direction, or 'undo' when the current path can't win. */
export function hint(state: GameState): Dir | 'undo' | null {
  if (derive(state).won) return null
  const res = solve(state, { maxNodes: 150_000 })
  if (res.solution && res.solution.length) return res.solution[0]
  return state.moves.length ? 'undo' : null
}
