// Bundles src/main.js (with three) and inlines it, plus the data, into ONE html file:
// dist/index.html. No network, no chunks, works at an opaque origin (file://, sandboxed iframe).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import esbuild from 'esbuild'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const SRC = path.resolve(arg('src', path.join(ROOT, 'src')))
const OUT_FILE = path.resolve(arg('out', path.join(ROOT, 'dist/index.html')))
const dataPath = path.join(ROOT, 'data/drives-2022-w2.json')
if (!fs.existsSync(dataPath)) { console.error('missing data/drives-2022-w2.json: run `npm run data` first'); process.exit(1) }

const out = await esbuild.build({
  entryPoints: [path.join(SRC, 'main.js')], bundle: true, minify: true, format: 'iife', target: 'es2020',
  write: false, legalComments: 'none', nodePaths: [path.join(ROOT, 'node_modules')], define: { 'process.env.NODE_ENV': '"production"' },
})
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const data = fs.readFileSync(dataPath, 'utf8').replace(/</g, '\\u003c')
let html = fs.readFileSync(path.join(SRC, 'template.html'), 'utf8')
const mark = '</body>'
if (html.split(mark).length !== 2) throw new Error('template must contain exactly one </body>')
html = html.replace(mark, () => `<script id="data" type="application/json">${data}</script>\n<script>${js}</script>\n</body>`)
fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true })
const dest = OUT_FILE
fs.writeFileSync(dest, html)
console.log(`wrote ${dest}: ${(html.length / 1024).toFixed(0)} KB (js ${(js.length / 1024).toFixed(0)} KB, data ${(data.length / 1024).toFixed(0)} KB)`)
