<script setup lang="ts">
// Container: owns game state (useWireMaze), maps input to actions, passes props down.
import { CHAPTER_MAP, CSTA_NOTES, CSTA_TEXT, LEARNING_OUTCOMES, minigameMeta } from '~/game/wire-maze/curriculum'
import { CHAPTERS, LEVELS, levelById, type TeachKind } from '~/game/wire-maze/levels'
import { TEACH_ORDER, TUTORIALS } from '~/game/wire-maze/tutorials'
import type { Dir, Level } from '~/game/wire-maze/types'

const game = useWireMaze()
const view = ref<'menu' | 'play' | 'teachers' | 'guide'>('menu')
const showLegend = ref(false)
const replay = ref<TeachKind | null>(null)
const face = ref<'ok' | 'fail'>('ok')
let faceTimer: ReturnType<typeof setTimeout> | null = null

// ---- routing on plain #hash (artifact-safe): #teachers, #c3-2
function fromHash() {
  const h = location.hash.slice(1)
  if (h === 'teachers') return (view.value = 'teachers')
  if (h === 'guide') return (view.value = 'guide')
  const l = levelById(h)
  if (l) {
    game.open(l)
    return (view.value = 'play')
  }
  view.value = 'menu'
}
function go(hash: string) {
  if (location.hash.slice(1) === hash) fromHash()
  else location.hash = hash
}
onMounted(() => {
  fromHash()
  window.addEventListener('hashchange', fromHash)
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  window.removeEventListener('hashchange', fromHash)
  window.removeEventListener('keydown', onKey)
})

// Keyboard rules:
// read the physical key (event.code) first so WASD works on a Thai keyboard layout too,
// and ignore held-key repeats, modifier shortcuts, IME composition and typing in fields.
const KEYS: Record<string, Dir> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right'
}
const ACTIONS: Record<string, 'undo' | 'reset' | 'hint'> = {
  KeyZ: 'undo', Backspace: 'undo', z: 'undo', Z: 'undo',
  KeyR: 'reset', r: 'reset', R: 'reset',
  KeyH: 'hint', h: 'hint', H: 'hint'
}
function onKey(e: KeyboardEvent) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.isComposing) return
  const target = e.target instanceof Element ? e.target : null
  if (target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return
  if (view.value !== 'play' || showLegend.value || replay.value) return
  if (game.tutorialQueue.value.length) return
  const dir = KEYS[e.code] ?? KEYS[e.key]
  if (dir) {
    e.preventDefault()
    if (game.derived.value?.won) return
    return game.move(dir)
  }
  const action = ACTIONS[e.code] ?? ACTIONS[e.key]
  if (action === 'undo') return game.undo()
  if (action === 'reset') return game.reset()
  if (action === 'hint') return game.useHint()
  if (e.key === 'Enter' && game.derived.value?.won) return nextOrMenu()
}

watch(game.blocked, (b) => {
  if (!b) return
  face.value = 'fail'
  if (faceTimer) clearTimeout(faceTimer)
  faceTimer = setTimeout(() => (face.value = 'ok'), 700)
})

const chapterTitle = computed(() => CHAPTERS.find((c) => c.number === game.level.value?.chapter)?.title ?? '')
const subtitle = computed(() => (game.level.value ? `Chapter ${game.level.value.chapter} · ${chapterTitle.value} · Level ${game.level.value.index}` : ''))
// A Boost slide is one step that covers many cells: show how many steps it saved.
const boostSaved = computed(() => {
  const s = game.state.value
  const last = s?.moves[s.moves.length - 1]
  if (!s || !last || last.length < 2) return 0
  const first = s.level.grid[last[0].r][last[0].c]
  return first.t === 'boost' ? last.length - 1 : 0
})
const hintCell = computed(() => (game.hintTarget.value && game.hintTarget.value !== 'undo' ? game.hintTarget.value : null))
const currentTutorial = computed(() => (game.tutorialQueue.value[0] ? TUTORIALS[game.tutorialQueue.value[0]] : null))
const tutorialTotal = ref(0)
watch(
  () => game.tutorialQueue.value.length,
  (n, old) => {
    if (n > (old ?? 0)) tutorialTotal.value = n
  }
)

function select(l: Level) {
  go(l.id)
}
function nextOrMenu() {
  const n = game.nextLevel.value
  go(n ? n.id : '')
}
const winText = computed(() => {
  const n = LEVELS.indexOf(game.level.value as Level)
  return n === LEVELS.length - 1 ? 'Every system fixed!' : 'Core fixed!'
})
</script>

