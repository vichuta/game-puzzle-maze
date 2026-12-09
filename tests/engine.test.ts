import { describe, expect, it } from 'vitest'
import { parseLevel } from '../game/wire-maze/parse'
import { applyMove, derive, newGame, tryMove, undo, wireOpenings } from '../game/wire-maze/engine'
import type { Dir, GameState } from '../game/wire-maze/types'
import { solve } from '../game/wire-maze/solver'

const meta = { id: 't', chapter: 0, index: 0, name: 't' }
const lv = (m: string) => newGame(parseLevel(meta, m))

function walk(s: GameState, dirs: Dir[]): GameState {
  for (const d of dirs) {
    const r = tryMove(s, d)
    if (!r.ok) throw new Error(`blocked going ${d}: ${r.reason}`)
    s = applyMove(s, r.move)
  }
  return s
}

describe('basic rules', () => {
  it('cannot revisit, walls block, exit locked until chips collected', () => {
    let s = lv('S . o\n# . E')
    expect(tryMove(s, 'down')).toMatchObject({ ok: false, reason: 'wall' })
    s = walk(s, ['right', 'down'])
    expect(tryMove(s, 'up')).toMatchObject({ ok: false, reason: 'visited' })
    expect(tryMove(s, 'right')).toMatchObject({ ok: false, reason: 'exit-locked' })
    s = undo(s)
    s = walk(s, ['right', 'down'])
    expect(derive(s).won).toBe(true)
  })

  it('key chips must be taken in order', () => {
    const s = lv('S 2 1 E')
    expect(tryMove(s, 'right')).toMatchObject({ ok: false, reason: 'key-order' })
  })
})

describe('wires and spin nodes', () => {
  it('straight wire only passes along its axis and forces the exit', () => {
    let s = lv('S ─ .\n. . .')
    s = walk(s, ['right'])
    expect(tryMove(s, 'down')).toMatchObject({ ok: false, reason: 'wire-exit' })
    expect(tryMove(s, 'right').ok).toBe(true)
  })

  it('spin rotates only unvisited wires, and undo rotates them back', () => {
    // the example from the brief: S ═ ↻ ═ ═
    let s = lv('S ─ @ ─ ─')
    s = walk(s, ['right', 'right'])
    const d = derive(s)
    expect(d.wireRot.get(1)).toBe(0) // walked wire keeps its rotation
    expect(d.wireRot.get(3)! % 2).toBe(1) // now vertical
    expect(tryMove(s, 'right')).toMatchObject({ ok: false, reason: 'wire-side' })
    s = undo(s)
    expect(derive(s).wireRot.get(3)! % 2).toBe(0)
  })

  it('two spins = 180°, undo one = 90°', () => {
    let s = lv('S @ @ ┘')
    s = walk(s, ['right', 'right'])
    expect(derive(s).wireRot.get(3)! % 4).toBe((3 + 2) % 4)
    s = undo(s)
    expect(derive(s).wireRot.get(3)! % 4).toBe((3 + 1) % 4)
  })

  it('corner openings rotate clockwise', () => {
    expect(wireOpenings('corner', 0)).toEqual(['up', 'right'])
    expect(wireOpenings('corner', 1)).toEqual(['right', 'down'])
  })
})

describe('boost and portal', () => {
  it('boost slides to the end of the chain, one undo rewinds it', () => {
    let s = lv('S > > . .')
    s = walk(s, ['right'])
    expect(derive(s).pos).toEqual({ r: 0, c: 3 })
    s = undo(s)
    expect(derive(s).pos).toEqual({ r: 0, c: 0 })
  })

  it('cannot enter a boost against its arrow', () => {
    const s = lv('S < .')
    expect(tryMove(s, 'right')).toMatchObject({ ok: false, reason: 'boost-against' })
  })

  it('portal jumps to its pair and lets the player choose the next direction', () => {
    let s = lv('S A # .\n. # # .\n. # A E')
    s = walk(s, ['right'])
    expect(derive(s).pos).toEqual({ r: 2, c: 2 })
    s = walk(s, ['right'])
    expect(derive(s).won).toBe(true)
  })
})

describe('solver', () => {
  it('finds a path', () => {
    const res = solve(lv('S . o\n. . .\n1 . E'))
    expect(res.solution).not.toBeNull()
  })
})

