import { For, Show, createMemo, createSignal, createResource, onCleanup } from 'solid-js'
import { createStore, reconcile } from 'solid-js/store'
import { dramaLeaderboard } from '../../data/relay'
import { buildGameSymphony } from '../../data/gameSymphony'
import { createCartoonSynth, CUE_TO_GESTURE, SOUND_PACKS, SOUND_PACK_META, loadSavedSoundPack, saveSoundPack } from '../../data/cartoonSynth'
import { CUE_META, CUES } from '../../data/dramaCueEngine'
import { safeResource } from '../../data/safeResource'
import styles from './GameSymphonyArchive.module.css'

const GALLERY_KEY = 'field-playground:gameSymphonyGallery'
const DEFAULT_DURATION_MS = 20000
const SPEED_OPTIONS = [0.5, 1, 2]

const CUE_COLOR = {
  [CUES.LEAD_CHANGE]: '#fbbf24',
  [CUES.COMEBACK]: '#38bdf8',
  [CUES.BLOWOUT]: '#94a3b8',
  [CUES.EXTRA_FRAMES]: '#c084fc',
  [CUES.DRAMATIC_FINAL]: '#34d399',
  [CUES.WALK_OFF]: '#f87171',
  [CUES.PHOTO_FINISH]: '#fb923c',
  [CUES.MILESTONE_DRAMA]: '#22d3ee',
}

