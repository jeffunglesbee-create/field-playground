// Bundles src/main.js (three, and the sibling prototype's stadium, decoder, camera fit and pose code) with data/clip.json into ONE html file:
// dist/index.html. No network, no chunks; works at file:// and in a sandboxed frame.
// Usage: node scripts/build.mjs [--src <dir>] [--out <file>]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SIB = path.resolve(ROOT, '../nfl-drive-chart-3d')
const require = createRequire(path.join(SIB, 'package.json'))
const esbuild = require('esbuild')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const SRC = path.resolve(arg('src', path.join(ROOT, 'src'))), OUT = path.resolve(arg('out', path.join(ROOT, 'dist/index.html')))
const clip = path.join(ROOT, 'data/clip.json')
if (!fs.existsSync(clip)) { console.error('missing data/clip.json: run `npm run clip` first'); process.exit(1) }
const out = await esbuild.build({
  entryPoints: [path.join(SRC, 'main.js')], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none',
  nodePaths: [path.join(SIB, 'node_modules')], define: { 'process.env.NODE_ENV': '"production"' },
})
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const data = fs.readFileSync(clip, 'utf8').replace(/</g, '\\u003c')
let html = fs.readFileSync(path.join(SRC, 'template.html'), 'utf8')
if (html.split('</body>').length !== 2) throw new Error('template must contain exactly one </body>')
html = html.replace('</body>', () => `<script id="data" type="application/json">${data}</script>\n<script>${js}</script>\n</body>`)
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, html)
console.log(`wrote ${OUT}: ${(html.length / 1024).toFixed(0)} KB (js ${(js.length / 1024).toFixed(0)} KB, data ${(data.length / 1024).toFixed(0)} KB)`)
