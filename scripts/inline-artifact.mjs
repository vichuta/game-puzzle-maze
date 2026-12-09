// Turns the static Nuxt build into ONE self-contained HTML file (for sharing as a Claude Artifact link).
// Usage: pnpm artifact   → artifact/index.html
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = '.output/public'
let html = readFileSync(join(root, 'index.html'), 'utf8')
const read = (href) => readFileSync(join(root, href.replace(/^\//, '')), 'utf8')

html = html.replace(/<link rel="modulepreload"[^>]*>\n?/g, '')
html = html.replace(/<link rel="stylesheet" href="(\/_nuxt\/[^"]+\.css)"[^>]*>/g, (_, href) => `<style>${read(href)}</style>`)
html = html.replace(/<script type="module" src="(\/_nuxt\/[^"]+\.js)"[^>]*><\/script>/g, (_, src) => {
  const js = read(src).replace(/<\/script/gi, '<\\/script')
  return `<script type="module">${js}</script>`
})
if (/\/_nuxt\//.test(html.replace(/buildAssetsDir:"\/_nuxt\/"/, ''))) throw new Error('A /_nuxt/ reference is left in the page')

mkdirSync('artifact', { recursive: true })
writeFileSync('artifact/index.html', html)
console.log(`artifact/index.html written (${(html.length / 1024).toFixed(0)} KB)`)
