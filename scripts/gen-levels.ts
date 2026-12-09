// Level designer's helper: builds many candidate boards around a hidden "intended route",
// lets the solver measure each one, and keeps the ones whose difficulty fits the slot.
// Run:  npx vite-node scripts/gen-levels.ts   → writes game/wire-maze/levels/data.ts
import { writeFileSync } from 'node:fs'
import { parseLevel, levelToText } from '../game/wire-maze/parse'
import { newGame, dirBetween, OPPOSITE } from '../game/wire-maze/engine'
import { difficulty, solve } from '../game/wire-maze/solver'
import type { Dir, Pos } from '../game/wire-maze/types'

let seed = 20261208
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647)
const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1))
const pick = <T>(xs: T[]) => xs[Math.floor(rnd() * xs.length)]
const shuffle = <T>(xs: T[]) => xs.map((x) => [rnd(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])

interface Spec {
  rows: number
  cols: number
  len: [number, number] // intended route length as fraction of cells
  chips?: [number, number]
  keys?: [number, number]
  wires?: [number, number]
  spins?: [number, number]
  boosts?: [number, number] // boost runs
  portals?: [number, number]
  walls: number // share of off-route cells that become Firewalls
  decoyWires?: number // share of remaining off-route cells that become wires
  decoyBoost?: number
  maxDecoys?: number // cap on off-route decoy tools (default 2)
  target: [number, number] // solver effort window
}

const NB: Dir[] = ['up', 'right', 'down', 'left']
const D: Record<Dir, [number, number]> = { up: [-1, 0], right: [0, 1], down: [1, 0], left: [0, -1] }

// ---- Route shapes: the hidden route follows a recognisable pattern (zigzag, spiral, N, W, comb)
type Shape = 'snake' | 'zigzag' | 'comb' | 'spiral' | 'N' | 'W'
const SHAPES: Shape[] = ['snake', 'zigzag', 'comb', 'spiral', 'N', 'W']

/** Walk from a to b with alternating down/sideways steps (a staircase). Excludes a. */
function stairs(a: Pos, b: Pos, firstVertical = false): Pos[] {
  const out: Pos[] = []
  let { r, c } = a
  const dc = Math.sign(b.c - c)
  const dr = Math.sign(b.r - r)
  let vertical = firstVertical
  while (r !== b.r || c !== b.c) {
    if ((vertical && r !== b.r) || c === b.c) r += dr
    else c += dc
    out.push({ r, c })
    vertical = !vertical
  }
  return out
}

function shapePath(shape: Shape, R: number, C: number): Pos[] {
  const p: Pos[] = []
  if (shape === 'zigzag') {
    // rows 0, 2, 4… joined at alternating ends: a wide Z-Z-Z with empty rows between
    for (let r = 0; r < R; r += 2) {
      const row = [...Array(C).keys()].map((c) => ({ r, c: (r / 2) % 2 ? C - 1 - c : c }))
      p.push(...row)
      if (r + 1 < R - 1) p.push({ r: r + 1, c: row[row.length - 1].c })
    }
  } else if (shape === 'comb') {
    // columns 0, 2, 4… up and down: a vertical zigzag
    for (let c = 0; c < C; c += 2) {
      const col = [...Array(R).keys()].map((r) => ({ r: (c / 2) % 2 ? R - 1 - r : r, c }))
      p.push(...col)
      if (c + 1 < C - 1) p.push({ r: col[col.length - 1].r, c: c + 1 })
    }
  } else if (shape === 'spiral') {
    let top = 0, left = 0, bottom = R - 1, right = C - 1
    while (top <= bottom && left <= right) {
      for (let c = left; c <= right; c++) p.push({ r: top, c })
      for (let r = top + 1; r <= bottom; r++) p.push({ r, c: right })
      if (top < bottom) for (let c = right - 1; c >= left; c--) p.push({ r: bottom, c })
      if (left < right) for (let r = bottom - 1; r > top; r--) p.push({ r, c: left })
      // leave a gap ring so the spiral reads as a coil, not a filled block
      top += 2, left += 2, bottom -= 2, right -= 2
      if (top <= bottom && left <= right) p.push({ r: top - 1, c: left - 1 }, { r: top, c: left - 1 })
    }
  } else if (shape === 'N') {
    for (let r = R - 1; r >= 0; r--) p.push({ r, c: 0 })
    p.push(...stairs({ r: 0, c: 0 }, { r: R - 1, c: C - 2 }))
    p.push({ r: R - 1, c: C - 1 })
    for (let r = R - 2; r >= 0; r--) p.push({ r, c: C - 1 })
  } else if (shape === 'W') {
    p.push({ r: 0, c: 0 })
    const third = Math.max(2, Math.floor((C - 1) / 2))
    p.push(...stairs({ r: 0, c: 0 }, { r: R - 1, c: third }))
    p.push(...stairs({ r: R - 1, c: third }, { r: 0, c: C - 1 }))
    if (third < 2) return []
  }
  return p
}

function shapedRoute(shape: Shape, rows: number, cols: number, len: number, portals: number): { cells: Pos[]; jumps: Set<number> } | null {
  const T = rnd() < 0.5 && shape !== 'spiral'
  let cells = shapePath(shape, T ? cols : rows, T ? rows : cols)
  if (T) cells = cells.map((p) => ({ r: p.c, c: p.r }))
  const fr = rnd() < 0.5, fc = rnd() < 0.5
  cells = cells.map((p) => ({ r: fr ? rows - 1 - p.r : p.r, c: fc ? cols - 1 - p.c : p.c }))
  if (rnd() < 0.5) cells.reverse()
  // sanity: a shape must be a simple, connected walk inside the board
  const keys = new Set(cells.map((p) => `${p.r},${p.c}`))
  if (cells.length < 6 || keys.size !== cells.length) return null
  for (let i = 1; i < cells.length; i++) if (!dirBetween(cells[i - 1], cells[i])) return null
  if (cells.some((p) => p.r < 0 || p.c < 0 || p.r >= rows || p.c >= cols)) return null
  // a portal cuts 3 cells out of the shape: the cell before the gap and the one after it become a pair
  const jumps = new Set<number>()
  for (let n = 0; n < portals; n++) {
    const at = ri(3, cells.length - 8)
    if (at < 3) return null
    cells.splice(at + 1, 3)
    if (Math.abs(cells[at].r - cells[at + 1].r) + Math.abs(cells[at].c - cells[at + 1].c) < 2) return null
    jumps.add(at)
  }
  const want = Math.min(cells.length, Math.max(len, Math.round(cells.length * 0.7)))
  const start = ri(0, cells.length - want)
  const kept = new Set<number>()
  // keep a portal only when both ends sit strictly inside the route (never on START or Core)
  for (const j of jumps) if (j - start >= 2 && j + 1 - start <= want - 3) kept.add(j - start)
  if (kept.size < portals) return null
  return { cells: cells.slice(start, start + want), jumps: kept }
}

function route(rows: number, cols: number, len: number, portals: number): { cells: Pos[]; jumps: Set<number> } | null {
  const shape = pick(SHAPES)
  if (shape !== 'snake') return shapedRoute(shape, rows, cols, len, portals)
  const inside = (r: number, c: number) => r >= 0 && c >= 0 && r < rows && c < cols
  const seen = new Set<string>()
  const cells: Pos[] = []
  const jumps = new Set<number>() // index i: cells[i] is a portal entered, cells[i+1] its pair
  let cur: Pos = { r: ri(0, rows - 1), c: ri(0, cols - 1) }
  cells.push(cur)
  seen.add(`${cur.r},${cur.c}`)
  const jumpAt = new Set(shuffle([...Array(Math.max(1, len - 6)).keys()].map((i) => i + 3)).slice(0, portals))
  while (cells.length < len) {
    if (jumpAt.has(cells.length - 1) && cells.length > 1) {
      const free: Pos[] = []
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
          if (!seen.has(`${r},${c}`) && Math.abs(r - cur.r) + Math.abs(c - cur.c) > 2) free.push({ r, c })
      if (!free.length) return null
      jumps.add(cells.length - 1)
      cur = pick(free)
      cells.push(cur)
      seen.add(`${cur.r},${cur.c}`)
      continue
    }
    const opts = shuffle(NB)
      .map((d) => ({ r: cur.r + D[d][0], c: cur.c + D[d][1] }))
      .filter((p) => inside(p.r, p.c) && !seen.has(`${p.r},${p.c}`))
    if (!opts.length) return null
    // Warnsdorff-ish: prefer cells with fewer free neighbours so routes snake instead of boxing in
    const free = (p: Pos) =>
      NB.filter((d) => inside(p.r + D[d][0], p.c + D[d][1]) && !seen.has(`${p.r + D[d][0]},${p.c + D[d][1]}`)).length
    opts.sort((a, b) => free(a) - free(b) + (rnd() - 0.5) * 2.2)
    cur = opts[0]
    cells.push(cur)
    seen.add(`${cur.r},${cur.c}`)
  }
  return { cells, jumps }
}

function build(spec: Spec): { map: string; route: Set<string> } | null {
  const total = spec.rows * spec.cols
  const len = ri(Math.round(spec.len[0] * total), Math.round(spec.len[1] * total))
  const nPortals = spec.portals ? ri(...spec.portals) : 0
  const rt = route(spec.rows, spec.cols, len, nPortals)
  if (!rt) return null
  const { cells, jumps } = rt
  const g: string[][] = Array.from({ length: spec.rows }, () => Array(spec.cols).fill('?'))
  const at = (i: number) => cells[i]
  const set = (i: number, tok: string) => (g[at(i).r][at(i).c] = tok)
  const tok = (i: number) => g[at(i).r][at(i).c]
  set(0, 'S')
  set(cells.length - 1, 'E')
  const portalIds = ['A', 'B', 'C']
  ;[...jumps].forEach((i, n) => {
    set(i, portalIds[n])
    set(i + 1, portalIds[n])
  })
  const inDir = (i: number): Dir | null => (i > 0 && !jumps.has(i - 1) ? dirBetween(at(i - 1), at(i)) : null)
  const outDir = (i: number): Dir | null => (i < cells.length - 1 && !jumps.has(i) ? dirBetween(at(i), at(i + 1)) : null)
  const free = () => [...Array(cells.length).keys()].filter((i) => tok(i) === '?')

  // Boost runs: straight stretches where the route keeps going the same way after the run
  const nBoost = spec.boosts ? ri(...spec.boosts) : 0
  // Boosts are about skipping many steps at once, so take the longest straight run available (2–6 cells).
  const fits = (i: number, runLen: number): boolean => {
    const d = inDir(i)
    if (!d) return false
    for (let k = i; k < i + runLen; k++) if (k >= cells.length - 1 || tok(k) !== '?' || outDir(k) !== d || inDir(k) !== d) return false
    const land = i + runLen
    return land < cells.length && inDir(land) === d && (tok(land) === '?' || tok(land) === 'E')
  }
  for (let b = 0; b < nBoost; b++) {
    const starts = shuffle(free()).filter((i) => i > 1)
    let done = false
    placed: for (const runLen of [6, 5, 4, 3])
      for (const i of starts) {
        if (!fits(i, runLen)) continue
        const arrow = { right: '>', left: '<', up: '^', down: 'v' }[inDir(i)!]
        for (let k = i; k < i + runLen; k++) set(k, arrow)
        done = true
        break placed
      }
    if (!done) return null // every Boost the level asks for must be a real shortcut (3+ cells)
  }

  // Spins first (their order decides how the wires must be pre-rotated)
  const nSpins = spec.spins ? ri(...spec.spins) : 0
  for (const i of shuffle(free()).filter((i) => i > 0 && i < cells.length * 0.75).slice(0, nSpins)) set(i, '@')

  // Collectables
  const nKeys = spec.keys ? ri(...spec.keys) : 0
  const nChips = spec.chips ? ri(...spec.chips) : 0
  const slots = shuffle(free().filter((i) => i > 0)).slice(0, nKeys + nChips)
  if (slots.length < nKeys + nChips) return null
  const keySlots = slots.slice(0, nKeys).sort((a, b) => a - b)
  keySlots.forEach((i, n) => set(i, String(n + 1)))
  slots.slice(nKeys).forEach((i) => set(i, 'o'))

  // Wires on the route, pre-rotated against the spins that come before them
  const nWires = spec.wires ? ri(...spec.wires) : 0
  for (const i of shuffle(free()).slice(0, nWires)) {
    const a = inDir(i)
    const b = outDir(i)
    if (!a || !b) continue
    const spinsBefore = cells.slice(0, i).filter((_, k) => tok(k) === '@').length
    const open = [OPPOSITE[a], b]
    let need: number
    let straight = false
    if (open.includes('left') && open.includes('right')) (need = 0), (straight = true)
    else if (open.includes('up') && open.includes('down')) (need = 1), (straight = true)
    else {
      const has = (x: Dir) => open.includes(x)
      need = has('up') && has('right') ? 0 : has('right') && has('down') ? 1 : has('down') && has('left') ? 2 : 3
    }
    const base = (((need - spinsBefore) % 4) + 4) % 4
    set(i, straight ? (base % 2 === 0 ? '─' : '│') : ['└', '┌', '┐', '┘'][base])
  }
  for (const i of free()) set(i, '.')

  // Off-route cells: mostly Firewalls, a little open floor, and only a couple of decoy tools.
  // Too many open cells let players skip the wires/spins/boosts/portals the level is about.
  const walls = spec.wires || spec.spins || spec.boosts || spec.portals ? Math.min(0.85, spec.walls + 0.3) : spec.walls
  let decoys = spec.maxDecoys ?? 2
  const decoyShare = (spec.decoyWires ?? 0) + (spec.decoyBoost ?? 0)
  for (let r = 0; r < spec.rows; r++)
    for (let c = 0; c < spec.cols; c++) {
      if (g[r][c] !== '?') continue
      const x = rnd()
      if (x < walls) g[r][c] = '#'
      else if (decoys > 0 && x < walls + decoyShare) {
        decoys--
        g[r][c] = rnd() * decoyShare < (spec.decoyWires ?? 0) ? pick(['─', '│', '└', '┌', '┐', '┘']) : pick(['>', '<', '^', 'v'])
      } else g[r][c] = '.'
    }
  return { map: g.map((row) => row.join(' ')).join(NL), route: new Set(cells.map((p) => `${p.r},${p.c}`)) }
}

const NL = String.fromCharCode(10)
const ARROW: Record<string, [number, number]> = { '>': [0, 1], '<': [0, -1], '^': [-1, 0], v: [1, 0] }
/** Every Boost chain must end on a cell Bot can land on: never a Firewall, the board edge,
 *  START or a chain that loops. Otherwise stepping onto the Boost "does nothing" and kids get lost. */
function boostsLandOk(map: string): boolean {
  const g = map.split(NL).map((row) => row.split(' '))
  for (let r = 0; r < g.length; r++)
    for (let c = 0; c < g[r].length; c++) {
      if (!ARROW[g[r][c]]) continue
      let pr = r, pc = c
      for (let n = 0; ARROW[g[pr]?.[pc]]; n++) {
        if (n > 20) return false
        const [dr, dc] = ARROW[g[pr][pc]]
        pr += dr
        pc += dc
      }
      const land = g[pr]?.[pc]
      if (land === undefined || land === '#' || land === 'S') return false
    }
  return true
}
const TOOL = /[─│└┌┐┘@><^vA-D]/
/** How many tools on the intended route could be skipped: each one is blocked by a Firewall
 *  (a Spin Node is also tried as plain floor) and the level must become unsolvable. */
function skippable(map: string, route: Set<string>, ci: number): number {
  const grid = map.split(NL).map((row) => row.split(' '))
  const solvable = (g: string[][]) => {
    try {
      const lvl = parseLevel({ id: 'x', chapter: ci + 1, index: 0, name: 'x' }, g.map((r) => r.join(' ')).join(NL))
      return !!solve(newGame(lvl), { maxNodes: 40_000 }).solution
    } catch {
      return false
    }
  }
  let bad = 0
  const donePortals = new Set<string>()
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[r].length; c++) {
      const t = grid[r][c]
      if (!TOOL.test(t)) continue
      if (t !== '@' && !route.has(`${r},${c}`)) continue // the few off-route decoys may stay unused
      if (/[A-D]/.test(t)) {
        if (donePortals.has(t)) continue
        donePortals.add(t)
        if (solvable(grid.map((row) => row.map((x) => (x === t ? '#' : x))))) bad++
        continue
      }
      const tries = t === '@' ? ['#', '.'] : ['#']
      if (tries.some((v) => solvable(grid.map((row, rr) => row.map((x, cc) => (rr === r && cc === c ? v : x)))))) bad++
    }
  return bad
}

