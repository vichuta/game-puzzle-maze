<script setup lang="ts">
// Dumb "How to Play" page: illustrated rules, every action, every tile (live demo boards), chapters.
import type { ChapterInfo, TeachKind } from '~/game/wire-maze/levels'
import type { TutorialDemo } from '~/game/wire-maze/tutorials'
import type { Dir } from '~/game/wire-maze/types'
import botImg from '~/assets/img/bot/bot-right.svg'
import coreImg from '~/assets/img/core.svg'

defineProps<{ tutorials: Record<TeachKind, TutorialDemo>; order: TeachKind[]; chapters: ChapterInfo[] }>()
const emit = defineEmits<{ (e: 'back'): void; (e: 'play'): void; (e: 'teachers'): void }>()

const GOAL = { map: 'S . o\n# . .\nE o .', moves: ['right', 'right', 'down', 'down', 'left', 'left'] as Dir[] }
const BACK = { map: 'S . .\n. # E', moves: ['down', 'undo', 'right', 'right', 'down'] as (Dir | 'undo')[] }
const AROUND = { map: 'S # E\n│ # │\n└ ─ ┘', moves: ['down', 'down', 'right', 'right', 'up', 'up'] as Dir[] }

const RULES = [
  { icon: '1', en: 'One path only', th: 'วาดเส้นทางเดียวจาก START ไปหา Core' },
  { icon: '✕', en: 'No stepping twice', th: 'ช่องที่เดินแล้ว เดินทับซ้ำไม่ได้' },
  { icon: '▣', en: 'Grab every chip', th: 'เก็บชิปครบก่อน Core จึงจะเปิด' },
  { icon: '♥', en: 'No losing', th: 'ไม่มีแพ้ ไม่มีคะแนน — ถอยแล้วลองใหม่ได้เสมอ' }
]

const ACTIONS = [
  { name: 'Move', th: 'เดิน 1 ช่อง', keys: ['↑', '←', '↓', '→', 'W', 'A', 'S', 'D'], touch: 'แตะช่องข้าง Bot หรือ ลากนิ้ววาดเส้น' },
  { name: 'Step back', th: 'ถอย 1 ก้าว (Undo) — Boost ถอยทั้งสาย; ถอยออกจาก Portal ปลายทางจะกลับไปช่องก่อนเข้า Portal ทันที (ยืนบน Portal ไม่ได้)', keys: ['ทิศตรงข้าม', 'Z', '⌫'], touch: 'ลากย้อนเส้น หรือกดปุ่ม Undo' },
  { name: 'Rewind', th: 'ย้อนไปยืนที่ช่องนั้นทันที', keys: [], touch: 'แตะช่องใดก็ได้บนเส้นที่เดินมาแล้ว' },
  { name: 'Restart', th: 'เริ่มด่านใหม่', keys: ['R'], touch: 'ปุ่ม Restart' },
  { name: 'Hint', th: 'ไฮไลต์ช่องถัดไป 3 ครั้ง/ด่าน — ถ้าทางตันแล้วจะบอกให้ถอยก่อน', keys: ['H'], touch: 'ปุ่ม Hint 💡' },
  { name: 'Help', th: 'ดูแอนิเมชันกติกาช่องต่างๆ ซ้ำ', keys: [], touch: 'ปุ่ม ?' }
]

const FEEDBACK = [
  { en: 'Step', th: 'เดินได้ → เสียงติ๊กสูง + ลูกศรขาวบอกทิศบนเส้น + ตัวนับ 👣 steps เพิ่มขึ้น', tone: 'bg-blueLight-500' },
  { en: 'Back', th: 'ถอย → เสียงติ๊กต่ำ ท่อที่ Spin หมุนไว้หมุนกลับเอง', tone: 'bg-primary-600' },
  { en: 'Blocked', th: 'ไปไม่ได้ → Bot สั่น ช่องกระพริบแดง เสียงบัซ + ข้อความสั้นบอกเหตุผล', tone: 'bg-error-400' },
  { en: 'Fixed!', th: 'ถึง Core → เสียงไล่โน้ต ไปด่านต่อไป', tone: 'bg-green-400' }
]

const TILE_TEXT: Record<TeachKind, { th: string; skill: string }> = {
  exit: { th: 'ทางออก ล็อคจนกว่าจะเก็บชิปครบ', skill: 'เป้าหมาย' },
  chip: { th: 'เก็บให้ครบ ลำดับไหนก็ได้', skill: 'วางแผนลำดับ' },
  wall: { th: 'ห้ามผ่าน ต้องหาทางอ้อม — ทางอ้อมมักต้องใช้ตัวช่วย', skill: 'ข้อจำกัด' },
  key: { th: 'ต้องเก็บตามเลข 1 → 2 → 3 ผิดลำดับเดินเข้าไม่ได้', skill: 'เงื่อนไขลำดับ' },
  wire: { th: 'เข้าได้เฉพาะปลายท่อ และต้องออกปลายอีกด้าน', skill: 'เหตุ → ผล' },
  spin: { th: 'เหยียบแล้วท่อที่ยังไม่ใช้หมุน 90° ตามเข็ม ถอยออก = หมุนกลับ', skill: 'คาดการณ์ state' },
  boost: { th: 'ไหลตามลูกศรจนสุดสาย เข้าสวนลูกศรไม่ได้ — ไหลยาวแค่ไหนก็นับ 1 step (ตัวนับ 👣 บอกว่าประหยัดไปกี่ step)', skill: 'การกระทำที่ย้อนไม่ได้' },
  portal: { th: 'วาร์ปไปสีเดียวกัน แล้วเลือกทิศเอง (ใช้ได้ครั้งเดียว)', skill: 'เส้นทางไม่ต่อเนื่อง' }
}

