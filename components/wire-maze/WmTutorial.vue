<script setup lang="ts">
// Popup that auto-plays a tiny demo board on the real engine, looping.
import { applyMove, derive, newGame, tryMove } from '~/game/wire-maze/engine'
import { parseLevel } from '~/game/wire-maze/parse'
import type { TutorialDemo } from '~/game/wire-maze/tutorials'
import type { GameState } from '~/game/wire-maze/types'

const props = defineProps<{ demo: TutorialDemo; step?: number; steps?: number; button?: string }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const level = computed(() => parseLevel({ id: 'demo', chapter: 0, index: 0, name: props.demo.title }, props.demo.map))
const state = shallowRef<GameState>(newGame(level.value))
const derived = computed(() => derive(state.value))
let timer: ReturnType<typeof setInterval> | null = null
let i = 0

function play() {
  state.value = newGame(level.value)
  i = 0
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    if (i >= props.demo.moves.length) {
      if (i++ > props.demo.moves.length + 2) {
        state.value = newGame(level.value)
        i = 0
      }
      return
    }
    const res = tryMove(state.value, props.demo.moves[i++])
    if (res.ok) state.value = applyMove(state.value, res.move)
  }, 650)
}
watch(() => props.demo, play, { immediate: true })
onBeforeUnmount(() => timer && clearInterval(timer))
</script>

<template>
  <div class="fixed inset-0 z-40 grid place-items-center bg-primary-950/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" :aria-label="demo.title">
    <div class="w-full max-w-md animate-pop rounded-3xl bg-primary-900 p-5 ring-2 ring-blueLight-700 shadow-2xl">
      <div class="mb-3 flex items-center justify-between">
        <span class="rounded-full bg-yellow-600 px-3 py-0.5 font-game text-sm font-bold text-orange-950">New!</span>
        <span v-if="steps && steps > 1" class="font-game text-sm text-blueLight-300 tabular-nums">{{ step }}/{{ steps }}</span>
      </div>
      <h2 class="font-game text-3xl font-extrabold text-white">{{ demo.title }}</h2>
      <p class="mb-4 font-game text-lg text-blueLight-200">{{ demo.line }}</p>
      <div class="mx-auto" :style="{ maxWidth: `${level.cols * 72}px` }">
        <WmBoard :level="level" :derived="derived" />
      </div>
      <button
        class="mt-5 h-12 w-full rounded-2xl bg-primary-700 font-game text-xl font-bold text-white shadow-[0_4px_0_#003C9B] transition active:translate-y-0.5 active:shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500"
        autofocus
        @click="emit('close')"
      >
        {{ button ?? 'Got it!' }}
      </button>
    </div>
  </div>
</template>