interface Slot {
  name: string
  spec: Spec
}

const C = (rows: number, cols: number) => ({ rows, cols })
const chapters: { title: string; slots: Slot[] }[] = [
  {
    title: 'Data Chips',
    slots: [
      { name: 'Hello, Bot', spec: { ...C(4, 4), len: [0.45, 0.55], chips: [1, 1], walls: 0.9, target: [1, 40] } },
      { name: 'Pick Them Up', spec: { ...C(5, 5), len: [0.45, 0.55], chips: [2, 2], walls: 0.7, target: [10, 80] } },
      { name: 'Firewall', spec: { ...C(5, 5), len: [0.5, 0.6], chips: [3, 3], walls: 0.55, target: [30, 200] } },
      { name: 'No Way Back', spec: { ...C(5, 5), len: [0.6, 0.7], chips: [3, 4], walls: 0.5, target: [80, 400] } },
      { name: 'Snake Path', spec: { ...C(5, 5), len: [0.7, 0.8], chips: [4, 5], walls: 0.4, target: [150, 900] } }
    ]
  },
  {
    title: 'Key Chips',
    slots: [
      { name: 'One, Two', spec: { ...C(5, 5), len: [0.45, 0.55], keys: [2, 2], walls: 0.7, target: [10, 120] } },
      { name: 'Count Up', spec: { ...C(5, 5), len: [0.55, 0.65], keys: [3, 3], walls: 0.55, target: [60, 300] } },
      { name: 'Wrong Turn', spec: { ...C(5, 5), len: [0.6, 0.7], keys: [4, 4], walls: 0.4, target: [150, 700] } },
      { name: 'Mixed Bag', spec: { ...C(5, 5), len: [0.65, 0.75], keys: [3, 3], chips: [2, 2], walls: 0.35, target: [250, 1200] } },
      { name: 'Long Count', spec: { ...C(5, 5), len: [0.75, 0.85], keys: [5, 5], walls: 0.3, target: [400, 2500] } }
    ]
  },
  {
    title: 'Wires',
    slots: [
      { name: 'Straight Wire', spec: { ...C(5, 6), len: [0.45, 0.55], keys: [2, 2], wires: [2, 2], walls: 0.6, target: [20, 200] } },
      { name: 'Bend It', spec: { ...C(5, 6), len: [0.5, 0.6], keys: [3, 3], wires: [3, 4], walls: 0.5, target: [80, 500] } },
      { name: 'Side Door', spec: { ...C(5, 6), len: [0.55, 0.65], keys: [3, 3], wires: [4, 5], walls: 0.35, decoyWires: 0.25, target: [200, 1200] } },
      { name: 'Wire Web', spec: { ...C(5, 6), len: [0.6, 0.7], keys: [4, 4], wires: [5, 6], walls: 0.25, decoyWires: 0.35, target: [400, 2500] } },
      { name: 'Circuit Board', spec: { ...C(5, 6), len: [0.65, 0.75], keys: [4, 4], chips: [1, 2], wires: [6, 7], walls: 0.2, decoyWires: 0.4, target: [700, 5000] } }
    ]
  },
  {
    title: 'Spin Nodes',
    slots: [
      { name: 'Give It a Spin', spec: { ...C(5, 6), len: [0.45, 0.55], keys: [2, 2], wires: [2, 3], spins: [1, 1], walls: 0.6, target: [20, 250] } },
      { name: 'Turn Around', spec: { ...C(5, 6), len: [0.5, 0.6], keys: [3, 3], wires: [3, 4], spins: [1, 1], walls: 0.45, decoyWires: 0.2, target: [100, 700] } },
      { name: 'Double Spin', spec: { ...C(5, 6), len: [0.55, 0.65], keys: [3, 3], wires: [4, 5], spins: [2, 2], walls: 0.35, decoyWires: 0.25, target: [250, 1500] } },
      { name: 'Spin Trap', spec: { ...C(5, 6), len: [0.6, 0.7], keys: [3, 4], wires: [4, 6], spins: [2, 2], walls: 0.25, decoyWires: 0.3, target: [500, 3000] } },
      { name: 'Dizzy Circuit', spec: { ...C(5, 6), len: [0.65, 0.75], keys: [4, 4], wires: [6, 7], spins: [2, 3], walls: 0.2, decoyWires: 0.35, target: [900, 6000] } }
    ]
  },
  {
    title: 'Boosts',
    slots: [
      { name: 'Speed Lane', spec: { ...C(6, 6), len: [0.4, 0.5], keys: [2, 2], boosts: [1, 1], walls: 0.65, target: [20, 300] } },
      { name: 'One Way Only', spec: { ...C(6, 6), len: [0.45, 0.55], keys: [3, 3], boosts: [2, 2], walls: 0.5, decoyBoost: 0.15, target: [100, 900] } },
      { name: 'Overshoot', spec: { ...C(6, 6), len: [0.5, 0.6], keys: [3, 3], boosts: [2, 3], walls: 0.4, decoyBoost: 0.2, target: [300, 2000] } },
      { name: 'Express Wires', spec: { ...C(6, 6), len: [0.55, 0.65], keys: [3, 4], boosts: [2, 3], wires: [2, 3], walls: 0.3, decoyBoost: 0.2, decoyWires: 0.15, target: [600, 4000] } },
      { name: 'Rush Hour', spec: { ...C(6, 6), len: [0.6, 0.7], keys: [4, 4], boosts: [3, 3], wires: [3, 4], spins: [1, 1], walls: 0.25, decoyBoost: 0.2, decoyWires: 0.15, target: [1000, 8000] } }
    ]
  },
  {
    title: 'Portals',
    slots: [
      { name: 'Jump Through', spec: { ...C(6, 6), len: [0.4, 0.5], keys: [2, 2], portals: [1, 1], walls: 0.6, target: [20, 400] } },
      { name: 'Far Side', spec: { ...C(6, 6), len: [0.45, 0.55], keys: [3, 3], portals: [1, 1], walls: 0.45, target: [100, 1000] } },
      { name: 'Two Doors', spec: { ...C(6, 6), len: [0.5, 0.6], keys: [3, 3], portals: [2, 2], walls: 0.35, target: [300, 2500] } },
      { name: 'Portal Wires', spec: { ...C(6, 6), len: [0.55, 0.65], keys: [3, 4], portals: [2, 2], wires: [3, 4], walls: 0.3, decoyWires: 0.2, target: [600, 5000] } },
      { name: 'Wormhole', spec: { ...C(6, 6), len: [0.6, 0.7], keys: [4, 4], portals: [2, 2], wires: [3, 4], boosts: [1, 2], walls: 0.25, decoyWires: 0.15, decoyBoost: 0.1, target: [1000, 9000] } }
    ]
  },
  {
    title: 'Full System',
    slots: [
      { name: 'Reboot', spec: { ...C(7, 7), len: [0.45, 0.55], keys: [3, 3], wires: [3, 4], spins: [1, 1], boosts: [1, 1], walls: 0.45, decoyWires: 0.15, target: [300, 3000] } },
      { name: 'Everything Online', spec: { ...C(7, 7), len: [0.5, 0.6], keys: [4, 4], chips: [1, 2], wires: [4, 5], spins: [1, 1], portals: [1, 1], walls: 0.35, decoyWires: 0.2, target: [800, 6000] } },
      { name: 'Deep Scan', spec: { ...C(7, 7), len: [0.55, 0.65], keys: [4, 4], wires: [5, 6], spins: [2, 2], boosts: [1, 2], portals: [1, 1], walls: 0.3, decoyWires: 0.2, decoyBoost: 0.1, target: [1500, 12000] } },
      { name: 'Kernel', spec: { ...C(7, 7), len: [0.6, 0.7], keys: [5, 5], wires: [6, 7], spins: [2, 2], boosts: [2, 2], portals: [1, 2], walls: 0.25, decoyWires: 0.25, decoyBoost: 0.1, target: [3000, 25000] } },
      { name: 'Core Restored', spec: { ...C(7, 7), len: [0.65, 0.75], keys: [5, 5], chips: [2, 2], wires: [7, 8], spins: [2, 3], boosts: [2, 2], portals: [2, 2], walls: 0.2, decoyWires: 0.25, decoyBoost: 0.1, target: [5000, 40000] } }
    ]
  },
  {
    title: 'Bonus: Hard Mode',
    slots: [
      { name: 'Overclock', spec: { ...C(8, 8), len: [0.5, 0.6], keys: [5, 5], wires: [6, 8], spins: [2, 2], boosts: [2, 2], walls: 0.35, decoyWires: 0.2, decoyBoost: 0.1, target: [3000, 30000] } },
      { name: 'Maze Runner', spec: { ...C(8, 8), len: [0.55, 0.65], keys: [6, 6], wires: [7, 9], spins: [2, 2], portals: [2, 2], walls: 0.3, decoyWires: 0.25, target: [5000, 40000] } },
      { name: 'Spin Cycle', spec: { ...C(8, 8), len: [0.55, 0.65], keys: [6, 6], wires: [9, 11], spins: [3, 3], walls: 0.25, decoyWires: 0.3, target: [6000, 50000] } },
      { name: 'Hyperlink', spec: { ...C(8, 8), len: [0.6, 0.7], keys: [6, 6], chips: [2, 2], wires: [8, 10], spins: [2, 3], boosts: [2, 3], portals: [2, 2], walls: 0.25, decoyWires: 0.25, decoyBoost: 0.1, target: [8000, 55000] } },
      { name: 'Final Firewall', spec: { ...C(8, 8), len: [0.65, 0.75], keys: [7, 7], chips: [2, 2], wires: [10, 12], spins: [3, 3], boosts: [2, 3], portals: [2, 3], walls: 0.2, decoyWires: 0.3, decoyBoost: 0.1, target: [10000, 60000] } }
    ]
  }
]