const LOOP = ['Plan', 'Move', 'Stuck?', 'Step back', 'Fix it']
const LOOP_TH = ['มองทั้งแผนที่', 'เดินทีละก้าว', 'เจอทางตัน', 'ถอยกลับ', 'ลองทางใหม่']
const NEW_IN: string[] = ['Data Chip · Firewall', 'Key Chip 1 2 3', 'Wire', 'Spin Node', 'Boost', 'Portal', 'ทุกอย่างรวมกัน', 'ม.ต้น · 8×8']
const card = 'rounded-3xl bg-primary-900 p-5 ring-1 ring-primary-800 sm:p-6'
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
        <p class="font-game text-sm text-blueLight-300">How to Play · วิธีเล่น</p>
        <h1 class="font-game text-3xl font-extrabold leading-tight text-white sm:text-4xl">Draw one path. Grab the chips. Fix the Core.</h1>
      </div>
    </div>

    <!-- 1. Goal -->
    <section :class="card" class="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
      <div class="flex flex-col gap-4">
        <div class="flex items-center gap-3">
          <img :src="botImg" alt="Bot" class="h-16 w-16" />
          <span class="font-game text-3xl text-blueLight-400">→</span>
          <img :src="coreImg" alt="Core" class="h-14 w-14 rounded-xl bg-green-400 p-1" />
        </div>
        <h2 class="font-game text-2xl font-bold text-white">เป้าหมาย</h2>
        <p class="text-lg">Bot แฮกเข้าระบบเพื่อซ่อม <b class="text-white">Core</b> — ผู้เล่นวาด <b class="text-white">เส้นทางเดียว</b> จาก START ไปหา Core โดยเก็บชิปให้ครบระหว่างทาง</p>
        <ul class="grid gap-2 sm:grid-cols-2">
          <li v-for="r in RULES" :key="r.en" class="flex items-start gap-3 rounded-2xl bg-primary-950/60 p-3">
            <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blueLight-500 font-game text-lg font-extrabold text-primary-950">{{ r.icon }}</span>
            <span><b class="font-game text-white">{{ r.en }}</b><br /><span class="text-sm">{{ r.th }}</span></span>
          </li>
        </ul>
      </div>
      <figure class="w-56 justify-self-center sm:w-64">
        <WmDemo :map="GOAL.map" :moves="GOAL.moves" :cell="86" />
        <figcaption class="mt-2 text-center text-sm text-blueLight-400">เก็บชิป 2 อัน แล้วประตู Core จึงเปิด</figcaption>
      </figure>
    </section>

    <!-- 2. Actions -->
    <section class="flex flex-col gap-4">
      <h2 class="font-game text-2xl font-bold text-white">Actions · ผู้เล่นทำอะไรได้บ้าง</h2>
      <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <div class="grid gap-3 sm:grid-cols-2">
          <div v-for="a in ACTIONS" :key="a.name" class="flex flex-col gap-2 rounded-2xl bg-primary-900 p-4 ring-1 ring-primary-800">
            <p class="font-game text-xl font-bold text-white">{{ a.name }}</p>
            <p class="text-sm">{{ a.th }}</p>
            <div class="flex flex-wrap items-center gap-1.5">
              <kbd v-for="k in a.keys" :key="k" class="min-w-8 rounded-lg bg-primary-950 px-2 py-1 text-center font-game text-sm font-bold text-blueLight-200 shadow-[0_3px_0_#00285F] ring-1 ring-primary-700">{{ k }}</kbd>
            </div>
            <p class="text-sm text-blueLight-400">👆 {{ a.touch }}</p>
          </div>
        </div>
        <figure :class="card" class="flex w-full flex-col items-center gap-3 lg:w-72">
          <p class="font-game text-lg font-bold text-white">เลี้ยวผิด → ถอย → ไปต่อ</p>
          <WmDemo :map="BACK.map" :moves="BACK.moves" :cell="80" />
          <figcaption class="text-center text-sm text-blueLight-400">ลงล่างแล้วตัน กด ↑ (ทิศตรงข้าม) เพื่อถอย แล้วเลือกทางขวาแทน — นี่คือการ debug</figcaption>
        </figure>
      </div>
    </section>

    <!-- 3. Feedback -->
    <section :class="card" class="flex flex-col gap-4">
      <h2 class="font-game text-2xl font-bold text-white">Feedback · เกมตอบกลับอย่างไร</h2>
      <div class="grid gap-3 sm:grid-cols-4">
        <div v-for="f in FEEDBACK" :key="f.en" class="flex flex-col gap-2 rounded-2xl bg-primary-950/60 p-4">
          <span class="w-fit rounded-full px-3 py-0.5 font-game text-sm font-bold text-primary-950" :class="f.tone">{{ f.en }}</span>
          <p class="text-sm">{{ f.th }}</p>
        </div>
      </div>
    </section>

    <!-- 4. Tiles -->
    <section class="flex flex-col gap-4">
      <div>
        <h2 class="font-game text-2xl font-bold text-white">Tiles · ช่องต่างๆ บนกระดาน</h2>
        <p>ทุกภาพเล่นบน engine จริงของเกม</p>
      </div>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article v-for="k in order" :key="k" class="flex flex-col gap-3 rounded-2xl bg-primary-900 p-4 ring-1 ring-primary-800">
          <div class="flex min-h-28 items-center">
            <WmDemo :map="tutorials[k].map" :moves="tutorials[k].moves" :cell="52" />
          </div>
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-game text-xl font-bold text-white">{{ tutorials[k].title }}</h3>
            <span class="rounded-full bg-yellow-600/20 px-2 py-0.5 text-xs text-yellow-500">{{ TILE_TEXT[k].skill }}</span>
          </div>
          <p class="font-game text-blueLight-300">“{{ tutorials[k].line }}”</p>
          <p class="text-sm">{{ TILE_TEXT[k].th }}</p>
        </article>
      </div>
    </section>

    <!-- 5. Tools beat Firewalls -->
    <section :class="card" class="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
      <figure class="w-52 justify-self-center">
        <WmDemo :map="AROUND.map" :moves="AROUND.moves" :cell="76" />
      </figure>
      <div class="flex flex-col gap-2">
        <h2 class="font-game text-2xl font-bold text-white">ตัวช่วยคือทางผ่าน Firewall</h2>
        <p>Firewall ✕ ปิดทางตรงไว้ ส่วน <b class="text-white">Wire, Spin Node, Boost, Portal</b> คือทางเดียวที่พาไปถึง Core ได้</p>
        <p class="text-sm text-blueLight-400">ทุกด่านผ่านการตรวจด้วย solver: ถ้าเอาตัวช่วยบนเส้นทางออกไป (หรือ Spin Node ไม่หมุน) ด่านต้องผ่านไม่ได้ — จึงไม่มีตัวช่วยที่ “วางไว้เฉยๆ” ตัวหลอกมีแค่ไม่กี่อัน</p>
        <p class="text-sm text-blueLight-400">ปลาย Boost ไม่พาไปชน Firewall หรือขอบกระดาน และเส้นทางลับของแต่ละด่านวาดเป็นรูปทรง: ซิกแซก · ขดลวด · ตัว N · ตัว W · หวี</p>
      </div>
    </section>

    <!-- 6. Thinking loop -->
    <section class="flex flex-col gap-4">
      <h2 class="font-game text-2xl font-bold text-white">Thinking loop · วงจรคิดที่เด็กได้ฝึก</h2>
      <ol class="flex flex-wrap items-stretch gap-2">
        <li v-for="(s, i) in LOOP" :key="s" class="flex items-center gap-2">
          <div class="flex flex-col rounded-2xl bg-primary-900 px-4 py-3 ring-1 ring-primary-800">
            <span class="font-game text-lg font-bold" :class="i === 2 ? 'text-error-300' : i === 3 ? 'text-yellow-500' : 'text-white'">{{ s }}</span>
            <span class="text-sm">{{ LOOP_TH[i] }}</span>
          </div>
          <span v-if="i < LOOP.length - 1" class="font-game text-2xl text-blueLight-500">→</span>
          <span v-else class="font-game text-2xl text-blueLight-500">↺</span>
        </li>
      </ol>
    </section>

    <!-- 7. Chapters -->
    <section class="flex flex-col gap-4">
      <h2 class="font-game text-2xl font-bold text-white">Chapters · 8 บท 40 ด่าน</h2>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div v-for="(ch, i) in chapters" :key="ch.number" class="flex flex-col gap-2 rounded-2xl bg-primary-900 p-3 ring-1 ring-primary-800">
          <WmMapPreview v-if="ch.levels[0]" :level="ch.levels[0]" />
          <p class="font-game text-lg font-bold leading-tight text-white">{{ ch.number }}. {{ ch.title }}</p>
          <p class="text-xs text-blueLight-400">{{ ch.levels[0]?.cols }}×{{ ch.levels[0]?.rows }} · ใหม่: {{ NEW_IN[i] }}</p>
        </div>
      </div>
    </section>

    <div class="flex flex-wrap justify-center gap-3 pb-6">
      <button
        class="h-12 rounded-2xl bg-primary-700 px-8 font-game text-xl font-bold text-white shadow-[0_4px_0_#003C9B] transition active:translate-y-0.5 active:shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500"
        @click="emit('play')"
      >
        Play
      </button>
      <button class="h-12 rounded-2xl px-4 font-game text-base font-bold text-blueLight-300 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500" @click="emit('teachers')">
        For Teachers
      </button>
    </div>
  </div>
</template>
