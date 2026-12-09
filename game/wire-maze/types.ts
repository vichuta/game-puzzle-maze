// Pure data types for Wire Maze. No Vue, no DOM — safe to move into any project.

export type Dir = 'up' | 'right' | 'down' | 'left'
export const DIRS: Dir[] = ['up', 'right', 'down', 'left']

export interface Pos {
  r: number
  c: number
}

/** Wire rotation 0..3. Straight: 0/2 = horizontal, 1/3 = vertical.
 *  Corner: 0 = └ (up,right), 1 = ┌ (right,down), 2 = ┐ (down,left), 3 = ┘ (left,up). */
export type Rot = 0 | 1 | 2 | 3

export type Tile =
  | { t: 'empty' }
  | { t: 'wall' }
  | { t: 'start' }
  | { t: 'exit' }
  | { t: 'chip' }
  | { t: 'key'; n: number }
  | { t: 'wire'; shape: 'straight' | 'corner'; rot: Rot }
  | { t: 'spin' }
  | { t: 'boost'; dir: Dir }
  | { t: 'portal'; id: string }

export type TileKind = Tile['t']

export interface Level {
  id: string
  chapter: number
  index: number // 1-based inside chapter
  name: string
  rows: number
  cols: number
  grid: Tile[][]
  start: Pos
}

/** One player action = the cells entered by it (a Boost slide or Portal jump enters several). */
export type Move = Pos[]

export interface GameState {
  level: Level
  moves: Move[]
}

export type BlockReason =
  | 'edge'
  | 'wall'
  | 'visited'
  | 'wire-side' // entering a wire from a side without an opening
  | 'wire-exit' // standing in a wire and trying to leave through a closed side
  | 'key-order'
  | 'exit-locked'
  | 'boost-against'
  | 'boost-blocked' // the slide would end on a blocked cell
  | 'portal-used'
  | 'finished'

export type MoveResult = { ok: true; move: Move } | { ok: false; reason: BlockReason; at: Pos }

/** Which Bot picture to show: facing a direction, or a feeling. */
export type BotPose = Dir | 'failed' | 'win'
