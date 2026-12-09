<script setup lang="ts">
// Dumb, lightweight thumbnail of a level map for the gallery (plain divs, no images per cell).
import type { Dir, Level } from '~/game/wire-maze/types'

const props = defineProps<{ level: Level }>()

const ROT: Record<Dir, string> = { right: 'rotate-0', down: 'rotate-90', left: 'rotate-180', up: '-rotate-90' }
const PORTAL: Record<string, string> = { A: 'bg-portal-a', B: 'bg-portal-b', C: 'bg-portal-c', D: 'bg-portal-a' }
const CORNER_ROT = ['rotate-0', 'rotate-90', 'rotate-180', '-rotate-90']

const cells = computed(() => props.level.grid.flatMap((row, r) => row.map((tile, c) => ({ tile, k: `${r}-${c}` }))))
</script>

<template>
  <div
    class="grid gap-[2px] rounded-lg bg-primary-950 p-[3px]"
    :style="{ gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))` }"
    aria-hidden="true"
  >
    <div
      v-for="{ tile, k } in cells"
      :key="k"
      class="relative grid aspect-square place-items-center overflow-hidden rounded-[3px] font-game text-[9px] font-extrabold leading-none sm:text-[10px]"
      :class="{
        'bg-primary-900': tile.t === 'empty' || tile.t === 'wire' || tile.t === 'spin',
        'bg-gray-800': tile.t === 'wall',
        'bg-green-400 text-green-700': tile.t === 'start',
        'bg-green-500': tile.t === 'exit',
        'bg-orange-700 text-orange-950': tile.t === 'chip' || tile.t === 'key',
        'bg-green-500/80 text-green-700': tile.t === 'boost',
        [tile.t === 'portal' ? PORTAL[tile.id] : '']: tile.t === 'portal'
      }"
    >
      <span v-if="tile.t === 'start'">S</span>
      <span v-else-if="tile.t === 'key'">{{ tile.n }}</span>
      <span v-else-if="tile.t === 'chip'" class="h-1/3 w-1/3 rounded-[1px] bg-orange-950" />
      <span v-else-if="tile.t === 'wall'" class="text-gray-600">×</span>
      <span v-else-if="tile.t === 'exit'" class="h-1/2 w-1/2 rounded-full bg-white/90" />
      <span v-else-if="tile.t === 'spin'" class="text-yellow-600">↻</span>
      <span v-else-if="tile.t === 'boost'" :class="ROT[tile.dir]">»</span>
      <span v-else-if="tile.t === 'portal'" class="h-1/3 w-1/3 rounded-full bg-white/90" />
      <template v-else-if="tile.t === 'wire'">
        <span v-if="tile.shape === 'straight'" class="h-[22%] w-full bg-blueLight-400" :class="tile.rot % 2 ? 'rotate-90' : ''" />
        <span v-else class="absolute inset-0" :class="CORNER_ROT[tile.rot]">
          <span class="absolute left-[39%] top-0 h-[61%] w-[22%] bg-blueLight-400" />
          <span class="absolute left-[39%] top-[39%] h-[22%] w-[61%] bg-blueLight-400" />
        </span>
      </template>
    </div>
  </div>
</template>
