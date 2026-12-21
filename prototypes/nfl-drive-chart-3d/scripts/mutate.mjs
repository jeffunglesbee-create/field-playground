// Mutation harness (Rule 90): break the thing each check exists to catch, require the verifier to go red.
//
// Two kinds of mutant, each run in a throwaway copy so the working tree is never touched:
//   source  - one edit in src/ (or, for `script`, in scripts/build.mjs), rebuilt into a temp dist (the
//             hosted build, with `hosted`), then scripts/verify.mjs is run on it (a sample of every
//             STRIDE-th play, the same checks as the full run); it must exit 1 and one of the FAILED
//             checks must be the one the mutant is aimed at.
//   build   - one edit in scripts/frames-lib.mjs, or one flipped byte in a cached capture file, then
//             scripts/build-drive-data.mjs runs on a temp copy; it must exit non-zero with an ASSERT
//             FAILED line naming what it is aimed at.
// Every mutation asserts its anchor is UNIQUE and that the edit CHANGED the text before anything runs;
// "not caught" with nothing mutated would be worse than no test, so a bad anchor aborts with exit 2.
//
// Usage: node scripts/mutate.mjs [--only <name>[,<name>...]] [--stride N] [--jobs N]
//   Writes data/mutation-result.json (name, kind, caught, exit, which checks went red, the denominator).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn, execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const only = arg('only', null), STRIDE = Number(arg('stride', 12)), JOBS = Number(arg('jobs', 3))
const LAB_EXTRACT = path.resolve(ROOT, '../../../field-laboratory/data/bdb-event-frames-2022-w2.json')

