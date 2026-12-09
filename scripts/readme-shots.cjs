// Capture the README screenshots (docs/images) from artifact/index.html with headless Edge over CDP.
// Run `pnpm artifact` first, then:  node scripts/readme-shots.cjs [banner,boost,spin,mixed,tutorial,guide,gallery]
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const proj = path.resolve(__dirname, '..')
const wsDir = fs.readdirSync(path.join(proj, 'node_modules/.pnpm')).find((d) => /^ws@8/.test(d))
const WebSocket = require(path.join(proj, 'node_modules/.pnpm', wsDir, 'node_modules/ws'))
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const profile = path.join(require('node:os').tmpdir(), 'wire-maze-shots-profile')
const out = path.join(proj, 'docs/images')
fs.mkdirSync(out, { recursive: true })
const fileUrl = 'file:///' + path.join(proj, 'artifact/index.html').replace(/\\/g, '/')
const sleep = (t) => new Promise((r) => setTimeout(r, t))

const proc = spawn(edge, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${profile}`, '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'], { stdio: 'ignore' })

async function main() {
  let target
  for (let i = 0; i < 40 && !target; i++) {
    await sleep(250)
    try {
      const list = await (await fetch('http://127.0.0.1:9333/json')).json()
      target = list.find((t) => t.type === 'page')
    } catch {}
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((r) => ws.once('open', r))
  let id = 0
  const pending = new Map()
  ws.on('message', (m) => {
    const msg = JSON.parse(m)
    if (msg.id && pending.has(msg.id)) pending.get(msg.id)(msg), pending.delete(msg.id)
  })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  const js = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1.5, mobile: false })
  const go = async (hash) => {
    await send('Page.navigate', { url: `${fileUrl}#${hash}` })
    await sleep(1200)
    await js(`location.hash = ${JSON.stringify(hash)}`)
    await sleep(600)
  }
  const closePopups = () => js(`(async()=>{for(let i=0;i<8;i++){const b=[...document.querySelectorAll('button')].find(b=>/Got it/.test(b.textContent));if(!b)break;b.click();await new Promise(r=>setTimeout(r,250))}})()`)
  const keys = (codes) => js(`(async()=>{for(const c of ${JSON.stringify(codes)}){window.dispatchEvent(new KeyboardEvent('keydown',{code:c,key:c,bubbles:true}));await new Promise(r=>setTimeout(r,180))}})()`)
  const shot = async (name) => {
    await sleep(900)
    const { result } = await send('Page.captureScreenshot', { format: 'png' })
    fs.writeFileSync(path.join(out, name), Buffer.from(result.data, 'base64'))
    console.log('saved', name)
  }
  await send('Page.enable')
  await send('Runtime.enable')

  const K = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' }
  const play = (dirs) => keys(dirs.map((d) => K[d]))
  const only = process.argv[2] ? process.argv[2].split(',') : null
  const want = (n) => !only || only.includes(n)

  await go('')
  await js(`localStorage.setItem('wire-maze-progress-v1', JSON.stringify({completed:[],seen:['exit','chip','wall','key','wire','spin','boost','portal']}))`)

  if (want('banner')) { await size(1280, 640); await go(''); await shot('banner.png') }

  await size(820, 760)
  if (want('boost')) {
    await go('c5-1')
    await keys(['KeyS', 'KeyS', 'KeyS', 'KeyS', 'KeyD', 'KeyD', 'KeyW'])
    await sleep(1200)
    await shot('gameplay-boost.png')
  }
  if (want('spin')) {
    await go('c4-3')
    await play(["right","up","up","up","up","left","down","down","down","left"])
    await sleep(1200)
    await shot('gameplay-spin.png')
  }
  if (want('mixed')) {
    await size(900, 860)
    await go('c7-2')
    await closePopups()
    await play(["up","right","down","down","left","left","up","up","left","down","down","down","right","right","right","right"])
    await sleep(1200)
    await shot('gameplay-mixed.png')
  }
  if (want('tutorial')) {
    await size(820, 760)
    await js(`localStorage.setItem('wire-maze-progress-v1', JSON.stringify({completed:[],seen:['exit','chip','wall','key','spin','boost','portal']}))`)
    await go('c3-1')
    await js('location.reload()')
    await sleep(3000)
    await shot('tutorial-popup.png')
  }
  if (want('guide')) { await size(1280, 900); await go('guide'); await sleep(1500); await shot('how-to-play.png') }
  if (want('gallery')) { await size(1280, 900); await go(''); await js('window.scrollTo(0, 1500)'); await shot('level-gallery.png') }

  ws.close()
}
main().catch((e) => console.error(e)).finally(() => proc.kill())
