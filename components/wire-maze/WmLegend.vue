<script setup lang="ts">
// Dumb "?" panel: every tile the player has met, tap one to replay its demo.
import { parseTile } from '~/game/wire-maze/parse'
import type { TeachKind } from '~/game/wire-maze/levels'
import { TEACH_ORDER, TUTORIALS } from '~/game/wire-maze/tutorials'

const props = defineProps<{ seen: TeachKind[] }>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'play', k: TeachKind): void }>()

const SAMPLE: Record<TeachKind, string> = { exit: 'E', chip: 'o', wall: '#', key: '1', wire: '┐', spin: '@', boost: '>', portal: 'A' }
const items = computed(() => TEACH_ORDER.filter((k) => props.seen.includes(k)).map((k) => ({ k, tile: parseTile(SAMPLE[k]), ...TUTORIALS[k] })))
</script>

<template>
  <div class="fixed inset-0 z-30 grid place-items-center bg-primary-950/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="How to play" @click.self="emit('close')">
    <div class="max-h-[90vh] w-full max-w-lg animate-pop overflow-y-auto rounded-3xl bg-primary-900 p-5 ring-2 ring-blueLight-700">
      <div class="mb-4 flex items-center justify-between">
        <h2 class="font-game text-3xl font-extrabold text-white">How to play</h2>
        <button class="grid h-11 w-11 place-items-center rounded-xl text-blueLight-200 hover:bg-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500" aria-label="Close" @click="emit('close')">
          <svg viewBox="0 0 24 24" class="h-6 w-6"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" /></svg>
        </button>
      </div>
      <p class="mb-4 font-game text-lg text-blueLight-200">Move with arrows / WASD, tap a cell next to Bot, or drag a path. You can't cross your own path — walk back onto it to undo.</p>
      <ul class="grid gap-2">
        <li v-for="it in items" :key="it.k">
          <button class="flex w-full items-center gap-3 rounded-2xl bg-primary-950 p-2.5 text-left ring-1 ring-primary-800 hover:ring-blueLight-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500" @click="emit('play', it.k)">
            <div class="w-14 shrink-0"><WmTile :tile="it.tile" :exit-open="true" /></div>
            <div class="min-w-0 flex-1">
              <p class="font-game text-xl font-bold text-white">{{ it.title }}</p>
              <p class="font-game text-blueLight-200">{{ it.line }}</p>
            </div>
            <svg viewBox="0 0 24 24" class="h-6 w-6 shrink-0 text-blueLight-400"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>
