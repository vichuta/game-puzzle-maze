import { describe, expect, it } from 'vitest'
import { CHAPTERS, LEVELS, kindsIn } from '../game/wire-maze/levels'
import { applyMove, derive, newGame, step, tryMove } from '../game/wire-maze/engine'
import { solve } from '../game/wire-maze/solver'
import { parseLevel } from '../game/wire-maze/parse'
import { TUTORIALS } from '../game/wire-maze/tutorials'

// first chapter in which each mechanic may appear
const INTRO: Record<string, number> = { exit: 1, chip: 1, wall: 1, key: 2, wire: 3, spin: 4, boost: 5, portal: 6 }

describe('level set', () => {
  it('has 8 chapters and 40 levels', () => {
    expect(CHAPTERS).toHaveLength(8)
    expect(LEVELS).toHaveLength(40)
  })

  for (const l of LEVELS) {
    it(`${l.id} "${l.name}" is solvable and only uses unlocked mechanics`, () => {
      const res = solve(newGame(l), { maxNodes: 2_000_000 })
      expect(res.capped).toBe(false)
      expect(res.solution).not.toBeNull()
      for (const k of kindsIn(l)) expect(INTRO[k], `${k} in ${l.id}`).toBeLessThanOrEqual(l.chapter)
      // replay the solution through the public move API
      let s = newGame(l)
      for (const d of res.solution!) {
        const r = tryMove(s, d)
        expect(r.ok).toBe(true)
        if (r.ok) s = applyMove(s, r.move)
      }
      expect(derive(s).won).toBe(true)
    })
  }

  it('every Boost-chapter level has a long Boost chain (3+ cells) — Boosts are shortcuts', () => {
    const longest = (l: (typeof LEVELS)[number]) => {
      let best = 0
      for (let r = 0; r < l.rows; r++)
        for (let c = 0; c < l.cols; c++) {
          let p = { r, c }
          let n = 0
          for (let t = l.grid[r][c]; t?.t === 'boost' && n < 30; t = l.grid[p.r]?.[p.c]) (p = step(p, t.dir)), n++
          best = Math.max(best, n)
        }
      return best
    }
    for (const l of LEVELS.filter((l) => l.chapter === 5)) expect(longest(l), l.id).toBeGreaterThanOrEqual(3)
  })

  it('every Boost chain lands on a cell Bot can stand on (no Firewall, edge or START)', () => {
    for (const l of LEVELS)
      for (let r = 0; r < l.rows; r++)
        for (let c = 0; c < l.cols; c++) {
          let p = { r, c }
          let t = l.grid[r][c]
          if (t.t !== 'boost') continue
          for (let n = 0; t?.t === 'boost' && n < 30; n++) {
            p = step(p, t.dir)
            t = l.grid[p.r]?.[p.c]
          }
          expect(!!t && t.t !== 'wall' && t.t !== 'start' && t.t !== 'boost', `${l.id} boost at ${r},${c}`).toBe(true)
        }
  })
})

describe('tutorial demos', () => {
  for (const t of Object.values(TUTORIALS)) {
    it(`${t.kind} demo reaches Core`, () => {
      let s = newGame(parseLevel({ id: t.kind, chapter: 0, index: 0, name: t.title }, t.map))
      for (const d of t.moves) {
        const r = tryMove(s, d)
        expect(r.ok, `${t.kind} ${d}`).toBe(true)
        if (r.ok) s = applyMove(s, r.move)
      }
      expect(derive(s).won).toBe(true)
    })
  }
})
