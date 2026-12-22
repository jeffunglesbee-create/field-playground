// Bundles src/main.js (three, and the sibling prototypes' stadium, camera fit, pose code and high-poly rig) with data/donors.json and
// data/replay.json into ONE html file: dist/index.html. No network, no chunks; works at file:// and in a sandboxed frame.
// Usage: node scripts/build.mjs [--src <dir>] [--out <file>]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SIB = path.resolve(ROOT, '../nfl-drive-chart-3d')
const esbuild = createRequire(path.join(SIB, 'package.json'))('esbuild')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const SRC = path.resolve(arg('src', path.join(ROOT, 'src'))), OUT = path.resolve(arg('out', path.join(ROOT, 'dist/index.html')))
for (const f of ['data/donors.json', 'data/replay.json']) if (!fs.existsSync(path.join(ROOT, f))) { console.error(`missing ${f}: run \`npm run donors\` / \`npm run record\` first`); process.exit(1) }
const out = await esbuild.build({
  entryPoints: [path.join(SRC, 'main.js')], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none',
  nodePaths: [path.join(SIB, 'node_modules')], define: { 'process.env.NODE_ENV': '"production"' },
})
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const inline = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/</g, '\\u003c')
const donors = inline('data/donors.json'), replay = inline('data/replay.json')
let html = fs.readFileSync(path.join(SRC, 'template.html'), 'utf8')
if (html.split('</body>').length !== 2) throw new Error('template must contain exactly one </body>')
html = html.replace('</body>', () => `<script id="donors" type="application/json">${donors}</script>\n<script id="replay" type="application/json">${replay}</script>\n<script>${js}</script>\n</body>`)
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, html)
console.log(`wrote ${OUT}: ${(html.length / 1024).toFixed(0)} KB (js ${(js.length / 1024).toFixed(0)} KB, donors ${(donors.length / 1024).toFixed(0)} KB, replay ${(replay.length / 1024).toFixed(0)} KB)`)
