// Game container state. Components below it only receive props and emit events.
import { computed, onMounted, reactive, ref, shallowRef } from 'vue'
import { useSfx } from './useSfx'
import { applyMove, derive, dirBetween, isStepBack, key, newGame, REASON_TEXT, reset as resetState, rewindTo, samePos, step, tileAt, tryMove, undo as undoState } from '~/game/wire-maze/engine'
import { hint as solveHint } from '~/game/wire-maze/solver'
import { CHAPTERS, LEVELS, kindsIn, type TeachKind } from '~/game/wire-maze/levels'
import { TEACH_ORDER } from '~/game/wire-maze/tutorials'
import type { BlockReason, Dir, GameState, Level, Pos } from '~/game/wire-maze/types'

const STORE_KEY = 'wire-maze-progress-v1'
const HINTS_PER_LEVEL = 3

interface Progress {
  completed: string[]
  seen: TeachKind[]
}

function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (raw) {
      const p = JSON.parse(raw)
      return { completed: Array.isArray(p.completed) ? p.completed : [], seen: Array.isArray(p.seen) ? p.seen : [] }
    }
  } catch {}
  return { completed: [], seen: [] }
}

export interface BlockFeedback {
  id: number
  at: Pos
  reason: BlockReason
  text: string
}

export function useWireMaze() {
  const sfx = useSfx()
  const progress = reactive<Progress>({ completed: [], seen: [] })
  const state = shallowRef<GameState | null>(null)
  const blocked = ref<BlockFeedback | null>(null)
  const hintsLeft = ref(HINTS_PER_LEVEL)
  const hintTarget = ref<Pos | 'undo' | null>(null)
  const tutorialQueue = ref<TeachKind[]>([])
  let blockId = 0

  onMounted(() => Object.assign(progress, loadProgress()))
  const save = () => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(progress))
    } catch {}
  }

  const level = computed<Level | null>(() => state.value?.level ?? null)
  const derived = computed(() => (state.value ? derive(state.value) : null))
  const levelIdx = computed(() => (level.value ? LEVELS.findIndex((l) => l.id === level.value!.id) : -1))
  const nextLevel = computed(() => LEVELS[levelIdx.value + 1] ?? null)

  function open(l: Level) {
    state.value = newGame(l)
    blocked.value = null
    hintTarget.value = null
    hintsLeft.value = HINTS_PER_LEVEL
    const kinds = kindsIn(l)
    tutorialQueue.value = TEACH_ORDER.filter((k) => kinds.has(k) && !progress.seen.includes(k))
  }

  function closeTutorial() {
    const k = tutorialQueue.value.shift()
    if (k && !progress.seen.includes(k)) progress.seen.push(k)
    tutorialQueue.value = [...tutorialQueue.value]
    save()
  }

  function feedbackFor(before: GameState, after: GameState) {
    const d0 = derive(before)
    const d1 = derive(after)
    if (d1.won) {
      sfx.win()
      if (!progress.completed.includes(after.level.id)) progress.completed.push(after.level.id)
      save()
      return
    }
    const last = after.moves[after.moves.length - 1]
    const kinds = last.map((p) => tileAt(after.level, p)!.t)
    if (kinds.includes('portal')) sfx.warp()
    else if (kinds.includes('spin')) sfx.spin()
    else if (d1.collected > d0.collected) sfx.chip()
    else sfx.step()
  }

  function move(dir: Dir) {
    if (!state.value || tutorialQueue.value.length) return
    // pressing toward the cell you just came from walks back (= Undo)
    if (isStepBack(state.value, dir)) return undo()
    const res = tryMove(state.value, dir)
    if (!res.ok) {
      if (res.reason === 'finished') return
      sfx.blocked()
      blocked.value = { id: ++blockId, at: res.at, reason: res.reason, text: REASON_TEXT[res.reason] }
      return
    }
    const before = state.value
    state.value = applyMove(state.value, res.move)
    blocked.value = null
    hintTarget.value = null
    feedbackFor(before, state.value)
  }

  function undo() {
    if (!state.value || !state.value.moves.length) return
    state.value = undoState(state.value)
    blocked.value = null
    hintTarget.value = null
    sfx.back()
  }

  function reset() {
    if (!state.value) return
    state.value = resetState(state.value)
    blocked.value = null
    hintTarget.value = null
    sfx.back()
  }

  function useHint() {
    if (!state.value || hintsLeft.value <= 0 || derived.value?.won) return
    const h = solveHint(state.value)
    if (!h) return
    hintsLeft.value--
    hintTarget.value = h === 'undo' ? 'undo' : step(derived.value!.pos, h)
  }

  /** Tap or drag onto a cell: step if it is next to the head, undo if it is where we just came from.
   *  Tapping any earlier cell of the path rewinds back to it. */
  function towardCell(p: Pos, fromDrag = false) {
    const d = derived.value
    if (!d || !state.value) return
    if (samePos(p, d.pos)) return
    const prevHead = d.path.length > 1 ? d.path[d.path.length - 1 - state.value.moves[state.value.moves.length - 1].length] : null
    if (prevHead && samePos(prevHead, p)) return undo()
    if (d.visited.has(key(p))) {
      if (fromDrag) return
      const back = rewindTo(state.value, p)
      if (!back) return
      state.value = back
      blocked.value = null
      hintTarget.value = null
      sfx.back()
      return
    }
    const dir = dirBetween(d.pos, p)
    if (dir) move(dir)
  }

  return {
    chapters: CHAPTERS,
    levels: LEVELS,
    progress,
    state,
    level,
    derived,
    blocked,
    hintsLeft,
    hintTarget,
    tutorialQueue,
    nextLevel,
    open,
    closeTutorial,
    move,
    undo,
    reset,
    useHint,
    towardCell,
    sfx
  }
}