// ---- source mutants -------------------------------------------------------------------------------
const SRC = [
  // decoding the capture
  { name: 'decode-ignores-deltas', file: 'frames.js', find: 'v = s[i - 1] + arr[k * n + i]', rep: 'v = arr[k * n + i]', expect: /page unpacks every play/ },
  { name: 'decode-angle-wrap-removed', file: 'frames.js', find: 'v = s[i - 1] + arr[k * n + i]\n    if (wrap) v = ((v % wrap) + wrap) % wrap\n', rep: 'v = s[i - 1] + arr[k * n + i]\n', expect: /page unpacks every play/ },
  { name: 'decode-x-reads-y', file: 'frames.js', find: 'Float64Array.from(q.x[k], v => v / SCALE.x)', rep: 'Float64Array.from(q.y[k], v => v / SCALE.x)', expect: /page unpacks every play/ },
  { name: 'decode-orientation-scale', file: 'frames.js', find: 'const SCALE = { x: 100, y: 100, s: 100, a: 100, o: 10 }', rep: 'const SCALE = { x: 100, y: 100, s: 100, a: 100, o: 100 }', expect: /page unpacks every play|body orientation/ },
  // frames, time and interpolation
  { name: 'timeline-snap-off-by-one', file: 'frames.js', find: "f[1] === 'SNAP')[0]", rep: "f[1] === 'SNAP')[0] + 1", expect: /play record equals the capture/ },
  { name: 'sample-frame-off-by-one', file: 'frames.js', find: 'Math.min(P.n - 1, Math.floor(f)))', rep: 'Math.min(P.n - 1, Math.floor(f) + 1))', expect: /rendered position|body orientation/ },
  { name: 'interpolation-floor-only', file: 'frames.js', find: 'u = Math.min(1, Math.max(0, f - i0))', rep: 'u = 0', expect: /halfway between/ },
  { name: 'interpolation-half-weight', file: 'frames.js', find: 'const lerp = (a, b, u) => a + (b - a) * u', rep: 'const lerp = (a, b, u) => a + (b - a) * u * 0.5', expect: /halfway between/ },
  { name: 'facing-longer-arc', file: 'frames.js', find: 'let d = ((b - a + 540) % 360) - 180', rep: 'let d = b - a', expect: /halfway between/ },
  { name: 'top-speed-from-acceleration', file: 'frames.js', find: 'if (s[i] > top) { top = s[i]; topAt = i }', rep: 'if (a[i] > top) { top = a[i]; topAt = i }', expect: /top speed and distance|card/ },
  { name: 'distance-run-halved', file: 'frames.js', find: 'cum[i] = cum[i - 1] + seg', rep: 'cum[i] = cum[i - 1] + seg * 0.5', expect: /top speed and distance|card/ },
  { name: 'ball-never-arcs', file: 'frames.js', find: 'return BALL_CARRY + peak * 4 * u * (1 - u)', rep: 'return BALL_CARRY', expect: /ball on the ground/ },
  // the page
  { name: 'yaw-mirrored', file: 'main.js', find: 'Math.PI / 2 - (deg * Math.PI) / 180', rep: 'Math.PI / 2 + (deg * Math.PI) / 180', expect: /body orientation/ },
  { name: 'yaw-without-quarter-turn', file: 'main.js', find: 'Math.PI / 2 - (deg * Math.PI) / 180', rep: '-(deg * Math.PI) / 180', expect: /body orientation/ },
  { name: 'field-axis-flipped', file: 'field.js', find: 'new THREE.Vector3(x - 60, h, HALF_W - y)', rep: 'new THREE.Vector3(x - 60, h, y - HALF_W)', expect: /rendered position/ },
  { name: 'ball-follows-wrong-entity', file: 'main.js', find: 'const b = sampleAt(PF, 22, f), w = toWorld(b.x, b.y)', rep: 'const b = sampleAt(PF, 21, f), w = toWorld(b.x, b.y)', expect: /football is drawn/ },
  { name: 'drop-one-player', file: 'main.js', find: 'for (let i = 0; i < T.ids.length; i++) {\n    const id = T.ids[i], side = T.side[i]', rep: 'for (let i = 0; i < T.ids.length - 1; i++) {\n    const id = T.ids[i], side = T.side[i]', expect: /22 rigs/ },
  { name: 'roster-join-neighbour', file: 'main.js', find: 'const info = DATA.players[id]\n    const pos = info.p', rep: 'const info = DATA.players[T.ids[(i + 1) % T.ids.length]]\n    const pos = info.p', expect: /roster|labels|card/ },
  { name: 'players-never-visible', file: 'main.js', find: "rigG.visible = playG.visible = driveG.visible = mode === 'drive'", rep: "rigG.visible = false; playG.visible = driveG.visible = mode === 'drive'", expect: /hiding the players changes the frame/ },
  { name: 'los-off-by-ten', file: 'main.js', find: 'const losOff = p => 110 - p.yl', rep: 'const losOff = p => 100 - p.yl', expect: /LOS and first-down lines/ },
  { name: 'label-shows-position-not-name', file: 'main.js', find: "(S.names ? `${info.j ?? ''} ${lastName(info.n)}`", rep: "(S.names ? `${info.j ?? ''} ${lastName(info.p)}`", expect: /on-field labels/ },
  { name: 'selection-shows-neighbour', file: 'main.js', find: "const b = $('cardBody'); const p = play(); const o = rigs.find(r => r.id === S.sel)", rep: "const b = $('cardBody'); const p = play(); const o = rigs[(rigs.findIndex(r => r.id === S.sel) + 1) % rigs.length]", expect: /card: each of 22/ },
  { name: 'card-top-speed-from-acceleration', file: 'main.js', find: '${mph(st.top).toFixed(1)} mph (${st.top.toFixed(1)} yd/s)', rep: '${mph(st.peakA).toFixed(1)} mph (${st.peakA.toFixed(1)} yd/s)', expect: /card: each of 22/ },
  { name: 'time-label-swapped', file: 'main.js', find: "real ? 'recorded sample' : 'interpolated'", rep: "real ? 'interpolated' : 'recorded sample'", expect: /recorded samples are labelled|halfway between|scrubber maps tenths/ },
  { name: 'event-tick-misplaced', file: 'main.js', find: 't.style.left = `${(i / (S.PF.n - 1)) * 100}%`', rep: 't.style.left = `${(i / S.PF.n) * 100}%`', expect: /event ticks/ },
  { name: 'snap-button-off-by-one', file: 'main.js', find: "$('toSnap').addEventListener('click', () => jump(S.tl.sn))", rep: "$('toSnap').addEventListener('click', () => jump(S.tl.sn + 1))", expect: /transport: Snap/ },
  { name: 'playback-ignores-speed', file: 'main.js', find: '(dt * 1000 * S.speed) / FRAME_MS', rep: '(dt * 1000) / FRAME_MS', expect: /playback: 2x/ },
  // layout: the sizes an artifact frame can have (template.html is the stylesheet, main.js the camera and wheel)
  { name: 'layout-canvas-can-collapse', file: 'template.html', find: 'grid-template-rows: minmax(300px, 1fr) auto auto; grid-template-areas: "view" "note" "bottom"', rep: 'grid-template-rows: minmax(0, 1fr) auto auto; grid-template-areas: "view" "note" "bottom"', expect: /canvas is at least 320 x 260/ },
  { name: 'layout-canvas-fixed-size', file: 'template.html', find: '#gl { position: absolute; inset: 0; width: 100%; height: 100%;', rep: '#gl { position: absolute; inset: 0; width: 300px; height: 150px;', expect: /canvas is at least 320 x 260/ },
  { name: 'layout-stacked-view-loses-ratio', file: 'template.html', find: 'aspect-ratio: 4 / 3; min-height: 260px;', rep: 'min-height: 260px;', expect: /canvas is at least 320 x 260/ },
  { name: 'layout-note-back-over-the-canvas', file: 'template.html', find: '#note { grid-area: note; margin: 8px 12px 0; color: #cfd6df;', rep: '#note { grid-area: view; align-self: start; justify-self: start; position: relative; z-index: 3; margin: 10px 0 0 12px; max-width: min(480px, calc(100% - 24px)); color: #cfd6df;', expect: /note is wholly outside it/ },
  { name: 'layout-labels-layer-takes-the-pointer', file: 'template.html', find: '#labels { position: absolute; inset: 0; pointer-events: none;', rep: '#labels { position: absolute; inset: 0; pointer-events: auto;', expect: /nothing sits on top of the canvas/ },
  { name: 'layout-controls-overlay-canvas', file: 'template.html', find: '#bottom { grid-area: bottom; display: flex;', rep: '#bottom { grid-area: view; align-self: end; position: relative; z-index: 4; display: flex;', expect: /nothing covers the canvas/ },
  { name: 'layout-stage-clips-instead-of-scrolling', file: 'template.html', find: '#stage { grid-area: stage; min-width: 0; min-height: 0; overflow-y: auto;', rep: '#stage { grid-area: stage; min-width: 0; min-height: 0; overflow-y: hidden;', expect: /cut off by overflow hidden/ },
  { name: 'layout-stacked-page-cannot-scroll', file: 'template.html', find: '  html { height: auto; overflow-y: auto; } body { height: auto; overflow: visible; }', rep: '  html { height: 100%; overflow: hidden; } body { height: auto; overflow: visible; }', expect: /cut off by overflow hidden|stacked, the page is taller/ },
  { name: 'layout-stacked-app-stays-fixed', file: 'template.html', find: '  #app { position: relative; inset: auto; min-height: 100vh;', rep: '  #app { position: fixed; inset: 0; min-height: 100vh;', expect: /stacked layout is on exactly|stacked, the page is taller|every control/ },
  { name: 'layout-stacked-drives-list-capped', file: 'template.html', find: '  #left { border-top: 1px solid var(--line); } /* no height cap', rep: '  #left { max-height: min(520px, 70vh); border-top: 1px solid var(--line); } /* no height cap', expect: /drives list and the play panel show all their content/ },
  { name: 'reveal-never-scrolls', file: 'main.js', find: "$('view').scrollIntoView({ block: 'start',", rep: "$('view').getBoundingClientRect({ block: 'start',", expect: /scrolls the page back so the whole canvas is in view/ },
  { name: 'reveal-aligns-to-the-bottom', file: 'main.js', find: "$('view').scrollIntoView({ block: 'start',", rep: "$('view').scrollIntoView({ block: 'end',", expect: /scrolls the page back so the whole canvas is in view/ },
  { name: 'reveal-also-when-wide', file: 'main.js', find: 'if (!matchMedia(STACK_MQ).matches) return\n  const r = $(\'view\')', rep: "if (false) return\n  const r = $('view')", expect: /wide, a click on a drive moves neither/ },
  { name: 'reveal-ignores-canvas-in-view', file: 'main.js', find: 'if (r.top >= 0 && r.bottom <= innerHeight) return', rep: 'if (false) return', expect: /whole canvas already in view leaves the page/ },
  { name: 'reveal-ignores-reduced-motion', file: 'main.js', find: "matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'", rep: "'smooth'", expect: /reduced motion, the scroll back/ },
  { name: 'strip-selection-scrolls-the-page-again', file: 'main.js', find: 'if (on) centreChip(c) })', rep: "if (on) c.scrollIntoView({ block: 'nearest', inline: 'center' }) })", expect: /does not move the page|scrolls the page back so the whole canvas is in view/ },
  { name: 'strip-selection-never-scrolls-the-strip', file: 'main.js', find: "box.scrollLeft += (cr.left + cr.width / 2) - (br.left + br.width / 2)", rep: "void (cr, br)", expect: /scrolls the play strip to it/ },
  { name: 'layout-controls-overflow-sideways', file: 'template.html', find: '#ctl .grp { display: inline-flex; flex-wrap: wrap; max-width: 100%;', rep: '#ctl .grp { display: inline-flex;', expect: /no horizontal scroll/ },
  { name: 'layout-css-query-drops-aspect', file: 'template.html', find: '@media (max-width: 999px), (max-aspect-ratio: 5/4) {', rep: '@media (max-width: 999px) {', expect: /stacked layout is on exactly|the query is width/ },
  { name: 'layout-js-query-drifts-from-css', file: 'main.js', find: "const STACK_MQ = '(max-width: 999px), (max-aspect-ratio: 5/4)'", rep: "const STACK_MQ = '(max-width: 899px), (max-aspect-ratio: 5/4)'", expect: /stacked layout is on exactly|the query is width/ },
  { name: 'camera-fov-never-fitted', file: 'main.js', find: 'aspect >= REF_ASPECT ? base : Math.min(', rep: 'true ? base : Math.min(', expect: /camera keeps the 1.5:1/ },
  { name: 'camera-fov-fit-starts-too-low', file: 'main.js', find: 'const REF_ASPECT = 1.5,', rep: 'const REF_ASPECT = 1.0,', expect: /camera keeps the 1.5:1/ },
  { name: 'camera-all22-looks-from-a-different-angle', file: 'main.js', find: 'default: return { pos: V(X0 - 31, 28, 2), target: V(X0 + 6, 0, 0) }', rep: 'default: return { pos: V(X0 - 9, 9, 2), target: V(X0 + 6, 0, 0) }', expect: /keep the viewing directions/ },
  // framing: the whole play in view (the fixed poses above now only give each view its direction)
  { name: 'camera-fit-margin-gone', file: 'main.js', find: 'const FIT_MARGIN = 0.94', rep: 'const FIT_MARGIN = 1.25', expect: /hold all 22, the ball and its spot on the grass/ },
  { name: 'camera-fit-ignores-body-height', file: 'main.js', find: 'const PLAYER_TOP = 2.6 //', rep: 'const PLAYER_TOP = 0.5 //', expect: /body-top height used to frame|hold all 22, the ball and its spot on the grass/ },
  { name: 'camera-presets-not-fitted', file: 'main.js', find: 'return S.fit && FIT_PRESETS.has(name) ? fitPose(c) : c', rep: 'return c', expect: /hold all 22, the ball and its spot on the grass/ },
  { name: 'camera-fit-only-from-the-line-set', file: 'main.js', find: 'n = fitPoints(0, F.n - 1)', rep: 'n = fitPoints(S.tl.lineSet ?? Math.max(0, S.tl.sn - 20), F.n - 1)', expect: /hold all 22, the ball and its spot on the grass/ },
  { name: 'camera-fit-forgets-the-ball-in-the-air', file: 'main.js', find: 'out[m++] = bx; out[m++] = F.by[f]; out[m++] = bz // the ball on the grass beneath it, and where it is', rep: 'void F.by // the ball on the grass beneath it, and where it is', expect: /hold all 22, the ball and its spot on the grass/ },
  { name: 'camera-fit-forgets-the-ball-altogether', file: 'main.js', find: 'const bx = F.x[f * 23 + 22], bz = F.z[f * 23 + 22]\n    out[m++] = bx; out[m++] = 0; out[m++] = bz;', rep: 'const bx = F.x[f * 23 + 22], bz = F.z[f * 23 + 22]\n    ;', expect: /hold all 22, the ball and its spot on the grass/ },
  { name: 'camera-fit-uses-the-wrong-fov', file: 'main.js', find: 'const tanY = () => Math.tan((fitFov(38, camera.aspect) * Math.PI) / 360)', rep: 'const tanY = () => Math.tan((38 * Math.PI) / 360)', expect: /stands no further back than it must|hold all 22/ },
  { name: 'camera-fit-aim-centred-on-the-wrong-side', file: 'camfit.js', find: 'const cx = (Ap - Am) / (2 * a), cy = (Bp - Bm) / (2 * b)', rep: 'const cx = (Am - Ap) / (2 * a), cy = (Bp - Bm) / (2 * b)', expect: /hold all 22, the ball and its spot on the grass/ },
  { name: 'camera-fit-aspect-swapped', file: 'camfit.js', find: 'a: 1 / (tanY * aspect * margin), b: 1 / (tanY * margin)', rep: 'a: 1 / (tanY * margin), b: 1 / (tanY * aspect * margin)', expect: /hold all 22, the ball and its spot on the grass|stands no further back than it must/ },
  { name: 'camera-fit-stands-too-far-back', file: 'camfit.js', find: 'const t = Math.max((Ap + Am) / 2, (Bp + Bm) / 2, D + NEAR)', rep: 'const t = 1.3 * Math.max((Ap + Am) / 2, (Bp + Bm) / 2, D + NEAR)', expect: /stands no further back than it must/ },
  { name: 'camera-pivot-stays-in-the-air', file: 'main.js', find: 'const lam = Math.abs(d[1]) < 1e-3 ? 0 : clamp(T[1] / d[1], -0.8 * t, 0.8 * t)', rep: 'const lam = 0', expect: /looks at a point on the grass/ },
  { name: 'camera-follow-forgets-to-hold-the-current-frame', file: 'main.js', find: '  F.s = Math.max(F.s, needDistance(fit.buf, fitPointsAt(S.f), F.d, ty, asp, FIT_MARGIN, F.P, F.P))', rep: '  void fitPointsAt', expect: /Follow ball holds all 22/ },
  { name: 'camera-follow-looks-nowhere-ahead', file: 'main.js', find: 'const FOLLOW = { back: 3, ahead: 15,', rep: 'const FOLLOW = { back: 3, ahead: 0,', expect: /Follow ball has the next second of the play in the picture/ },
  { name: 'camera-follow-aim-is-not-eased', file: 'main.js', find: 'tauPos: 0.3,', rep: 'tauPos: 0.001,', expect: /Follow ball moves smoothly/ },
  { name: 'camera-follow-distance-is-not-eased', file: 'main.js', find: 'tauUp: 0.25,', rep: 'tauUp: 0.001,', expect: /Follow ball moves smoothly/ },
  { name: 'camera-follow-never-relaxes', file: 'main.js', find: 'tauDown: 1.0,', rep: 'tauDown: 1e9,', expect: /Follow ball comes to rest/ },
  { name: 'camera-follow-forgets-the-orbit', file: 'main.js', find: 'F.d = [dx / dist, dy / dist, dz / dist]; F.zoom', rep: 'F.zoom', expect: /keeps the angle the user orbited to/ },
  { name: 'camera-follow-forgets-the-zoom', file: 'main.js', find: 'F.zoom = clamp(dist / F.s, FOLLOW.zoomMin, FOLLOW.zoomMax)', rep: 'F.zoom = 1', expect: /keeps the zoom the user chose/ },
  { name: 'camera-follow-forgets-the-pan', file: 'main.js', find: '  F.pan.x += controls.target.x - F.set.tgt.x; F.pan.y += controls.target.y - F.set.tgt.y; F.pan.z += controls.target.z - F.set.tgt.z', rep: '  void F.pan', expect: /keeps the pan the user made/ },
  { name: 'camera-follow-has-no-floor', file: 'main.js', find: '  if (pos.y < CAM_FLOOR) pos.y = CAM_FLOOR\n', rep: '', expect: /stays 1 yd above the grass/ },
  { name: 'camera-no-refit-on-resize', file: 'main.js', find: 'camTo(camPreset(S.cam), tween ? 0.5 : 0.25) }', rep: 'void 0 }', expect: /fitted again when the canvas changes shape/ },
  { name: 'camera-refit-overrides-the-user', file: 'main.js', find: 'S.fit && !S.moved && FIT_PRESETS.has(S.cam)', rep: 'S.fit && FIT_PRESETS.has(S.cam)', expect: /left where it is when the canvas changes shape/ },
  { name: 'wheel-always-zooms', file: 'main.js', find: 'if (matchMedia(STACK_MQ).matches && !ev.ctrlKey && !ev.metaKey) ev.stopImmediatePropagation()', rep: 'if (false) ev.stopImmediatePropagation()', expect: /stacked, a wheel turn over the canvas scrolls/ },
  { name: 'wheel-ctrl-never-zooms-stacked', file: 'main.js', find: 'if (matchMedia(STACK_MQ).matches && !ev.ctrlKey && !ev.metaKey) ev.stopImmediatePropagation()', rep: 'if (matchMedia(STACK_MQ).matches) ev.stopImmediatePropagation()', expect: /stacked, ctrl and a wheel turn zooms/ },
  { name: 'wheel-never-zooms-wide', file: 'main.js', find: 'if (matchMedia(STACK_MQ).matches && !ev.ctrlKey && !ev.metaKey) ev.stopImmediatePropagation()', rep: 'ev.stopImmediatePropagation()', expect: /wide, a wheel turn over the canvas zooms/ },
  // the hosted build: where the frames come from
  { name: 'hosted-fetches-the-wrong-file', hosted: true, file: 'frames.js', find: "const url = `${source.slice('files:'.length)}${gameId}.json`", rep: "const url = `${source.slice('files:'.length)}2022091500.json`", expect: /unpacks every play|22 rigs|fetched, once/ },
  { name: 'hosted-ignores-the-http-status', hosted: true, file: 'frames.js', find: 'if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)', rep: '', expect: /missing frames file/ },
  { name: 'hosted-never-caches-a-game', hosted: true, file: 'frames.js', find: 'if (!games.has(gameId)) {', rep: 'if (true) {', expect: /fetched, once/ },
  { name: 'hosted-never-reads-the-declaration', hosted: true, file: 'frames.js', find: "doc.querySelector('meta[name=\"field-frames\"]')", rep: "doc.querySelector('meta[name=\"field-framez\"]')", expect: /unpacks every play|22 rigs|missing frames file/ },
  { name: 'hosted-build-writes-gzip-as-json', hosted: true, script: 'build.mjs', find: "fs.writeFileSync(path.join(HOSTED, 'frames', `${g}.json`), zlib.gunzipSync(gz)); return ''", rep: "fs.writeFileSync(path.join(HOSTED, 'frames', `${g}.json`), gz); return ''", expect: /byte for byte/ },
  { name: 'hosted-build-still-embeds-the-frames', hosted: true, script: 'build.mjs', find: "zlib.gunzipSync(gz)); return '' }", rep: "zlib.gunzipSync(gz)) }", expect: /16 MiB/ },
  { name: 'hosted-build-omits-the-declaration', hosted: true, script: 'build.mjs', find: "html = html.replace(head, () => '<meta name=\"field-frames\" content=\"files:frames/\">\\n</head>')", rep: '', expect: /unpacks every play|22 rigs|missing frames file/ },
  // pose from the measured speed and position
  { name: 'pose-ignores-speed', file: 'players.js', find: 'cyclePose(speed, ph), smoothstep(0.8, 3.0, speed))', rep: 'cyclePose(speed, ph), smoothstep(0.8, 3.0, 0))', expect: /still linemen/ },
  { name: 'linemen-lose-the-stance', file: 'players.js', find: "const OL = ['T', 'G', 'C', 'OT', 'OG']", rep: "const OL = ['OT', 'OG']", expect: /still linemen/ },
]

