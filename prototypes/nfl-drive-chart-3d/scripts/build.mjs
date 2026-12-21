// Bundles src/main.js (with three) and inlines it, plus the data and each game's tracking frames
// (base64 of the gzipped file, one <script type="application/octet-stream"> per game, unpacked on
// demand in the page), into ONE html file: dist/index.html. No network, no chunks, works at an
// opaque origin (file://, sandboxed iframe).
//
// --hosted <dir>: the same page without the embedded frames, plus <dir>/frames/<game>.json (the
// gunzipped bytes of the same sha256-checked files, loaded by the page with fetch). A hosted artifact
// page may be at most 16 MiB and the embedded one is not; every other byte of the page is the same.
// Usage: node scripts/build.mjs [--src <dir>] [--out <file>] [--hosted <dir>]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import crypto from 'node:crypto'
import zlib from 'node:zlib'
import esbuild from 'esbuild'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const SRC = path.resolve(arg('src', path.join(ROOT, 'src')))
const HOSTED = arg('hosted', null) ? path.resolve(arg('hosted')) : null
const OUT_FILE = HOSTED ? path.join(HOSTED, 'index.html') : path.resolve(arg('out', path.join(ROOT, 'dist/index.html')))
const dataPath = path.join(ROOT, 'data/drives-2022-w2.json')
if (!fs.existsSync(dataPath)) { console.error('missing data/drives-2022-w2.json: run `npm run data` first'); process.exit(1) }
const framesDir = path.join(ROOT, 'data/frames')
const drives = JSON.parse(fs.readFileSync(dataPath, 'utf8'))
const frameFiles = Object.keys(drives.meta.frames.games).sort()
for (const g of frameFiles) if (!fs.existsSync(path.join(framesDir, `${g}.json.gz`))) { console.error(`missing data/frames/${g}.json.gz: run \`npm run data\` first`); process.exit(1) }

const out = await esbuild.build({
  entryPoints: [path.join(SRC, 'main.js')], bundle: true, minify: true, format: 'iife', target: 'es2020',
  write: false, legalComments: 'none', nodePaths: [path.join(ROOT, 'node_modules')], define: { 'process.env.NODE_ENV': '"production"' },
})
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const data = fs.readFileSync(dataPath, 'utf8').replace(/</g, '\\u003c')
let html = fs.readFileSync(path.join(SRC, 'template.html'), 'utf8')
const mark = '</body>'
if (html.split(mark).length !== 2) throw new Error('template must contain exactly one </body>')
const frameTags = frameFiles.map(g => {
  const gz = fs.readFileSync(path.join(framesDir, `${g}.json.gz`))
  const sha = crypto.createHash('sha256').update(gz).digest('hex')
  if (sha !== drives.meta.frames.games[g].sha256Gz) throw new Error(`data/frames/${g}.json.gz is not the file data/drives-2022-w2.json was built with`)
  if (HOSTED) { fs.mkdirSync(path.join(HOSTED, 'frames'), { recursive: true }); fs.writeFileSync(path.join(HOSTED, 'frames', `${g}.json`), zlib.gunzipSync(gz)); return '' }
  return `<script id="frames-${g}" type="application/octet-stream">${gz.toString('base64')}</script>`
}).filter(Boolean).join('\n')
if (HOSTED) {
  const head = '</head>'
  if (html.split(head).length !== 2) throw new Error('template must contain exactly one </head>')
  html = html.replace(head, () => '<meta name="field-frames" content="files:frames/">\n</head>')
}
html = html.replace(mark, () => `<script id="data" type="application/json">${data}</script>\n${frameTags}\n<script>${js}</script>\n</body>`)
fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true })
const dest = OUT_FILE
fs.writeFileSync(dest, html)
console.log(HOSTED
  ? `wrote ${dest}: ${(html.length / 1024).toFixed(0)} KB (js ${(js.length / 1024).toFixed(0)} KB, data ${(data.length / 1024).toFixed(0)} KB) and ${frameFiles.length} files in ${path.join(HOSTED, 'frames')}: ${(frameFiles.reduce((n, g) => n + fs.statSync(path.join(HOSTED, 'frames', `${g}.json`)).size, 0) / 1024 / 1024).toFixed(1)} MB`
  : `wrote ${dest}: ${(html.length / 1024).toFixed(0)} KB (js ${(js.length / 1024).toFixed(0)} KB, data ${(data.length / 1024).toFixed(0)} KB, tracking ${(frameTags.length / 1024 / 1024).toFixed(1)} MB in ${frameFiles.length} games)`)
