<script setup lang="ts">
// Dumb level picker: all levels open (demo), completed ones show a check.
import type { ChapterInfo } from '~/game/wire-maze/levels'
import type { Level } from '~/game/wire-maze/types'
import botImg from '~/assets/img/bot/bot-right.svg'
import coreImg from '~/assets/img/core.svg'

const props = defineProps<{ chapters: ChapterInfo[]; completed: string[] }>()
const emit = defineEmits<{ (e: 'select', l: Level): void; (e: 'teachers'): void; (e: 'guide'): void }>()
const done = computed(() => new Set(props.completed))
const total = computed(() => props.chapters.reduce((n, c) => n + c.levels.length, 0))

const CH_ACCENT = ['bg-orange-700', 'bg-orange-600', 'bg-blueLight-500', 'bg-yellow-600', 'bg-green-400', 'bg-portal-a', 'bg-primary-600', 'bg-error-400']
</script>

<template>
  <div class="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-10">
    <header class="relative overflow-hidden rounded-3xl bg-primary-900 p-6 ring-1 ring-primary-800 sm:p-8">
      <div class="relative z-10 max-w-[60%] sm:max-w-[65%]">
        <h1 class="font-game text-4xl font-extrabold leading-none text-white sm:text-5xl">Wire<span class="block text-blueLight-400">Maze</span></h1>
        <p class="mt-3 font-game text-lg text-blueLight-200">Draw one path. Grab the chips. Fix the Core.</p>
        <div class="mt-5 flex flex-wrap items-center gap-3">
          <button
            class="h-12 rounded-2xl bg-primary-700 px-6 font-game text-xl font-bold text-white shadow-[0_4px_0_#003C9B] transition active:translate-y-0.5 active:shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500"
            @click="emit('select', (chapters.flatMap((c) => c.levels).find((l) => !done.has(l.id)) ?? chapters[0].levels[0]))"
          >
            {{ completed.length ? 'Continue' : 'Play' }}
          </button>
          <button class="h-12 rounded-2xl bg-primary-950/60 px-4 font-game text-base font-bold text-white ring-1 ring-blueLight-700 hover:bg-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500" @click="emit('guide')">
            How to Play
          </button>
          <button class="h-12 rounded-2xl px-4 font-game text-base font-bold text-blueLight-300 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500" @click="emit('teachers')">
            For Teachers
          </button>
          <span class="font-game text-sm text-blueLight-400 tabular-nums">{{ completed.length }}/{{ total }} fixed</span>
        </div>
      </div>
      <!-- hero: a tiny board with Bot wiring up to Core -->
      <div class="absolute -right-4 top-1/2 grid w-[44%] max-w-[300px] -translate-y-1/2 grid-cols-3 gap-2 opacity-95 sm:right-6">
        <div class="aspect-square rounded-xl bg-blueLight-500"><img :src="botImg" alt="" class="h-full w-full animate-floaty p-1" /></div>
        <div class="aspect-square rounded-xl bg-blueLight-500" />
        <div class="aspect-square rounded-xl bg-orange-700" />
        <div class="aspect-square rounded-xl bg-primary-950" />
        <div class="aspect-square rounded-xl bg-primary-950" />
        <div class="aspect-square rounded-xl bg-blueLight-500" />
        <div class="aspect-square rounded-xl bg-primary-950" />
        <div class="aspect-square rounded-xl bg-green-400"><img :src="coreImg" alt="" class="h-full w-full p-1.5" /></div>
        <div class="aspect-square rounded-xl bg-blueLight-500" />
      </div>
    </header>

    <section v-for="(ch, ci) in chapters" :key="ch.number" class="flex flex-col gap-3">
      <div class="flex items-center gap-3">
        <span class="grid h-9 w-9 place-items-center rounded-xl font-game text-lg font-extrabold text-primary-950" :class="CH_ACCENT[ci]">{{ ch.number }}</span>
        <h2 class="font-game text-2xl font-bold text-white">{{ ch.title }}</h2>
        <span class="font-game text-sm text-blueLight-400">{{ ch.levels[0]?.cols }}×{{ ch.levels[0]?.rows }}</span>
      </div>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <button
          v-for="l in ch.levels"
          :key="l.id"
          class="group relative flex flex-col gap-2 rounded-2xl p-2.5 text-left ring-1 transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500"
          :class="done.has(l.id) ? 'bg-blueLight-700 ring-blueLight-400' : 'bg-primary-900 ring-primary-800 hover:bg-primary-800 hover:ring-blueLight-600'"
          :aria-label="`Level ${l.chapter}-${l.index}: ${l.name}${done.has(l.id) ? ' (done)' : ''}`"
          @click="emit('select', l)"
        >
          <span class="flex w-full items-baseline gap-1.5 pr-6">
            <span class="shrink-0 font-game text-lg font-extrabold leading-none text-blueLight-300">[{{ l.chapter }}-{{ l.index }}]</span>
            <span class="min-w-0 truncate font-game text-sm text-blueLight-100">{{ l.name }}</span>
          </span>
          <WmMapPreview :level="l" class="w-full" />
          <span class="font-game text-xs text-blueLight-400">{{ l.cols }}×{{ l.rows }}</span>
          <svg v-if="done.has(l.id)" viewBox="0 0 24 24" class="absolute right-2 top-2 h-5 w-5 text-green-300" aria-hidden="true"><path d="m5 12 5 5 9-10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
      </div>
    </section>
  </div>
</template>
