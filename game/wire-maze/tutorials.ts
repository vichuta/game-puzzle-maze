// Tiny auto-playing demo boards for the "new tile" popup. Each one runs on the real engine.
import type { Dir } from './types'
import type { TeachKind } from './levels'

export interface TutorialDemo {
  kind: TeachKind
  title: string
  line: string // one short sentence, kid-level English
  map: string
  moves: Dir[]
}

export const TUTORIALS: Record<TeachKind, TutorialDemo> = {
  exit: {
    kind: 'exit',
    title: 'Core',
    line: 'Reach the Core to fix it!',
    map: 'S . . E',
    moves: ['right', 'right', 'right']
  },
  chip: {
    kind: 'chip',
    title: 'Data Chip',
    line: 'Grab every chip. Then the Core opens.',
    map: 'S o . o E',
    moves: ['right', 'right', 'right', 'right']
  },
  wall: {
    kind: 'wall',
    title: 'Firewall',
    line: 'Firewalls block you. Go around.',
    map: 'S # E\n. . .',
    moves: ['down', 'right', 'right', 'up']
  },
  key: {
    kind: 'key',
    title: 'Key Chip',
    line: 'Take Key Chips in order: 1, 2, 3…',
    map: 'S 1 .\nE 2 .',
    moves: ['right', 'right', 'down', 'left', 'left']
  },
  wire: {
    kind: 'wire',
    title: 'Wire',
    line: 'Go in one end, out the other end.',
    map: 'S ─ ┐ #\n# # └ E',
    moves: ['right', 'right', 'down', 'right']
  },
  spin: {
    kind: 'spin',
    title: 'Spin Node',
    line: 'Step here: wires you have not used turn ↻',
    map: 'S @ │ E',
    moves: ['right', 'right', 'right']
  },
  boost: {
    kind: 'boost',
    title: 'Boost',
    line: 'Zoom along the arrows. No going back!',
    map: 'S > > . E',
    moves: ['right', 'right']
  },
  portal: {
    kind: 'portal',
    title: 'Portal',
    line: 'Jump in, pop out at the same color.',
    map: 'S A # # A E',
    moves: ['right', 'right']
  }
}

/** Order in which popups appear when a level brings several new kinds at once. */
export const TEACH_ORDER: TeachKind[] = ['exit', 'chip', 'wall', 'key', 'wire', 'spin', 'boost', 'portal']
