<script setup lang="ts">
// Dumb cell: draws one tile from props. No game logic here.
import type { BotPose, Dir, Tile } from '~/game/wire-maze/types'

import botUp from '~/assets/img/bot/bot-up.svg'
import botDown from '~/assets/img/bot/bot-down.svg'
import botLeft from '~/assets/img/bot/bot-left.svg'
import botRight from '~/assets/img/bot/bot-right.svg'
import botFailed from '~/assets/img/bot/bot-failed.svg'
import botWin from '~/assets/img/bot/bot-win.svg'
import coreImg from '~/assets/img/core.svg'

const props = withDefaults(
  defineProps<{
    tile: Tile
    turns?: number // quarter-turns for wires (unbounded, for smooth rotation)
    visited?: boolean
    head?: boolean
    pose?: BotPose // which Bot picture to show on the head cell
    links?: Dir[] // path connections to neighbours
    outDir?: Dir | null // direction the path leaves this cell (small white arrow)
    exitOpen?: boolean
    nextKey?: boolean
    hint?: boolean
    flash?: number // changes each time this cell blocks a move
  }>(),
  { turns: 0, visited: false, head: false, pose: 'down', links: () => [], outDir: null, exitOpen: false, nextKey: false, hint: false, flash: 0 }
)

const BOT: Record<BotPose, string> = { up: botUp, down: botDown, left: botLeft, right: botRight, failed: botFailed, win: botWin }
const PORTAL_BG: Record<string, string> = { A: 'bg-portal-a', B: 'bg-portal-b', C: 'bg-portal-c', D: 'bg-portal-a' }
const BOOST_ROT: Record<Dir, string> = { right: 'rotate-0', down: 'rotate-90', left: 'rotate-180', up: '-rotate-90' }
// small arrow sits on the edge the path leaves through, pointing the way Bot walked
const ARROW_POS: Record<Dir, string> = {
  right: 'right-[2%] top-1/2 -translate-y-1/2 rotate-0',
  down: 'bottom-[2%] left-1/2 -translate-x-1/2 rotate-90',
  left: 'left-[2%] top-1/2 -translate-y-1/2 rotate-180',
  up: 'top-[2%] left-1/2 -translate-x-1/2 -rotate-90'
}
const LINK_POS: Record<Dir, string> = {
  up: 'left-1/2 top-0 h-1/2 w-[18%] -translate-x-1/2',
  down: 'left-1/2 bottom-0 h-1/2 w-[18%] -translate-x-1/2',
  left: 'top-1/2 left-0 w-1/2 h-[18%] -translate-y-1/2',
  right: 'top-1/2 right-0 w-1/2 h-[18%] -translate-y-1/2'
}

const base = computed(() => {
  const t = props.tile.t
  if (t === 'wall') return 'bg-gray-900 border-gray-800'
  if (t === 'start') return 'bg-green-400 border-green-300'
  if (t === 'boost') return props.visited ? 'bg-green-400 border-green-200' : 'bg-green-500/80 border-green-400'
  if (t === 'portal') return `${PORTAL_BG[props.tile.id]} border-white/40 ${props.visited ? 'opacity-60' : ''}`
  if (t === 'exit') return props.exitOpen ? 'bg-green-400 border-green-200' : 'bg-primary-900 border-primary-800'
  if (props.visited) return 'bg-blueLight-500 border-blueLight-300'
  if (t === 'chip' || t === 'key') return 'bg-orange-700 border-orange-500'
  return 'bg-primary-900 border-primary-800'
})
</script>