// ---- build mutants --------------------------------------------------------------------------------
const BUILD = [
  { name: 'build-checksum-drops-a-field', file: 'frames-lib.mjs', find: 'for (const f of FIELDS) for (const series of it.dec[f])', rep: 'for (const f of FIELDS.slice(0, -1)) for (const series of it.dec[f])', expect: /the capture is what was built/ },
  { name: 'build-decode-without-angle-wrap', file: 'frames-lib.mjs', find: 'let v = s[i - 1] + arr[k * n + i]\n        if (wrap) v = ((v % wrap) + wrap) % wrap\n', rep: 'let v = s[i - 1] + arr[k * n + i]\n', expect: /the capture is what was built/ },
  { name: 'build-quantiser-off-by-one', file: 'frames-lib.mjs', find: 'export const cents = v => Math.round(v * 100)', rep: 'export const cents = v => Math.round(v * 100) + 1', expect: /earlier two-frame extract|equal|cross/i },
  { name: 'build-embed-writes-y-as-x', file: 'frames-lib.mjs', find: 'for (const f of EMBED_FIELDS) { o[f] = pl[f];', rep: "for (const f of EMBED_FIELDS) { o[f] = f === 'x' ? pl.y : pl[f];", expect: /embedded copy/i },
  { name: 'build-tampered-capture-file', tamper: true, expect: /the capture is what was built/ },
]

