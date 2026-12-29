import { For, createMemo, createSignal } from 'solid-js'
import styles from './PrototypesHub.module.css'

const SPORT_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'soccer', label: 'Soccer' },
  { key: 'mlb', label: 'MLB' },
  { key: 'nba', label: 'NBA' },
  { key: 'nfl', label: 'NFL' },
  { key: 'nhl', label: 'NHL' },
  { key: 'tennis', label: 'Tennis' },
  { key: 'golf', label: 'Golf' },
]

// Curated standalone 3D / WebGPU / PBR renders living in prototypes/index.html.
const FEATURED_RENDERS = [
  {
    file: 'nhl_live_relay_pbr.html',
    sport: 'nhl',
    badge: 'LIVE RELAY · /nhl/*',
    tone: 'measured',
    title: 'NHL Live Relay (PHI 4–1 BOS) — Broadcast PBR',
    desc: 'Routes official api-web.nhle.com play-by-play through field-relay-nba (/nhl/*) with 16-bone GPU-skinned skaters + butterfly goalie, icy rink PBR, TD Garden crowd, and pptReplayUrl flags.',
    engine: 'WebGL2 PBR · 103 KB',
  },
  {
    file: 'nba_live_relay_pbr.html',
    sport: 'nba',
    badge: 'LIVE RELAY · ESPN',
    tone: 'measured',
    title: 'NBA Live Relay (IND @ UTAH 12/26) — Broadcast PBR',
    desc: '5v5 16-bone GPU-skinned players on reflective varnished maple hardwood wired to Relay /espn-summary, Relay WS, or Direct ESPN with Shot Barrage mode.',
    engine: 'WebGL2 PBR · 98 KB',
  },
  {
    file: 'nfl_live_relay_pbr.html',
    sport: 'nfl',
    badge: 'LIVE RELAY · ESPN',
    tone: 'measured',
    title: 'NFL Live Relay (CIN @ IND 12/26) — Broadcast PBR',
    desc: '8 Z-lane drive ribbons with 16-bone GPU-skinned skill players wired to Relay /espn-summary, Relay WS, or Direct ESPN with night stadium crowd.',
    engine: 'WebGL2 PBR · 96 KB',
  },
  {
    file: 'mlb_live_statcast_pbr.html',
    sport: 'mlb',
    badge: 'STATCAST · v1.1 LIVE',
    tone: 'measured',
    title: 'MLB Live Statcast v1.1 (MIL @ TB 849804) — Broadcast PBR',
    desc: '16-bone GPU-skinned pitcher, batter, catcher & 7 fielders with exact 9-parameter Statcast pitch tunnel and top 6 batted-ball arcs.',
    engine: 'WebGL2 PBR · 97 KB',
  },
  {
    file: 'soccer_live_feed_pbr.html',
    sport: 'soccer',
    badge: 'LIVE RELAY · SOCCER',
    tone: 'measured',
    title: 'Live Soccer Feed (Relay / BSD / ESPN) — Broadcast PBR',
    desc: 'Zero-dependency WebGL2 Broadcast PBR with Relay /espn-summary, /bsd/*, WS, or Direct ESPN switcher across 7 leagues and dynamic team kits.',
    engine: 'WebGL2 PBR · 123 KB',
  },
  {
    file: 'tottenham_bournemouth_pbr.html',
    sport: 'soccer',
    badge: 'BOXING DAY · 12/26',
    tone: 'measured',
    title: 'Tottenham 1–0 Bournemouth — Broadcast PBR',
    desc: 'Real Dec 26, 2026 PL MW17 events at Tottenham Hotspur Stadium in rain with 16-bone GPU-skinned players, Telephoto DoF, and Split A/B.',
    engine: 'WebGL2 PBR · 109 KB',
  },
  {
    file: 'auckland_jets_broadcast_pbr.html',
    sport: 'soccer',
    badge: 'BROADCAST PBR · 10 Hz',
    tone: 'measured',
    title: 'Auckland FC 2–0 Newcastle Jets — Broadcast PBR (83\')',
    desc: 'Real 10 Hz SkillCorner optical tracking (161 frames, all 22 players + diving GK + 3D ball) with GGX + IBL + 2048px PCF shadows and rippling net.',
    engine: 'WebGL2 PBR · 149 KB',
  },
  {
    file: 'mlb_statcast_ballistics_pbr.html',
    sport: 'mlb',
    badge: 'STATCAST MODEL',
    tone: 'hybrid',
    title: 'MLB Statcast Pitch Tunneling & 438ft HR Ballistics',
    desc: '4-pitch simultaneous tunnel (23.8 ft split), 438ft HR arc, GPU-skinned batter/pitcher, ballpark crowd flashes, and Split A/B.',
    engine: 'WebGL2 PBR · 103 KB',
  },
  {
    file: 'nba_hardwood_shot_barrage_pbr.html',
    sport: 'nba',
    badge: 'SHOTS: MEASURED',
    tone: 'measured',
    title: 'Knicks @ Cavaliers — Reflective Hardwood Shot Barrage',
    desc: '15 real ESPN shot coordinates with 10 GPU-skinned players, varnished maple reflections, Telephoto DoF bokeh, and Split A/B.',
    engine: 'WebGL2 PBR · 103 KB',
  },
  {
    file: 'soccer_goalmouth_xg_telestrator_pbr.html',
    sport: 'soccer',
    badge: 'MATCH EVENTS',
    tone: 'measured',
    title: 'Liverpool 2–1 Tottenham — Goalmouth xG & AR Telestrator',
    desc: 'Broadcast AR telestrator on 10 real Anfield GW16 shot chains with volumetric xG cones, diving goalkeeper, and Split A/B.',
    engine: 'WebGL2 PBR · 101 KB',
  },
  {
    file: 'nfl_drive_weather_twin_pbr.html',
    sport: 'nfl',
    badge: 'MEASURED DRIVES',
    tone: 'measured',
    title: 'NFL 3D Drive/EPA Sculpture & Skycam Weather Twin',
    desc: 'Real nflverse 2022 W2 drives in separated team-colored lanes with outcome crown rails and Rain/Snow/Clear presets.',
    engine: 'WebGL2 PBR · 107 KB',
  },
  {
    file: 'tennis_hawkeye_pbr.html',
    sport: 'tennis',
    badge: 'HAWK-EYE MODEL',
    tone: 'hybrid',
    title: 'Tennis Hawk-Eye Serve & Line-Call Studio (PBR)',
    desc: 'Hard, Clay, and Grass PBR courts with serve cones, GPU-skinned players, and macro bokeh on Hawk-Eye skid marks.',
    engine: 'WebGL2 PBR · 94 KB',
  },
  {
    file: 'golf_flyover_tracer_pbr.html',
    sport: 'golf',
    badge: 'SHOT TRACER',
    tone: 'hybrid',
    title: 'Golf Par-5 Hole Flyover & Green Contour Grid (PBR)',
    desc: 'Procedural Par-5 18th hole with chained live-wind shot tracers over reflective water and glowing green slope contour grid.',
    engine: 'WebGL2 PBR · 95 KB',
  },
  {
    file: 'liverpool_tottenham_frankenstein_90.html',
    sport: 'soccer',
    badge: 'HYBRID GRAFT',
    tone: 'hybrid',
    title: 'Liverpool 2–1 Tottenham — Whole 90 (Smoothed)',
    desc: 'Persistent 22-player rig pool, Catmull-Rom 10 Hz SkillCorner graft, continuous stridePhase, FXAA, and live A/B toggle.',
    engine: 'WebGPU · 8.9 MB',
  },
  {
    file: 'knicks_cavs_nba_webgpu.html',
    sport: 'nba',
    badge: 'SHOTS: MEASURED',
    tone: 'measured',
    title: 'Knicks @ Cavaliers — Live Crunch Time',
    desc: 'Full 94×50 ft hardwood court, real ESPN shot (x,y) coords (16 plays), 30-team NBA palette, shot-chart mode & Slow-Mo 0.35×.',
    engine: 'WebGPU · 8.8 MB',
  },
  {
    file: 'nhl_live_tracked_webgpu_30s.html',
    sport: 'nhl',
    badge: 'MEASURED 10 Hz',
    tone: 'measured',
    title: 'Rangers–Islanders — 30s Tracked Recap',
    desc: 'Real 10 Hz NHL pptReplayUrl tracking across all 7 goals, 32-team palette, puck-aware stick work, goal lamp bloom & ice spray.',
    engine: 'WebGPU · 9.0 MB',
  },
  {
    file: 'parma_udinese_frankenstein_webgpu.html',
    sport: 'soccer',
    badge: 'HYBRID GRAFT',
    tone: 'hybrid',
    title: 'Parma vs Udinese — BSD Ball + SkillCorner Graft',
    desc: 'Live captured Serie A BSD WS ball & trail grafted onto SkillCorner 10 Hz off-ball motion with live blend meter.',
    engine: 'WebGPU · 8.9 MB',
  },
  {
    file: 'auckland_jets_skillcorner_webgpu.html',
    sport: 'soccer',
    badge: 'MEASURED 10 Hz',
    tone: 'measured',
    title: 'Auckland FC 2–0 Newcastle Jets — 83\' Goal Chain',
    desc: 'Pure ground-truth 10 Hz SkillCorner Open Data (161 frames, all 22 named players + 3D ball) donor template.',
    engine: 'WebGPU · 8.9 MB',
  },
  {
    file: 'parma_udinese_bsd_hybrid_webgpu.html',
    sport: 'soccer',
    badge: 'BALL + SOLVER',
    tone: 'hybrid',
    title: 'Parma vs Udinese — BSD Live Ball + Solver',
    desc: 'Zero-donor baseline pairing measured BSD WS ball coordinates with a tactical formation solver.',
    engine: 'WebGPU · 8.8 MB',
  },
]

