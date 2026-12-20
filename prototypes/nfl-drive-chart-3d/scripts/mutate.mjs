// Mutation harness (Rule 90): break the thing each check exists to catch, require the verifier to go red.
// Each mutation asserts its anchor is UNIQUE and APPLIED before it builds; "not caught" with nothing
// mutated would be worse than no test.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null

const MUTATIONS = [
  { name: 'drop-one-player', file: 'main.js', find: 'for (let i = 0; i < n; i++) {\n    const id = T.ids[i]', rep: 'for (let i = 0; i < n - 1; i++) {\n    const id = T.ids[i]', expect: /22 players/ },
  { name: 'flip-field-axis', file: 'field.js', find: 'new THREE.Vector3(x - 60, h, HALF_W - y)', rep: 'new THREE.Vector3(x - 60, h, y - HALF_W)', expect: /positions equal the data at the snap/ },
  { name: 'los-off-by-ten', file: 'main.js', find: 'const losOff = p => 110 - p.yl', rep: 'const losOff = p => 100 - p.yl', expect: /LOS and first-down lines/ },
  { name: 'players-never-visible', file: 'main.js', find: 'rigG.visible = playG.visible = driveG.visible = mode === \'drive\'', rep: 'rigG.visible = false; playG.visible = driveG.visible = mode === \'drive\'', expect: /hiding the players changes the frame/ },
  { name: 'release-reads-wrong-column', file: 'main.js', find: 'const rx = hasRel ? T.r[i * 2] : sx, ry = hasRel ? T.r[i * 2 + 1] : sy', rep: 'const rx = hasRel ? T.r[i * 2 + 1] : sx, ry = hasRel ? T.r[i * 2] : sy', expect: /positions equal the data at the release/ },
  { name: 'roster-join-off-by-one', file: 'main.js', find: 'const info = DATA.players[id] ?? {}', rep: 'const info = DATA.players[id + 1] ?? {}', expect: /roster name and jersey/ },
  { name: 'interpolation-unlabelled', file: 'main.js', find: '`interpolated${ttt ?', rep: '`real${ttt ?', expect: /labelled interpolated/ },
  { name: 'label-shows-neighbours-name', file: 'main.js', find: 'const labelText = info => (S.names ? `${info.j ?? \'\'} ${lastName(info.n)}`', rep: 'const labelText = info => (S.names ? `${info.j ?? \'\'} ${lastName(DATA.players[String(Number(Object.keys(DATA.players).find(k => DATA.players[k] === info)) + 1)]?.n)}`', expect: /on-field labels/ },
  { name: 'selection-shows-wrong-player', file: 'main.js', find: "const b = $('cardBody'); const p = play(); const o = rigs.find(r => r.id === S.sel)", rep: "const b = $('cardBody'); const p = play(); const o = rigs[(rigs.findIndex(r => r.id === S.sel) + 1) % rigs.length]", expect: /player's record/ },
]

const out = []
for (const m of MUTATIONS) {
  if (only && m.name !== only) continue
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-'))
  fs.cpSync(path.join(ROOT, 'src'), path.join(tmp, 'src'), { recursive: true })
  const f = path.join(tmp, 'src', m.file); const s = fs.readFileSync(f, 'utf8')
  const n = s.split(m.find).length - 1
  if (n !== 1) { console.error(`ANCHOR NOT UNIQUE (${n}x) for ${m.name}: refusing to report a result`); process.exit(2) }
  const mutated = s.replace(m.find, () => m.rep)
  if (mutated === s) { console.error(`MUTATION NOT APPLIED for ${m.name}`); process.exit(2) }
  fs.writeFileSync(f, mutated)
  const dist = path.join(tmp, 'dist/index.html')
  execFileSync('node', [path.join(ROOT, 'scripts/build.mjs'), '--src', path.join(tmp, 'src'), '--out', dist], { stdio: 'pipe' })
  const r = spawnSync('node', [path.join(ROOT, 'scripts/verify.mjs'), '--dist', dist, '--result', path.join(tmp, 'r.json')], { encoding: 'utf8', timeout: 400000 })
  const failed = r.stdout.split('\n').filter(l => l.startsWith('FAIL')).map(l => l.replace(/^FAIL\s+/, '').replace(/\s+\[.*$/, ''))
  const caught = r.status === 1 && failed.some(l => m.expect.test(l))
  out.push({ name: m.name, caught, exit: r.status, failed })
  console.log(`${caught ? 'CAUGHT    ' : 'NOT CAUGHT'}  ${m.name}  exit=${r.status}  red: ${failed.join(' | ') || '(none)'}`)
  fs.rmSync(tmp, { recursive: true, force: true })
}
const missed = out.filter(o => !o.caught)
console.log(`\n${out.length - missed.length}/${out.length} mutations caught (anchors unique and applied before each run)`)
fs.writeFileSync(path.join(ROOT, 'data/mutation-result.json'), JSON.stringify({ at: new Date().toISOString(), out }, null, 1))
process.exit(missed.length ? 1 : 0)
