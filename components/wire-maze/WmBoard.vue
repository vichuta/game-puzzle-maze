<script setup lang="ts">
// Dumb board: lays out tiles and reports pointer input as cell positions.
import { dirBetween, key, levelTotals } from '~/game/wire-maze/engine'
import type { Derived } from '~/game/wire-maze/engine'
import type { BotPose, Dir, Level, Pos } from '~/game/wire-maze/types'

const props = defineProps<{
  level: Level
  derived: Derived
  hintCell?: Pos | null
  blockedAt?: Pos | null
  blockedId?: number
  face?: 'ok' | 'fail'
  interactive?: boolean
}>()

const emit = defineEmits<{
  (e: 'press', p: Pos): void
  (e: 'drag', p: Pos): void
}>()

const links = computed(() => {
  const m = new Map<number, Dir[]>()
  const add = (p: Pos, d: Dir) => m.set(key(p), [...(m.get(key(p)) ?? []), d])
  const path = props.derived.path
  for (let i = 1; i < path.length; i++) {
    const d = dirBetween(path[i - 1], path[i])
    if (!d) continue // portal jump
    add(path[i - 1], d)
    add(path[i], ({ up: 'down', down: 'up', left: 'right', right: 'left' } as const)[d])
  }
  return m
})

// which way the path leaves each cell (portal jumps have no arrow)
const outDirs = computed(() => {
  const m = new Map<number, Dir>()
  const path = props.derived.path
  for (let i = 0; i < path.length - 1; i++) {
    const d = dirBetween(path[i], path[i + 1])
    if (d) m.set(key(path[i]), d)
  }
  return m
})

// Bot faces the way it last walked (a portal jump keeps the previous facing)
const pose = computed<BotPose>(() => {
  if (props.face === 'fail') return 'failed'
  if (props.derived.won) return 'win'
  const path = props.derived.path
  for (let i = path.length - 1; i > 0; i--) {
    const d = dirBetween(path[i - 1], path[i])
    if (d) return d
  }
  return 'down'
})

const exitOpen = computed(() => {
  const t = levelTotals(props.level)
  return props.derived.chips >= t.chips && props.derived.keys >= t.keys
})

const cells = computed(() =>
  props.level.grid.flatMap((row, r) =>
    row.map((tile, c) => {
      const k = key({ r, c })
      const isBlocked = props.blockedAt && props.blockedAt.r === r && props.blockedAt.c === c
      return {
        r,
        c,
        tile,
        k,
        visited: props.derived.visited.has(k) && tile.t !== 'start',
        head: props.derived.pos.r === r && props.derived.pos.c === c,
        turns: props.derived.wireRot.get(k) ?? 0,
        links: links.value.get(k) ?? [],
        outDir: outDirs.value.get(k) ?? null,
        nextKey: tile.t === 'key' && tile.n === props.derived.keys + 1,
        hint: !!props.hintCell && props.hintCell.r === r && props.hintCell.c === c,
        flash: isBlocked ? props.blockedId ?? 0 : 0
      }
    })
  )
)

let dragging = false
function cellFrom(ev: PointerEvent): Pos | null {
  const el = (document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null)?.closest('[data-cell]') as HTMLElement | null
  if (!el) return null
  return { r: Number(el.dataset.r), c: Number(el.dataset.c) }
}
function onDown(ev: PointerEvent) {
  if (!props.interactive) return
  dragging = true
  ;(ev.currentTarget as HTMLElement).setPointerCapture?.(ev.pointerId)
  const p = cellFrom(ev)
  if (p) emit('press', p)
}
let lastDrag = -1
function onMove(ev: PointerEvent) {
  if (!dragging || !props.interactive) return
  const p = cellFrom(ev)
  if (!p || key(p) === lastDrag) return
  lastDrag = key(p)
  emit('drag', p)
}
function onUp() {
  dragging = false
  lastDrag = -1
}
</script>

<template>
  <div
    class="grid touch-none gap-[3%] rounded-2xl bg-primary-950 p-[3%] shadow-[inset_0_2px_0_rgba(255,255,255,0.06)]"
    :style="{ gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))`, gap: `${Math.max(4, 14 - level.cols)}px` }"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
  >
    <div v-for="cell in cells" :key="cell.k" data-cell :data-r="cell.r" :data-c="cell.c" :class="interactive ? 'cursor-pointer' : ''">
      <WmTile
        :key="`${cell.k}-${cell.flash}`"
        :tile="cell.tile"
        :turns="cell.turns"
        :visited="cell.visited"
        :head="cell.head"
        :pose="pose"
        :links="cell.links"
        :out-dir="cell.outDir"
        :exit-open="exitOpen"
        :next-key="cell.nextKey"
        :hint="cell.hint"
        :flash="cell.flash"
      />
    </div>
  </div>
</template>
