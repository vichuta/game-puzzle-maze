<script setup lang="ts">
// Dumb looping demo board: plays a list of moves (or 'undo') on the real engine.
import { applyMove, derive, newGame, tryMove, undo } from '~/game/wire-maze/engine'
import { parseLevel } from '~/game/wire-maze/parse'
import type { Dir, GameState } from '~/game/wire-maze/types'

const props = withDefaults(defineProps<{ map: string; moves: (Dir | 'undo')[]; speed?: number; cell?: number }>(), { speed: 650, cell: 64 })

const level = computed(() => parseLevel({ id: 'demo', chapter: 0, index: 0, name: 'demo' }, props.map))
const state = shallowRef<GameState>(newGame(level.value))
const derived = computed(() => derive(state.value))
let timer: ReturnType<typeof setInterval> | null = null
let i = 0

function play() {
  state.value = newGame(level.value)
  i = 0
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    if (i >= props.moves.length) {
      if (i++ > props.moves.length + 2) {
        state.value = newGame(level.value)
        i = 0
      }
      return
    }
    const m = props.moves[i++]
    if (m === 'undo') return (state.value = undo(state.value))
    const res = tryMove(state.value, m)
    if (res.ok) state.value = applyMove(state.value, res.move)
  }, props.speed)
}
watch(() => [props.map, props.moves], play, { immediate: true })
onBeforeUnmount(() => timer && clearInterval(timer))
</script>

<template>
  <div class="mx-auto w-full" :style="{ maxWidth: `${level.cols * cell}px` }">
    <WmBoard :level="level" :derived="derived" />
  </div>
</template>
