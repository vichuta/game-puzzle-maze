<script setup lang="ts">
// Dumb top bar + action buttons for a level.
defineProps<{
  title: string
  subtitle: string
  collected: number
  total: number
  hintsLeft: number
  canUndo: boolean
  undoHint?: boolean
  muted: boolean
  steps: number
  boostSaved?: number // cells skipped by the Boost slide just taken (0 = none)
  boostId?: number
}>()
const emit = defineEmits<{
  (e: 'back' | 'undo' | 'reset' | 'hint' | 'help' | 'mute'): void
}>()
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex items-center gap-3">
      <button
        class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-900 text-blueLight-200 ring-1 ring-primary-800 hover:bg-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500"
        aria-label="Back to levels"
        @click="emit('back')"
      >
        <svg viewBox="0 0 24 24" class="h-6 w-6"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
      <div class="min-w-0 flex-1">
        <p class="truncate font-game text-sm font-medium text-blueLight-300">{{ subtitle }}</p>
        <h1 class="truncate font-game text-2xl font-extrabold leading-tight text-white">{{ title }}</h1>
      </div>
      <div class="relative flex items-center gap-1.5 rounded-xl bg-blueLight-500 px-3 py-1.5 font-game text-xl font-extrabold text-primary-950 shadow-[0_3px_0_#0077B6]" :aria-label="`${steps} steps`">
        <svg viewBox="0 0 24 24" class="h-6 w-6" aria-hidden="true"><path d="M8 3c1.7 0 2.6 2 2.4 4.4-.2 2.1-1 3.6-2.6 3.6S5.3 9.6 5.3 7.4C5.3 5 6.3 3 8 3zM6.2 13h3.6l-.3 2.2c-.2 1.3-.9 1.8-1.6 1.8s-1.4-.5-1.6-1.8zM16 7c1.7 0 2.7 2 2.7 4.4 0 2.2-1 3.6-2.5 3.6s-2.4-1.5-2.6-3.6C13.4 9 14.3 7 16 7zM14.2 17h3.6l-.2 2.2c-.2 1.3-.9 1.8-1.6 1.8s-1.4-.5-1.6-1.8z" fill="currentColor" /></svg>
        <span class="tabular-nums">{{ steps }}</span>
        <span class="hidden text-sm font-bold sm:inline">steps</span>
        <span
          v-if="boostSaved"
          :key="boostId"
          class="absolute -bottom-3 left-1/2 -translate-x-1/2 animate-pop whitespace-nowrap rounded-full bg-green-400 px-2 text-xs font-extrabold text-primary-950 ring-2 ring-primary-950"
        >Boost −{{ boostSaved }}</span>
      </div>
      <div class="flex items-center gap-2 rounded-xl bg-orange-700 px-3 py-1.5 font-game text-xl font-extrabold text-orange-950 shadow-[0_3px_0_#945405]" aria-label="Chips collected">
        <svg viewBox="0 0 100 100" class="h-6 w-6"><rect x="26" y="26" width="48" height="48" rx="8" fill="none" stroke="currentColor" stroke-width="9" /><path d="M38 26v-12M62 26v-12M38 86v-12M62 86v-12M26 38h-12M26 62h-12M86 38h-12M86 62h-12" stroke="currentColor" stroke-width="8" stroke-linecap="round" /></svg>
        <span class="tabular-nums">{{ String(collected).padStart(2, '0') }}/{{ String(total).padStart(2, '0') }}</span>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <button
        class="flex h-11 items-center gap-2 rounded-xl bg-primary-700 px-4 font-game text-base font-bold text-white shadow-[0_3px_0_#003C9B] transition active:translate-y-0.5 active:shadow-none disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500"
        :class="undoHint ? 'animate-shake ring-4 ring-yellow-500' : ''"
        :disabled="!canUndo"
        @click="emit('undo')"
      >
        <svg viewBox="0 0 24 24" class="h-5 w-5"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
        Undo
      </button>
      <button
        class="flex h-11 items-center gap-2 rounded-xl bg-primary-900 px-4 font-game text-base font-bold text-blueLight-200 ring-1 ring-primary-800 hover:bg-primary-800 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500"
        :disabled="!canUndo"
        @click="emit('reset')"
      >
        <svg viewBox="0 0 24 24" class="h-5 w-5"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
        Restart
      </button>
      <button
        class="flex h-11 items-center gap-2 rounded-xl bg-yellow-600 px-4 font-game text-base font-bold text-orange-950 shadow-[0_3px_0_#A77B02] transition active:translate-y-0.5 active:shadow-none disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-700"
        :disabled="hintsLeft <= 0"
        @click="emit('hint')"
      >
        <svg viewBox="0 0 24 24" class="h-5 w-5"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
        Hint <span class="tabular-nums opacity-70">×{{ hintsLeft }}</span>
      </button>
      <div class="ml-auto flex gap-2">
        <button
          class="grid h-11 w-11 place-items-center rounded-xl bg-primary-900 text-blueLight-200 ring-1 ring-primary-800 hover:bg-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500"
          :aria-label="muted ? 'Sound on' : 'Sound off'"
          @click="emit('mute')"
        >
          <svg viewBox="0 0 24 24" class="h-5 w-5"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path v-if="!muted" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /><path v-else d="m16 9 5 6m0-6-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
        </button>
        <button
          class="grid h-11 w-11 place-items-center rounded-xl bg-primary-900 font-game text-xl font-extrabold text-blueLight-200 ring-1 ring-primary-800 hover:bg-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500"
          aria-label="How to play"
          @click="emit('help')"
        >
          ?
        </button>
      </div>
    </div>
  </div>
</template>