<template>
  <div class="min-h-screen bg-primary-950 bg-[radial-gradient(ellipse_at_top,#001E4D_0%,#001433_60%)] font-game text-white">
    <WmLevelSelect v-if="view === 'menu'" :chapters="game.chapters" :completed="game.progress.completed" @select="select" @teachers="go('teachers')" @guide="go('guide')" />

    <WmGuide
      v-else-if="view === 'guide'"
      :tutorials="TUTORIALS"
      :order="TEACH_ORDER"
      :chapters="game.chapters"
      @back="go('')"
      @play="go(LEVELS[0].id)"
      @teachers="go('teachers')"
    />

    <WmTeachers
      v-else-if="view === 'teachers'"
      :outcomes="LEARNING_OUTCOMES"
      :csta-text="CSTA_TEXT"
      :csta-notes="CSTA_NOTES"
      :chapters="CHAPTER_MAP"
      :meta="minigameMeta"
      @back="go('')"
    />

    <main v-else-if="game.level.value && game.derived.value" class="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-4 px-3 py-4 sm:px-6 sm:py-6">
      <WmHud
        :title="game.level.value.name"
        :subtitle="subtitle"
        :collected="game.derived.value.collected"
        :total="game.derived.value.total"
        :hints-left="game.hintsLeft.value"
        :can-undo="game.state.value!.moves.length > 0"
        :undo-hint="game.hintTarget.value === 'undo'"
        :muted="game.sfx.muted.value"
        :steps="game.state.value!.moves.length"
        :boost-saved="boostSaved"
        :boost-id="game.state.value!.moves.length"
        @back="go('')"
        @undo="game.undo"
        @reset="game.reset"
        @hint="game.useHint"
        @help="showLegend = true"
        @mute="game.sfx.muted.value = !game.sfx.muted.value"
      />

      <div class="relative mx-auto w-full" :style="{ maxWidth: `min(100%, calc((100vh - 200px) * ${game.level.value.cols / game.level.value.rows}), ${game.level.value.cols * 96}px)` }">
        <WmBoard
          :level="game.level.value"
          :derived="game.derived.value"
          :hint-cell="hintCell"
          :blocked-at="game.blocked.value?.at ?? null"
          :blocked-id="game.blocked.value?.id ?? 0"
          :face="face"
          :interactive="!game.derived.value.won"
          @press="(p) => game.towardCell(p)"
          @drag="(p) => game.towardCell(p, true)"
        />

        <div v-if="game.derived.value.won" class="absolute inset-0 z-20 grid animate-pop place-items-center rounded-2xl bg-green-400/25 backdrop-blur-[2px]">
          <div class="flex flex-col items-center gap-3 rounded-3xl bg-primary-900 px-8 py-6 shadow-2xl ring-2 ring-green-400">
            <p class="font-game text-4xl font-extrabold text-green-300">{{ winText }}</p>
            <p class="font-game text-lg text-blueLight-200">{{ game.state.value!.moves.length }} steps</p>
            <div class="flex gap-2">
              <button class="h-12 rounded-2xl bg-primary-900 px-5 font-game text-lg font-bold text-blueLight-200 ring-1 ring-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500" @click="game.reset">Replay</button>
              <button class="h-12 rounded-2xl bg-green-400 px-6 font-game text-xl font-bold text-primary-950 shadow-[0_4px_0_#1F7A55] focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500" autofocus @click="nextOrMenu">
                {{ game.nextLevel.value ? 'Next level' : 'Levels' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <p class="min-h-7 text-center font-game text-lg" aria-live="polite">
        <span v-if="game.blocked.value" :key="game.blocked.value.id" class="inline-block animate-pop rounded-full bg-error-500/20 px-3 text-error-300">{{ game.blocked.value.text }}</span>
        <span v-else-if="game.hintTarget.value === 'undo'" class="inline-block animate-pop rounded-full bg-yellow-600/20 px-3 text-yellow-500">This path is stuck — step back</span>
        <span v-else class="text-blueLight-400/70">Arrows / WASD · walk back = undo · R restart</span>
      </p>
    </main>

    <WmTutorial
      v-if="view === 'play' && currentTutorial"
      :demo="currentTutorial"
      :step="tutorialTotal - game.tutorialQueue.value.length + 1"
      :steps="tutorialTotal"
      @close="game.closeTutorial"
    />
    <WmLegend v-if="showLegend && !replay" :seen="game.progress.seen" @close="showLegend = false" @play="(k) => (replay = k)" />
    <WmTutorial v-if="replay" :demo="TUTORIALS[replay]" button="Back" @close="replay = null" />
  </div>
</template>