const ARCHIVE_RENDERS = [
  { file: 'liverpool_tottenham_webgpu_90.html', sport: 'soccer', badge: 'BASELINE', title: 'Liverpool–Tottenham WebGPU 90 (pre-graft)', engine: 'WebGPU · 8.8 MB' },
  { file: 'liverpool_tottenham_babylon_90.html', sport: 'soccer', badge: 'WEBGL', title: 'Liverpool–Tottenham Babylon.js 90', engine: 'Babylon 4 · 3.3 MB' },
  { file: 'nhl_live_tracked_rig_30s.html', sport: 'nhl', badge: 'THREE.JS', title: 'NHL Tracked Rig 30s (Three.js)', engine: 'Three.js · 849 KB' },
  { file: 'nhl_live_frame_rig_30s.html', sport: 'nhl', badge: 'THREE.JS', title: 'NHL Frame Rig 30s (Three.js)', engine: 'Three.js · 730 KB' },
  { file: 'nhl_live_webgpu_30s.html', sport: 'nhl', badge: 'DRAFT', title: 'NHL Live WebGPU 30s (draft)', engine: 'WebGPU · 201 KB' },
  { file: 'rangers_islanders_babylon_30s_coords.html', sport: 'nhl', badge: 'BABYLON', title: 'Rangers–Islanders Babylon Coords', engine: 'Babylon · 3.3 MB' },
  { file: 'rangers_islanders_threejs_30s_coords.html', sport: 'nhl', badge: 'THREE.JS', title: 'Rangers–Islanders Three.js Coords', engine: 'Three.js · 709 KB' },
  { file: 'falcons_commanders_live_midpoly.html', sport: 'nfl', badge: 'MID-POLY', title: 'Falcons–Commanders Live Mid-Poly', engine: 'HTML · 50 KB' },
  { file: 'commanders_td_highpoly_10s.html', sport: 'nfl', badge: 'HIGH-POLY', title: 'Commanders TD Drive 10s', engine: 'HTML · 41 KB' },
  { file: 'whole90_composite_midpoly.html', sport: 'soccer', badge: 'EARLY', title: 'Whole-90 Composite Mid-Poly', engine: 'HTML · 53 KB' },
]