const out: string[] = []
const report: string[] = []
chapters.forEach((ch, ci) => {
  ch.slots.forEach((slot, si) => {
    let best: { map: string; diff: number; len: number; score: number; skip: number } | null = null
    const [lo, hi] = slot.spec.target
    const far = (d: number) => (d >= lo && d <= hi ? 0 : Math.min(Math.abs(d - lo), Math.abs(d - hi)))
    for (let attempt = 0; attempt < 1500; attempt++) {
      const built = build(slot.spec)
      if (!built) continue
      const { map } = built
      if (!boostsLandOk(map)) continue
      const lvl = parseLevel({ id: 'x', chapter: ci + 1, index: si + 1, name: slot.name }, map)
      const res = solve(newGame(lvl), { maxNodes: 80_000 })
      if (!res.solution) continue
      const diff = difficulty(newGame(lvl), 4)
      // a skippable tool costs more than any distance from the difficulty window
      const pre = far(diff)
      if (best && pre > best.score) continue
      const skip = skippable(map, built.route, ci)
      // very short solutions mean the board has a shortcut: push them down the ranking
      const minSteps = Math.round(slot.spec.rows * slot.spec.cols * 0.4)
      const score = skip * 1e6 + Math.max(0, minSteps - res.solution.length) * 1e4 + pre
      if (!best || score < best.score || (score === best.score && res.solution.length > best.len))
        best = { map, diff, len: res.solution.length, score, skip }
      if (best.score === 0 && attempt > 300) break
    }
    if (!best) throw new Error(`no level for ${slot.name}`)
    const id = `c${ci + 1}-${si + 1}`
    out.push(`  { id: '${id}', chapter: ${ci + 1}, index: ${si + 1}, name: ${JSON.stringify(slot.name)}, difficulty: ${best.diff}, map: \`\n${best.map}\` },`)
    report.push(`${id} ${slot.name.padEnd(18)} diff=${String(best.diff).padStart(6)} target=${lo}-${hi} steps=${best.len} skippable=${best.skip}`)
    console.log(report[report.length - 1])
  })
})

const chapterTitles = chapters.map((c) => JSON.stringify(c.title)).join(', ')
writeFileSync(
  'game/wire-maze/levels/data.ts',
  `// Generated by scripts/gen-levels.ts, then curated. Every map is verified by tests/levels.test.ts.\n` +
    `export const CHAPTER_TITLES = [${chapterTitles}]\n\n` +
    `export const LEVEL_SOURCES: { id: string; chapter: number; index: number; name: string; difficulty: number; map: string }[] = [\n${out.join('\n')}\n]\n`
)