describe('step back with a direction key', () => {
  it('pointing at the previous cell counts as a step back', async () => {
    const { isStepBack } = await import('../game/wire-maze/engine')
    let s = lv('S . . .')
    expect(isStepBack(s, 'left')).toBe(false) // nothing to undo at start
    s = walk(s, ['right', 'right'])
    expect(isStepBack(s, 'left')).toBe(true)
    expect(isStepBack(s, 'right')).toBe(false)
  })

  it('stepping back off a Boost slide points at the last Boost cell', async () => {
    const { isStepBack } = await import('../game/wire-maze/engine')
    const s = walk(lv('S > > . .'), ['right'])
    expect(isStepBack(s, 'left')).toBe(true)
  })

  it('works from inside a wire (going back out the entry end)', async () => {
    const { isStepBack } = await import('../game/wire-maze/engine')
    const s = walk(lv('S ─ .'), ['right'])
    expect(isStepBack(s, 'left')).toBe(true)
  })

  it('after a Portal jump, walking back the entry way rewinds to before the portal', async () => {
    const { isStepBack } = await import('../game/wire-maze/engine')
    const s = walk(lv('. . . .\nS A # .\n. # A E'), ['right'])
    expect(derive(s).pos).toEqual({ r: 2, c: 2 })
    expect(isStepBack(s, 'left')).toBe(true) // came into the portal going right
    expect(isStepBack(s, 'up')).toBe(false)
    expect(derive(undo(s)).pos).toEqual({ r: 1, c: 0 })
  })

  it('stepping back off the exit Portal also undoes the jump (never rest on a Portal)', async () => {
    const { isStepBack, rewindTo } = await import('../game/wire-maze/engine')
    // S → A(cell) → portal 1 → portal 2 → C(below it), like the reference clip
    const map = 'S . A # .\n# # # # A\n# # # # .\nE . . . .'
    const s = walk(lv(map), ['right', 'right', 'down'])
    expect(derive(s).pos).toEqual({ r: 2, c: 4 }) // C
    expect(isStepBack(s, 'up')).toBe(true)
    expect(derive(undo(s)).pos).toEqual({ r: 0, c: 1 }) // back on A, before portal 1
    expect(derive(rewindTo(s, { r: 1, c: 4 })!).pos).toEqual({ r: 0, c: 1 }) // tapping portal 2
    expect(derive(rewindTo(s, { r: 0, c: 2 })!).pos).toEqual({ r: 0, c: 1 }) // tapping portal 1
  })

  it('after a Portal jump, the back direction still walks on when that cell is open', async () => {
    const { isStepBack } = await import('../game/wire-maze/engine')
    // went left into portal A, popped out at the bottom A whose only exit is to the right
    const s = walk(lv('E # # A S\n# # # # #\n# A . . o'), ['left'])
    expect(derive(s).pos).toEqual({ r: 2, c: 1 })
    expect(isStepBack(s, 'right')).toBe(false)
    expect(tryMove(s, 'right').ok).toBe(true)
  })
})

describe('tap a path cell to rewind', () => {
  it('rewinds so the player stands on the tapped cell', async () => {
    const { rewindTo } = await import('../game/wire-maze/engine')
    const s = walk(lv('S . . . .'), ['right', 'right', 'right'])
    const back = rewindTo(s, { r: 0, c: 1 })!
    expect(derive(back).pos).toEqual({ r: 0, c: 1 })
    expect(back.moves).toHaveLength(1)
    expect(rewindTo(s, { r: 0, c: 0 })!.moves).toHaveLength(0)
    expect(rewindTo(s, { r: 0, c: 4 })).toBeNull() // not on the path
  })

  it('a cell inside a Boost slide rewinds to before the slide', async () => {
    const { rewindTo } = await import('../game/wire-maze/engine')
    const s = walk(lv('S > > . .'), ['right', 'right'])
    expect(derive(rewindTo(s, { r: 0, c: 2 })!).pos).toEqual({ r: 0, c: 0 })
  })

  it('rewinding past a Spin Node turns the wires back', async () => {
    const { rewindTo } = await import('../game/wire-maze/engine')
    const s = walk(lv('S . @ . │'), ['right', 'right', 'right'])
    expect(derive(s).wireRot.get(4)! % 2).toBe(0)
    expect(derive(rewindTo(s, { r: 0, c: 1 })!).wireRot.get(4)! % 2).toBe(1)
  })
})