export function PrototypesHub() {
  const [sport, setSport] = createSignal('all')

  const filteredFeatured = createMemo(() => {
    const f = sport()
    return f === 'all' ? FEATURED_RENDERS : FEATURED_RENDERS.filter(item => item.sport === f)
  })

  const filteredArchive = createMemo(() => {
    const f = sport()
    return f === 'all' ? ARCHIVE_RENDERS : ARCHIVE_RENDERS.filter(item => item.sport === f)
  })

  return (
    <div class={styles.root}>
      <div class={styles.atlasCard}>
        <div class={styles.atlasCopy}>
          <span class={styles.eyebrow}>Standalone Workspace · /atlas</span>
          <h2 class={styles.atlasTitle}>GIO ATLAS — Archive Intelligence &amp; Scene Workspace</h2>
          <p class={styles.atlasDesc}>
            Reads <code>/v2/gio/journalism</code> from the relay for story-shape classification,
            team callbacks, beat threads, claim receipts, and selectable slate event IDs.
            Opens as its own full-viewport route without replacing the main Playground.
          </p>
        </div>
        <div class={styles.atlasActions}>
          <a class={styles.primaryBtn} href="/atlas">
            Open GIO ATLAS →
          </a>
          <a class={styles.secondaryBtn} href="/prototypes/index.html" target="_blank" rel="noreferrer">
            Full review gallery ↗
          </a>
        </div>
      </div>

      <div class={styles.toolbar}>
        <div class={styles.headingRow}>
          <span class={styles.eyebrow}>Standalone 3D Renders · prototypes/</span>
          <span class={styles.count}>
            {filteredFeatured().length} featured · {filteredArchive().length} archive
          </span>
        </div>
        <div class={styles.filters} role="group" aria-label="Filter 3D renders by sport">
          <For each={SPORT_FILTERS}>
            {item => (
              <button
                type="button"
                class={`${styles.pill} ${sport() === item.key ? styles.pillActive : ''}`}
                aria-pressed={sport() === item.key}
                onClick={() => setSport(item.key)}
              >
                {item.label}
              </button>
            )}
          </For>
        </div>
      </div>

      <div class={styles.grid}>
        <For each={filteredFeatured()}>
          {item => (
            <a
              class={styles.card}
              href={`/prototypes/${item.file}`}
              target="_blank"
              rel="noreferrer"
            >
              <div class={styles.cardTop}>
                <span class={`${styles.badge} ${styles.badgeSport}`}>{item.sport.toUpperCase()}</span>
                <span class={`${styles.badge} ${item.tone === 'measured' ? styles.badgeMeasured : styles.badgeHybrid}`}>
                  {item.badge}
                </span>
              </div>
              <h3 class={styles.cardTitle}>{item.title}</h3>
              <p class={styles.cardDesc}>{item.desc}</p>
              <div class={styles.cardMeta}>
                <span>{item.engine}</span>
                <span class={styles.openLink}>Open render ↗</span>
              </div>
            </a>
          )}
        </For>
      </div>

      <details class={styles.archive}>
        <summary class={styles.archiveSummary}>
          Earlier &amp; comparison iterations ({filteredArchive().length})
        </summary>
        <div class={styles.archiveGrid}>
          <For each={filteredArchive()}>
            {item => (
              <a
                class={styles.archiveRow}
                href={`/prototypes/${item.file}`}
                target="_blank"
                rel="noreferrer"
              >
                <span class={`${styles.badge} ${styles.badgeSport}`}>{item.sport.toUpperCase()}</span>
                <span class={`${styles.badge} ${styles.badgeEarly}`}>{item.badge}</span>
                <span class={styles.archiveTitle}>{item.title}</span>
                <span class={styles.archiveEngine}>{item.engine}</span>
                <span class={styles.openLink}>↗</span>
              </a>
            )}
          </For>
        </div>
      </details>
    </div>
  )
}
