<script setup lang="ts">
// Dumb "For Teachers" page: learning outcomes, CSTA mapping, chapter mapping, catalogue JSON.
import type { ChapterMap, LearningOutcome } from '~/game/wire-maze/curriculum'

const props = defineProps<{
  outcomes: LearningOutcome[]
  cstaText: Record<string, string>
  cstaNotes: Record<string, string>
  chapters: ChapterMap[]
  meta: Record<string, unknown>
}>()
const emit = defineEmits<{ (e: 'back'): void }>()

const json = computed(() => JSON.stringify(props.meta, null, 2))
const copied = ref(false)
async function copy() {
  try {
    await navigator.clipboard.writeText(json.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 1600)
  } catch {}
}
const loColor: Record<string, string> = {
  LO1: 'bg-orange-700', LO2: 'bg-orange-600', LO3: 'bg-blueLight-500', LO4: 'bg-yellow-600', LO5: 'bg-error-400', LO6: 'bg-green-400', LO7: 'bg-portal-a'
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 font-thai text-blueLight-100 sm:px-6 sm:py-10">
    <div class="flex items-center gap-3">
      <button
        class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-900 text-blueLight-200 ring-1 ring-primary-800 hover:bg-primary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500"
        aria-label="Back"
        @click="emit('back')"
      >
        <svg viewBox="0 0 24 24" class="h-6 w-6"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
      <div>
        <p class="font-game text-sm text-blueLight-300">For Teachers · สำหรับครู</p>
        <h1 class="font-game text-3xl font-extrabold leading-tight text-white sm:text-4xl">Wire Maze trains step-by-step problem solving</h1>
      </div>
    </div>

    <section class="grid gap-4 rounded-3xl bg-primary-900 p-5 ring-1 ring-primary-800 sm:grid-cols-3 sm:p-6">
      <div>
        <p class="text-sm text-blueLight-400">Target</p>
        <p class="font-game text-2xl font-bold text-white">Grade 3–5 (CSTA 1B)</p>
        <p class="text-sm">ป.3–ป.6 · บท Bonus ขยายถึง ม.1–ม.2 (CSTA 2)</p>
      </div>
      <div>
        <p class="text-sm text-blueLight-400">Content</p>
        <p class="font-game text-2xl font-bold text-white">8 chapters · 40 levels</p>
        <p class="text-sm">1 กลไกใหม่ต่อบท แล้วผสมกันในบท 7–8</p>
      </div>
      <div>
        <p class="text-sm text-blueLight-400">Core skill</p>
        <p class="font-game text-2xl font-bold text-white">Plan → Test → Debug</p>
        <p class="text-sm">เดินทับซ้ำไม่ได้ ต้องคิดก่อน และถอย (Undo) เมื่อทางตัน</p>
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="font-game text-2xl font-bold text-white">Learning outcomes</h2>
      <div class="grid gap-3 md:grid-cols-2">
        <article v-for="lo in outcomes" :key="lo.code" class="flex gap-3 rounded-2xl bg-primary-900 p-4 ring-1 ring-primary-800">
          <span class="grid h-10 w-12 shrink-0 place-items-center rounded-xl font-game text-lg font-extrabold text-primary-950" :class="loColor[lo.code]">{{ lo.code }}</span>
          <div class="min-w-0">
            <p class="font-semibold text-white">{{ lo.en }}</p>
            <p class="text-sm">{{ lo.th }}</p>
            <p class="mt-1.5 flex flex-wrap gap-1.5">
              <span v-for="c in lo.csta" :key="c" class="rounded-md bg-primary-950 px-2 py-0.5 font-game text-xs font-bold text-blueLight-300">{{ c }}</span>
            </p>
          </div>
        </article>
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="font-game text-2xl font-bold text-white">Chapter → outcome map</h2>
      <div class="overflow-x-auto rounded-2xl ring-1 ring-primary-800">
        <table class="w-full min-w-[640px] text-left text-sm">
          <thead class="bg-primary-900 font-game text-blueLight-300">
            <tr>
              <th class="px-3 py-2">#</th>
              <th class="px-3 py-2">Chapter</th>
              <th class="px-3 py-2">New rule</th>
              <th class="px-3 py-2">Thinking</th>
              <th class="px-3 py-2">LO</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ch in chapters" :key="ch.chapter" class="border-t border-primary-800 align-top">
              <td class="px-3 py-2 font-game font-bold text-white">{{ ch.chapter }}</td>
              <td class="px-3 py-2 font-semibold text-white">{{ ch.title }}</td>
              <td class="px-3 py-2">{{ ch.mechanic }}</td>
              <td class="px-3 py-2">{{ ch.thinking }}</td>
              <td class="px-3 py-2">
                <span class="flex flex-wrap gap-1">
                  <span v-for="c in ch.lo" :key="c" class="rounded-md px-1.5 py-0.5 font-game text-xs font-bold text-primary-950" :class="loColor[c]">{{ c }}</span>
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="font-game text-2xl font-bold text-white">CSTA standards used</h2>
      <dl class="grid gap-2">
        <div v-for="(text, code) in cstaText" :key="code" class="flex gap-3 rounded-xl bg-primary-900 px-4 py-3 ring-1 ring-primary-800">
          <dt class="w-20 shrink-0 font-game font-bold text-yellow-600">{{ code }}</dt>
          <dd class="text-sm">
            {{ text }}
            <span v-if="cstaNotes[code]" class="mt-1.5 block rounded-lg bg-yellow-600/10 px-2 py-1 text-yellow-500">{{ cstaNotes[code] }}</span>
          </dd>
        </div>
      </dl>
    </section>

    <section class="flex flex-col gap-3">
      <div class="flex items-center justify-between gap-3">
        <h2 class="font-game text-2xl font-bold text-white">Catalogue entry (JSON)</h2>
        <button
          class="h-11 rounded-xl bg-primary-700 px-4 font-game font-bold text-white shadow-[0_3px_0_#003C9B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500"
          @click="copy"
        >
          {{ copied ? 'Copied!' : 'Copy JSON' }}
        </button>
      </div>
      <p class="text-sm">รูปแบบ JSON สำหรับระบบ catalogue บทเรียน (grade, thaiTags, cstaTags, courseLo)</p>
      <pre class="max-h-80 overflow-auto rounded-2xl bg-primary-950 p-4 text-xs leading-relaxed text-blueLight-200 ring-1 ring-primary-800">{{ json }}</pre>
    </section>
  </div>
</template>