// ---- machinery ------------------------------------------------------------------------------------
function applyEdit(file, m) {
  const s = fs.readFileSync(file, 'utf8')
  const n = s.split(m.find).length - 1
  if (n !== 1) { console.error(`ANCHOR NOT UNIQUE (${n}x) for ${m.name} in ${path.basename(file)}: refusing to report a result`); process.exit(2) }
  const mutated = s.replace(m.find, () => m.rep)
  if (mutated === s) { console.error(`MUTATION NOT APPLIED for ${m.name}`); process.exit(2) }
  fs.writeFileSync(file, mutated)
}
const run = (cmd, args, opts = {}) => new Promise(resolve => {
  const p = spawn(cmd, args, { ...opts, stdio: ['ignore', 'pipe', 'pipe'] })
  let out = '', err = ''; p.stdout.on('data', d => (out += d)); p.stderr.on('data', d => (err += d))
  const t = setTimeout(() => p.kill('SIGKILL'), opts.timeout ?? 900000)
  p.on('close', code => { clearTimeout(t); resolve({ code, out, err }) })
})

async function runSource(m) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-'))
  try {
    fs.cpSync(path.join(ROOT, 'src'), path.join(tmp, 'src'), { recursive: true })
    let build = path.join(ROOT, 'scripts/build.mjs')
    if (m.script) {
      // a mutant of the build script itself: a copy of scripts/ beside symlinks to the real data and node_modules
      fs.cpSync(path.join(ROOT, 'scripts'), path.join(tmp, 'scripts'), { recursive: true })
      fs.symlinkSync(path.join(ROOT, 'data'), path.join(tmp, 'data'))
      // esbuild comes from the playground's node_modules (above this prototype), three from the prototype's own
      fs.mkdirSync(path.join(tmp, 'node_modules'))
      fs.symlinkSync(path.join(ROOT, 'node_modules/three'), path.join(tmp, 'node_modules/three'))
      fs.symlinkSync(path.dirname(createRequire(path.join(ROOT, 'scripts/build.mjs')).resolve('esbuild/package.json')), path.join(tmp, 'node_modules/esbuild'))
      applyEdit(path.join(tmp, 'scripts', m.script), m); build = path.join(tmp, 'scripts', m.script)
    } else applyEdit(path.join(tmp, 'src', m.file), m)
    const dist = m.hosted ? path.join(tmp, 'dist-hosted/index.html') : path.join(tmp, 'dist/index.html')
    try { execFileSync('node', [build, '--src', path.join(tmp, 'src'), ...(m.hosted ? ['--hosted', path.dirname(dist)] : ['--out', dist])], { stdio: 'pipe', maxBuffer: 1 << 28 }) }
    catch (e) { console.error(`BUILD OF THE MUTANT FAILED for ${m.name} (a mutant must build): ${String(e.stderr).split('\n').slice(0, 6).join(' | ')}`); process.exit(2) }
    const r = await run('node', [path.join(ROOT, 'scripts/verify.mjs'), '--dist', dist, ...(m.hosted ? ['--hosted'] : []), '--stride', String(STRIDE), '--result', path.join(tmp, 'r.json')])
    const red = r.out.split('\n').filter(l => l.startsWith('FAIL')).map(l => l.replace(/^FAIL\s+/, '').replace(/\s+\[.*$/, ''))
    const total = (r.out.match(/(\d+)\/(\d+) checks passed/) ?? [])[2]
    return { name: m.name, kind: 'source', caught: r.code === 1 && red.some(l => m.expect.test(l)), exit: r.code, red, checks: Number(total) || null }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
}

async function runBuild(m) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mutb-'))
  try {
    fs.mkdirSync(path.join(tmp, 'data'), { recursive: true })
    fs.cpSync(path.join(ROOT, 'scripts'), path.join(tmp, 'scripts'), { recursive: true })
    // the cache is real: the pinned capture, the nflverse files. A copy, so a tamper never reaches the real one.
    const cache = path.join(tmp, 'data/.cache')
    fs.cpSync(path.join(ROOT, 'data/.cache'), cache, { recursive: true })
    if (m.tamper) {
      const dir = fs.readdirSync(path.join(cache, 'frames')).find(d => fs.statSync(path.join(cache, 'frames', d)).isDirectory()) // the pin directory
      const files = fs.readdirSync(path.join(cache, 'frames', dir)).filter(f => f.endsWith('.json.gz') && f !== 'bdb-full-frames-build-latest.json')
      if (files.length !== 7) { console.error(`TAMPER: expected 7 capture files, found ${files.length}`); process.exit(2) }
      const f = path.join(cache, 'frames', dir, files[0]), buf = fs.readFileSync(f), at = Math.floor(buf.length / 2)
      buf[at] ^= 0x01; fs.writeFileSync(f, buf)
      if (fs.readFileSync(f)[at] === fs.readFileSync(path.join(ROOT, 'data/.cache/frames', dir, files[0]))[at]) { console.error('TAMPER NOT APPLIED'); process.exit(2) }
    } else applyEdit(path.join(tmp, 'scripts', m.file), m)
    const r = await run('node', [path.join(tmp, 'scripts/build-drive-data.mjs'), '--bdb', LAB_EXTRACT, '--cache', cache, '--client', '/nonexistent'])
    const lines = r.err.split('\n').filter(l => l.startsWith('ASSERT FAILED'))
    return { name: m.name, kind: 'build', caught: r.code !== 0 && lines.some(l => m.expect.test(l)), exit: r.code, red: lines.map(l => l.slice(0, 160)), checks: null }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
}

const jobs = [...SRC.map(m => () => runSource(m)), ...BUILD.map(m => () => runBuild(m))]
const names = [...SRC, ...BUILD].map(m => m.name)
if (new Set(names).size !== names.length) { console.error('duplicate mutant name'); process.exit(2) }
// Validate every anchor BEFORE the first run, so a bad anchor is found in a second and not after an hour.
for (const m of SRC) { const s = fs.readFileSync(path.join(ROOT, m.script ? 'scripts' : 'src', m.script ?? m.file), 'utf8'); const n = s.split(m.find).length - 1; if (n !== 1) { console.error(`ANCHOR NOT UNIQUE (${n}x) for ${m.name} in ${m.script ? 'scripts' : 'src'}/${m.script ?? m.file}`); process.exit(2) } if (m.find === m.rep) { console.error(`NO-OP MUTATION ${m.name}`); process.exit(2) } }
for (const m of BUILD) if (!m.tamper) { const s = fs.readFileSync(path.join(ROOT, 'scripts', m.file), 'utf8'); const n = s.split(m.find).length - 1; if (n !== 1) { console.error(`ANCHOR NOT UNIQUE (${n}x) for ${m.name} in scripts/${m.file}`); process.exit(2) } }

const wanted = only ? only.split(',') : null
for (const w of wanted ?? []) if (!names.includes(w)) { console.error(`no mutant named ${w}`); process.exit(2) }
const picked = jobs.map((j, i) => ({ j, name: names[i] })).filter(x => !wanted || wanted.includes(x.name))
const out = []
let next = 0
async function worker() {
  while (next < picked.length) {
    const { j } = picked[next++]
    const r = await j()
    out.push(r)
    console.log(`${r.caught ? 'CAUGHT    ' : 'NOT CAUGHT'}  ${r.kind.padEnd(6)} ${r.name}  exit=${r.exit}  red: ${r.red.join(' | ') || '(none)'}`)
  }
}
await Promise.all(Array.from({ length: Math.min(JOBS, picked.length) }, worker))
out.sort((a, b) => names.indexOf(a.name) - names.indexOf(b.name))
const missed = out.filter(o => !o.caught)
const ns = out.filter(o => o.kind === 'source').length, nb = out.filter(o => o.kind === 'build').length
console.log(`\n${out.length - missed.length}/${out.length} mutations caught (${ns} source mutants verified on every ${STRIDE}th play, ${nb} build mutants; anchors unique and applied before each run)`)
if (!only) fs.writeFileSync(path.join(ROOT, 'data/mutation-result.json'), JSON.stringify({ at: new Date().toISOString(), stride: STRIDE, sourceMutants: ns, buildMutants: nb, caught: out.length - missed.length, out }, null, 1))
process.exit(missed.length ? 1 : 0)