function loadGallery() {
  try {
    const raw = localStorage.getItem(GALLERY_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveGallery(list) {
  try { localStorage.setItem(GALLERY_KEY, JSON.stringify(list)) } catch { /* storage unavailable/full */ }
}

function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return null
  const totalMin = Math.round(ms / 60000)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

function formatElapsed(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '0m'
  const totalMin = Math.round(ms / 60000)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`
}

function downloadJson(filename, payload) {
  try {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  } catch { /* ignore download errors */ }
}

async function findFirstPlayableCandidate(games) {
  const tried = []
  for (const g of games) {
    if (!g.date) continue
    const result = await buildGameSymphony(g.date, g.home, g.away)
    tried.push({ id: g.id, matchup: `${g.away} @ ${g.home}`, cueCount: result.cues?.length ?? 0, error: result.error })
    if (!result.error && result.cues?.length) {
      return { ...result, id: g.id, home: g.home, away: g.away, date: g.date, tried }
    }
  }
  return { error: null, cues: [], tried, exhausted: true }
}

export function GameSymphonyArchive() {
  const leaderboardGames = createMemo(() => {
    const lb = safeResource(dramaLeaderboard, null)()
    if (!lb || lb.error) return []
    return (lb.games ?? []).filter(g => g.date && g.home && g.away)
  })

  const [selectedId, setSelectedId] = createSignal(null)

  const [candidate] = createResource(
    () => {
      const lb = safeResource(dramaLeaderboard, null)()
      if (!lb || lb.error) return null
      return { games: lb.games ?? [], selectedId: selectedId() }
    },
    async ({ games, selectedId: sid }) => {
      if (!games.length) return { error: null, cues: [], tried: [], exhausted: true }
      if (sid) {
        const g = games.find(x => x.id === sid)
        if (g && g.date) {
          const result = await buildGameSymphony(g.date, g.home, g.away)
          return {
            ...result,
            id: g.id,
            home: g.home,
            away: g.away,
            date: g.date,
            tried: [{ id: g.id, matchup: `${g.away} @ ${g.home}`, cueCount: result.cues?.length ?? 0, error: result.error }],
          }
        }
      }
      return findFirstPlayableCandidate(games)
    },
  )

  const [gallery, setGallery] = createSignal(loadGallery())
  const [playing, setPlaying] = createSignal(null) // 'live' or gallery id
  const [activeDurationMs, setActiveDurationMs] = createSignal(DEFAULT_DURATION_MS)
  const [progress, setProgress] = createSignal(0) // 0..1
  const [speed, setSpeed] = createSignal(1)
  const [volume, setVolume] = createSignal(0.6)
  const [pack, setPack] = createSignal(loadSavedSoundPack())
  const [selectedCue, setSelectedCue] = createSignal(null)
  const [playedCues, setPlayedCues] = createStore({})
  const [playError, setPlayError] = createSignal(null)

  let synthApi = null
  let timers = []
  let rafId = null
  let playStartTs = 0
  let endTimer = null

  function stopPlayback() {
    timers.forEach(clearTimeout)
    timers = []
    if (endTimer) {
      clearTimeout(endTimer)
      endTimer = null
    }
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    setPlaying(null)
    setProgress(0)
  }

  onCleanup(() => {
    stopPlayback()
    synthApi?.dispose?.()
  })

  async function ensureSynth() {
    if (!synthApi) {
      synthApi = await createCartoonSynth({ volume: volume(), pack: pack() })
    } else {
      synthApi.setVolume?.(volume())
      synthApi.setPack?.(pack())
    }
    return synthApi
  }

  function handlePackChange(nextPack) {
    setPack(nextPack)
    saveSoundPack(nextPack)
    synthApi?.setPack?.(nextPack)
  }

  function handleVolumeChange(val) {
    setVolume(val)
    synthApi?.setVolume?.(val)
  }

  async function handlePlay(key, cues, durationMs = DEFAULT_DURATION_MS) {
    if (!cues?.length) return
    stopPlayback()
    setPlayedCues(reconcile({}))
    setPlayError(null)
    setPlaying(key)
    setActiveDurationMs(durationMs)
    setProgress(0)

    const spd = speed()
    const totalMs = Math.max(2000, Math.round(durationMs / spd))

    try {
      const api = await ensureSynth()
      if (playing() !== key) return
      playStartTs = performance.now()

      const tick = now => {
        if (playing() !== key) return
        const p = Math.min(1, (now - playStartTs) / totalMs)
        setProgress(p)
        if (p < 1) rafId = requestAnimationFrame(tick)
      }
      rafId = requestAnimationFrame(tick)

      timers = cues.map((c, idx) => {
        const fn = api[CUE_TO_GESTURE[c.cue]]
        const delay = Math.max(0, Math.round((c.compressedOffsetMs ?? 0) / spd))
        return setTimeout(() => {
          if (playing() !== key) return
          fn?.()
          setPlayedCues(idx, true)
          setSelectedCue(c)
        }, delay)
      })

      endTimer = setTimeout(() => {
        if (playing() === key) {
          setProgress(1)
          setPlaying(null)
          if (rafId) {
            cancelAnimationFrame(rafId)
            rafId = null
          }
        }
      }, totalMs + 350)
    } catch (e) {
      setPlayError(String(e?.message ?? e))
      stopPlayback()
    }
  }

  async function auditionCue(cueObj, idx) {
    setSelectedCue(cueObj)
    setPlayError(null)
    try {
      const api = await ensureSynth()
      const fn = api[CUE_TO_GESTURE[cueObj.cue]]
      fn?.()
      setPlayedCues(idx, true)
    } catch (e) {
      setPlayError(String(e?.message ?? e))
    }
  }

  function handleSave() {
    const c = candidate()
    if (!c || c.error || !c.cues?.length) return
    const entry = {
      id: Math.random().toString(36).slice(2),
      matchup: `${c.away} @ ${c.home}`,
      date: c.date,
      replayDurationMs: c.replayDurationMs ?? DEFAULT_DURATION_MS,
      cues: c.cues,
      savedAt: Date.now(),
    }
    const next = [entry, ...gallery()].slice(0, 20)
    setGallery(next)
    saveGallery(next)
  }

  function handleExport(entry) {
    const slug = `${entry.matchup || 'symphony'}-${entry.date || 'archive'}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    downloadJson(`${slug}-symphony.json`, entry)
  }

  function handleDelete(id) {
    const next = gallery().filter(e => e.id !== id)
    setGallery(next)
    saveGallery(next)
  }

  const cuePercent = cue => {
    const dur = candidate()?.replayDurationMs ?? DEFAULT_DURATION_MS
    return Math.max(2, Math.min(98, ((cue.compressedOffsetMs ?? 0) / dur) * 100))
  }

  const tickLabels = createMemo(() => {
    const totalSec = Math.round(((candidate()?.replayDurationMs ?? DEFAULT_DURATION_MS) / 1000) / speed())
    return [0, 0.25, 0.5, 0.75, 1].map(f => ({
      pct: f * 100,
      label: `${(totalSec * f).toFixed(totalSec < 15 ? 1 : 0)}s`,
    }))
  })

  return (
    <div class={styles.root}>
      <header class={styles.header}>
        <span class={styles.label}>Game Symphony Archive</span>
        <Show when={leaderboardGames().length > 1}>
          <select
            class={styles.gameSelect}
            aria-label="Select archived game"
            value={selectedId() ?? candidate()?.id ?? ''}
            onChange={e => {
              stopPlayback()
              setSelectedCue(null)
              setPlayedCues(reconcile({}))
              setSelectedId(e.currentTarget.value || null)
            }}
          >
            <For each={leaderboardGames()}>
              {g => (
                <option value={g.id}>
                  {g.away} @ {g.home} ({g.away_score}–{g.home_score})
                </option>
              )}
            </For>
          </select>
        </Show>
      </header>
      <p class={styles.note}>
        Reconstructs a completed game's real cue sequence from MLB Stats API play data into a compressed composition. Click any node on the timeline to audition its sound and see what happened on that play.
      </p>

      <Show when={candidate.loading}>
        <p class={styles.loading}>Reconstructing real game cues…</p>
      </Show>

      <Show when={candidate.error}>
        <p class={styles.error}>Unable to load: {String(candidate.error?.message ?? candidate.error)}</p>
      </Show>

      <Show when={!candidate.loading && !candidate.error && candidate()}>
        {c => (
          <Show
            when={c().cues?.length}
            fallback={
              <div class={styles.empty}>
                <p>No reconstructable cues triggered for this game at 15s-bucket granularity.</p>
                <Show when={c().tried?.length}>
                  <ul class={styles.triedList}>
                    <For each={c().tried}>
                      {t => <li>{t.matchup}: {t.error ? t.error : `${t.cueCount} real cues`}</li>}
                    </For>
                  </ul>
                </Show>
              </div>
            }
          >
            <div class={styles.matchupRow}>
              <div class={styles.matchupMeta}>
                <span class={styles.matchup}>{c().away} @ {c().home}</span>
                <span class={styles.subMeta}>
                  {c().date}{formatDuration(c().realDurationMs) ? ` · ${formatDuration(c().realDurationMs)} real` : ''} · {c().plays ?? '—'} plays
                </span>
              </div>
              <span class={styles.cueCount}>{c().cues.length} real cue{c().cues.length === 1 ? '' : 's'}</span>
            </div>

            {/* Playback controls */}
            <div class={styles.controls}>
              <Show
                when={playing() === 'live'}
                fallback={
                  <button
                    type="button"
                    class={styles.playBtn}
                    onClick={() => handlePlay('live', c().cues, c().replayDurationMs ?? DEFAULT_DURATION_MS)}
                  >
                    ▶ Play ({Math.round(((c().replayDurationMs ?? DEFAULT_DURATION_MS) / 1000) / speed())}s)
                  </button>
                }
              >
                <button type="button" class={styles.stopBtn} onClick={stopPlayback}>
                  ■ Stop
                </button>
              </Show>

              <div class={styles.speedGroup} role="group" aria-label="Playback tempo">
                <For each={SPEED_OPTIONS}>
                  {s => (
                    <button
                      type="button"
                      class={`${styles.speedBtn} ${speed() === s ? styles.speedActive : ''}`}
                      aria-pressed={speed() === s}
                      onClick={() => setSpeed(s)}
                    >
                      {s}×
                    </button>
                  )}
                </For>
              </div>

              <div class={styles.speedGroup} role="group" aria-label="Sound pack">
                <For each={SOUND_PACKS}>
                  {p => (
                    <button
                      type="button"
                      class={`${styles.speedBtn} ${pack() === p ? styles.speedActive : ''}`}
                      aria-pressed={pack() === p}
                      title={SOUND_PACK_META[p].desc}
                      onClick={() => handlePackChange(p)}
                    >
                      {SOUND_PACK_META[p].label}
                    </button>
                  )}
                </For>
              </div>

              <label class={styles.volWrap}>
                <span class={styles.volLabel}>Vol</span>
                <input
                  type="range"
                  class={styles.volSlider}
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume()}
                  aria-label="Symphony volume"
                  onInput={e => handleVolumeChange(Number(e.currentTarget.value))}
                />
              </label>
            </div>

            <Show when={playError()}>
              <p class={styles.error}>Couldn't play audio: {playError()}</p>
            </Show>

            {/* Visual Sequencer Timeline */}
            <div class={styles.sequencer}>
              <div class={styles.track}>
                <div
                  class={styles.playhead}
                  style={{ left: `${playing() === 'live' ? progress() * 100 : 0}%`, opacity: playing() === 'live' ? 1 : 0.3 }}
                />
                <For each={c().cues}>
                  {(cue, idx) => (
                    <button
                      type="button"
                      class={`${styles.node} ${playedCues[idx()] ? styles.nodePlayed : ''} ${selectedCue() === cue ? styles.nodeSelected : ''}`}
                      style={{
                        left: `${cuePercent(cue)}%`,
                        '--cue-color': CUE_COLOR[cue.cue] ?? '#38bdf8',
                      }}
                      title={`${CUE_META[cue.cue]?.label ?? cue.cue} (${cue.score}) — click to audition`}
                      onClick={() => auditionCue(cue, idx())}
                    >
                      <span>{CUE_META[cue.cue]?.icon ?? '♪'}</span>
                    </button>
                  )}
                </For>
              </div>
              <div class={styles.axis}>
                <For each={tickLabels()}>
                  {t => <span>{t.label}</span>}
                </For>
              </div>
            </div>

            {/* Active / Selected Cue Inspector */}
            <Show when={selectedCue()}>
              {cue => (
                <div class={styles.inspector}>
                  <div class={styles.inspectorTop}>
                    <span class={styles.inspectorTag} style={{ color: CUE_COLOR[cue().cue] ?? 'var(--field-accent)' }}>
                      {CUE_META[cue().cue]?.icon} {CUE_META[cue().cue]?.label ?? cue().cue}
                    </span>
                    <span class={styles.inspectorMeta}>
                      {cue().half && cue().inning ? `${cue().half} ${cue().inning} · ` : ''}
                      {cue().score} · {formatElapsed(cue().realElapsedMs)} elapsed
                    </span>
                  </div>
                  <Show when={cue().desc || cue().event}>
                    <p class={styles.inspectorDesc}>{cue().desc || cue().event}</p>
                  </Show>
                </div>
              )}
            </Show>

            {/* Compact Cue Chips */}
            <div class={styles.timeline}>
              <For each={c().cues}>
                {(cue, idx) => (
                  <button
                    type="button"
                    class={`${styles.cueChip} ${playedCues[idx()] ? styles.cuePlayed : ''} ${selectedCue() === cue ? styles.cueSelected : ''}`}
                    onClick={() => auditionCue(cue, idx())}
                  >
                    {CUE_META[cue.cue]?.icon} {CUE_META[cue.cue]?.label} · {((cue.compressedOffsetMs / 1000) / speed()).toFixed(1)}s
                  </button>
                )}
              </For>
            </div>

            <div class={styles.actionRow}>
              <button type="button" class={styles.saveBtn} onClick={handleSave}>
                💾 Save to gallery
              </button>
              <button
                type="button"
                class={styles.saveBtn}
                onClick={() => handleExport({
                  matchup: `${c().away} @ ${c().home}`,
                  date: c().date,
                  gamePk: c().gamePk,
                  replayDurationMs: c().replayDurationMs ?? DEFAULT_DURATION_MS,
                  cues: c().cues,
                })}
              >
                ⤓ Export JSON
              </button>
            </div>
          </Show>
        )}
      </Show>

      <Show when={gallery().length}>
        <div class={styles.gallery}>
          <span class={styles.galleryLabel}>Saved compositions ({gallery().length})</span>
          <ul class={styles.galleryList}>
            <For each={gallery()}>
              {entry => (
                <li class={styles.galleryRow}>
                  <span class={styles.galleryMatchup}>{entry.matchup}</span>
                  <span class={styles.galleryCueCount}>{entry.cues.length} cue{entry.cues.length === 1 ? '' : 's'}</span>
                  <button
                    type="button"
                    class={styles.miniBtn}
                    title="Play composition"
                    onClick={() => handlePlay(entry.id, entry.cues, entry.replayDurationMs ?? DEFAULT_DURATION_MS)}
                  >
                    {playing() === entry.id ? '■' : '▶'}
                  </button>
                  <button
                    type="button"
                    class={styles.miniBtn}
                    title="Export JSON"
                    onClick={() => handleExport(entry)}
                  >
                    ⤓
                  </button>
                  <button
                    type="button"
                    class={styles.miniBtn}
                    title="Delete from gallery"
                    onClick={() => handleDelete(entry.id)}
                  >
                    ✕
                  </button>
                </li>
              )}
            </For>
          </ul>
        </div>
      </Show>
    </div>
  )
}
