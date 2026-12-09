// Learning outcomes + standards mapping. `minigameMeta` is shaped like
// a typical minigame catalogue entry (grade, tags, standards, course LOs).

export interface LearningOutcome {
  code: string
  en: string
  th: string
  csta: string[]
}

export const LEARNING_OUTCOMES: LearningOutcome[] = [
  {
    code: 'LO1',
    en: 'Plan a sequence of steps from a start to a goal before acting.',
    th: 'วางแผนลำดับขั้นตอนจากจุดเริ่มต้นไปยังเป้าหมายก่อนลงมือทำ',
    csta: ['1B-AP-08', '1B-AP-10']
  },
  {
    code: 'LO2',
    en: 'Follow an ordering rule (1 → 2 → 3) while choosing a route.',
    th: 'ทำตามเงื่อนไขลำดับ (1 → 2 → 3) ขณะเลือกเส้นทาง',
    csta: ['1B-AP-10']
  },
  {
    code: 'LO3',
    en: 'Break a big board into smaller goals: reach the next chip, then the next.',
    th: 'แยกปัญหาใหญ่เป็นเป้าหมายย่อย: ไปชิปถัดไปทีละอัน',
    csta: ['1B-AP-11', '2-AP-13']
  },
  {
    code: 'LO4',
    en: 'Predict how a rule changes the board (wire direction, Spin Node rotation, Boost slide) and pick the tile that gets past a Firewall.',
    th: 'คาดการณ์ผลของกฎที่ทำให้กระดานเปลี่ยน (ทิศของท่อ, การหมุนของ Spin Node, การไหลของ Boost) และเลือกช่องตัวช่วยที่พาผ่าน Firewall ได้',
    csta: ['1B-AP-08']
  },
  {
    code: 'LO5',
    en: 'Find where a plan went wrong, step back to the last good point and try again (debugging).',
    th: 'หาจุดที่แผนผิด ถอยกลับไปยังจุดที่ยังถูก แล้วลองใหม่ (การดีบัก)',
    csta: ['1B-AP-15', '2-AP-17']
  },
  {
    code: 'LO6',
    en: 'Compare routes by their step count and choose the better one, e.g. a long Boost that saves many steps but cannot be undone halfway.',
    th: 'เปรียบเทียบเส้นทางด้วยจำนวน step แล้วเลือกเส้นที่ดีกว่า เช่น Boost ยาวที่ประหยัดหลาย step แต่ถอยกลางทางไม่ได้',
    csta: ['1B-AP-08']
  },
  {
    code: 'LO7',
    en: 'Combine several rules and helper tiles at once to solve a new, larger problem.',
    th: 'ใช้หลายกฎและช่องตัวช่วยร่วมกันเพื่อแก้ปัญหาใหม่ที่ใหญ่ขึ้น',
    csta: ['1B-AP-11', '2-AP-13']
  }
]

export const CSTA_TEXT: Record<string, string> = {
  '1B-AP-08': 'Compare and refine multiple algorithms for the same task and determine which is the most appropriate.',
  '1B-AP-10': 'Create programs that include sequences, events, loops, and conditionals.',
  '1B-AP-11': 'Decompose (break down) problems into smaller, manageable subproblems to facilitate the program development process.',
  '1B-AP-15': 'Test and debug (identify and fix errors in) a program or algorithm to ensure it runs as intended.',
  '2-AP-13': 'Decompose problems and subproblems into parts to facilitate the design, implementation, and review of programs.',
  '2-AP-17': 'Systematically test and refine programs using a range of test cases.'
}

/** Standards the game only partly covers: said plainly so the mapping is not over-claimed. */
export const CSTA_NOTES: Record<string, string> = {
  '1B-AP-10':
    'Partial fit: players build a sequence of moves with conditions (key order, wire ends), but they do not write a program. A "plan the moves, then run" mode would make this a direct fit.',
  '2-AP-17':
    'Partial fit: players test a route and fix it by stepping back, but they do not design a set of test cases.'
}

export interface ChapterMap {
  chapter: number
  title: string
  mechanic: string
  thinking: string
  lo: string[]
}

export const CHAPTER_MAP: ChapterMap[] = [
  { chapter: 1, title: 'Data Chips', mechanic: 'Collect all chips, any order. No walking back over your path.', thinking: 'Sequencing, planning ahead, spotting the route shape (zigzag, spiral, N, W)', lo: ['LO1', 'LO3', 'LO5'] },
  { chapter: 2, title: 'Key Chips', mechanic: 'Chips must be taken 1 → 2 → 3.', thinking: 'Ordering rules, sub-goals', lo: ['LO1', 'LO2', 'LO3', 'LO5'] },
  { chapter: 3, title: 'Wires', mechanic: 'Enter a wire from an open end; it forces where you leave. Wires are the way past Firewalls.', thinking: 'Constraints, cause → effect, choosing the right tool', lo: ['LO3', 'LO4', 'LO5'] },
  { chapter: 4, title: 'Spin Nodes', mechanic: 'Each Spin Node turns every unused wire 90° clockwise; stepping back turns them back. Every Spin Node is needed.', thinking: 'State change, prediction', lo: ['LO4', 'LO5', 'LO6'] },
  { chapter: 5, title: 'Boosts', mechanic: 'Slide 3–6 cells along the arrows; the whole slide counts as 1 step. Cannot enter against the arrow.', thinking: 'Irreversible actions, comparing step counts', lo: ['LO4', 'LO6'] },
  { chapter: 6, title: 'Portals', mechanic: 'Jump to the same-colour portal, then pick any direction. Stepping back from the far side returns to before the portal.', thinking: 'Non-local moves, route comparison', lo: ['LO3', 'LO6'] },
  { chapter: 7, title: 'Full System', mechanic: 'Every rule together on 7×7 boards.', thinking: 'Combining rules and tools, decomposition', lo: ['LO3', 'LO5', 'LO7'] },
  { chapter: 8, title: 'Bonus: Hard Mode', mechanic: '8×8 boards for lower-secondary students.', thinking: 'Systematic search, longer plans', lo: ['LO5', 'LO6', 'LO7'] }
]

/** Catalogue entry for the game (curriculum fields). */
export const minigameMeta = {
  name: 'Wire Maze',
  tags: ['Algorithm', 'Logical Thinking', 'Problem Solving', 'Debugging'],
  grade: 'Grade 3-5',
  grades: ['Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'],
  lesson: 'Algorithm, Decomposition, Debugging',
  thaiTags: ['ว 4.2 ป.3/1', 'ว 4.2 ป.4/1', 'ว 4.2 ป.5/1', 'ว 4.2 ป.6/1', 'ว 4.2 ม.1/1'],
  cstaTags: ['1B-AP-08', '1B-AP-10', '1B-AP-11', '1B-AP-15', '2-AP-13', '2-AP-17'],
  courseLo: LEARNING_OUTCOMES.map((l) => `${l.code}: ${l.en}`),
  levels: 40
}