<template>
  <div
    class="relative aspect-square select-none overflow-hidden rounded-[14%] border-2 transition-colors duration-200"
    :class="[base, flash ? 'animate-shake' : '']"
    :data-flash="flash"
  >
    <!-- path connectors -->
    <span v-for="d in links" :key="d" class="absolute rounded-sm bg-blueLight-200/90" :class="LINK_POS[d]" />

    <!-- empty cell corner brackets -->
    <svg v-if="tile.t === 'empty' && !visited" viewBox="0 0 100 100" class="absolute inset-0 h-full w-full text-primary-700/70">
      <path d="M18 34V18h16M66 18h16v16M82 66v16H66M34 82H18V66" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" />
    </svg>

    <!-- Firewall -->
    <svg v-if="tile.t === 'wall'" viewBox="0 0 100 100" class="absolute inset-0 h-full w-full text-gray-700">
      <path d="M24 24 76 76M76 24 24 76" stroke="currentColor" stroke-width="12" stroke-linecap="round" />
    </svg>

    <!-- START -->
    <div v-if="tile.t === 'start'" class="absolute inset-0 flex flex-col items-center justify-center font-game font-extrabold leading-none text-green-700">
      <svg viewBox="0 0 20 10" class="mb-[6%] w-[22%]"><path d="M2 1h16L10 9z" fill="currentColor" /></svg>
      <span class="text-[clamp(8px,1.6vw,15px)] tracking-wide">START</span>
    </div>

    <!-- Data Chip / Key Chip -->
    <svg v-if="tile.t === 'chip' || tile.t === 'key'" viewBox="0 0 100 100" class="absolute inset-0 h-full w-full" :class="visited ? 'text-white/40' : 'text-orange-950'">
      <rect x="26" y="26" width="48" height="48" rx="8" fill="none" stroke="currentColor" stroke-width="6" />
      <path d="M38 26v-10M50 26v-10M62 26v-10M38 84v-10M50 84v-10M62 84v-10M26 38h-10M26 50h-10M26 62h-10M84 38h-10M84 50h-10M84 62h-10" stroke="currentColor" stroke-width="5" stroke-linecap="round" />
      <text v-if="tile.t === 'key'" x="50" y="63" text-anchor="middle" font-size="38" font-weight="800" fill="currentColor" font-family="'Baloo 2', sans-serif">{{ tile.n }}</text>
      <rect v-else x="40" y="40" width="20" height="20" rx="3" fill="currentColor" />
    </svg>
    <span v-if="nextKey && !visited" class="absolute inset-[6%] animate-glow rounded-[14%] border-4 border-yellow-500" />

    <!-- Wire -->
    <svg
      v-if="tile.t === 'wire'"
      viewBox="0 0 100 100"
      class="absolute inset-0 h-full w-full transition-transform duration-300 ease-out"
      :style="{ transform: `rotate(${turns * 90}deg)` }"
    >
      <g :class="visited ? 'text-white' : 'text-blueLight-400'">
        <path v-if="tile.shape === 'straight'" d="M0 50H100" stroke="currentColor" stroke-width="26" />
        <path v-else d="M50 0V38Q50 50 62 50H100" fill="none" stroke="currentColor" stroke-width="26" />
      </g>
      <g :class="visited ? 'text-blueLight-600' : 'text-primary-950'">
        <path v-if="tile.shape === 'straight'" d="M0 50H100" stroke="currentColor" stroke-width="10" />
        <path v-else d="M50 0V38Q50 50 62 50H100" fill="none" stroke="currentColor" stroke-width="10" />
      </g>
    </svg>

    <!-- Spin Node -->
    <svg v-if="tile.t === 'spin'" viewBox="0 0 100 100" class="absolute inset-0 h-full w-full" :class="visited ? 'text-white' : 'text-yellow-600'">
      <path d="M72 38A26 26 0 1 0 74 60" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" />
      <path d="M60 30 78 26 76 46z" fill="currentColor" />
    </svg>

    <!-- Boost -->
    <svg v-if="tile.t === 'boost'" viewBox="0 0 100 100" class="absolute inset-0 h-full w-full text-green-700" :class="BOOST_ROT[tile.dir]">
      <path d="M26 28 46 50 26 72M52 28 72 50 52 72" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" />
    </svg>

    <!-- Portal -->
    <svg v-if="tile.t === 'portal'" viewBox="0 0 100 100" class="absolute inset-0 h-full w-full text-white/90" :class="visited ? '' : 'animate-spin-slow'">
      <path d="M50 50m0-30a30 30 0 0 1 30 30M50 50m30 0a30 30 0 0 1-30 30M50 50m0 30a30 30 0 0 1-30-30M50 50m-30 0a30 30 0 0 1 30-30" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" transform="rotate(20 50 50)" />
      <circle cx="50" cy="50" r="9" fill="currentColor" />
    </svg>

    <!-- Core (exit) -->
    <template v-if="tile.t === 'exit'">
      <img :src="coreImg" alt="Core" class="absolute inset-[10%] h-[80%] w-[80%] object-contain transition" :class="exitOpen ? 'animate-floaty' : 'opacity-50 grayscale'" draggable="false" />
      <svg v-if="!exitOpen" viewBox="0 0 100 100" class="absolute bottom-[4%] right-[4%] h-[38%] w-[38%] text-orange-600">
        <rect x="22" y="46" width="56" height="44" rx="8" fill="currentColor" />
        <path d="M34 48V34a16 16 0 0 1 32 0v14" fill="none" stroke="currentColor" stroke-width="10" />
      </svg>
    </template>

    <!-- direction arrow -->
    <svg v-if="outDir" viewBox="0 0 10 12" class="absolute z-[5] h-[26%] w-[22%] text-blueLight-800" :class="ARROW_POS[outDir]" aria-hidden="true">
      <path d="M1.5 1.5 8.5 6 1.5 10.5z" fill="white" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
    </svg>

    <!-- hint pulse -->
    <span v-if="hint" class="absolute inset-[8%] animate-hint rounded-full border-4 border-yellow-500" />

    <!-- Bot -->
    <img
      v-if="head"
      :key="pose"
      :src="BOT[pose]"
      alt="Bot"
      class="absolute inset-[8%] z-10 h-[84%] w-[84%] animate-pop object-contain drop-shadow-[0_3px_0_rgba(0,20,51,0.6)]"
      draggable="false"
    />

    <!-- blocked flash -->
    <span v-if="flash" :key="flash" class="absolute inset-0 animate-flash bg-error-500/70 opacity-0" />
  </div>
</template>
