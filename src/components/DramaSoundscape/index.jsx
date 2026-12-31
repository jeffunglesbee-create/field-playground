import { For, Show, createSignal, createMemo, createEffect, onCleanup } from 'solid-js'
import { createStore } from 'solid-js/store'
import { deskStore } from '../../data/relay'
import { CUES, CUE_META, detectCueTransitions } from '../../data/dramaCueEngine'
import { createCartoonSynth, CUE_TO_GESTURE, SOUND_PACKS, SOUND_PACK_META, loadSavedSoundPack, saveSoundPack } from '../../data/cartoonSynth'
import styles from './DramaSoundscape.module.css'

// DramaSoundscape — live cartoon-SFX surface reacting to real game
// transitions in deskStore. Reuses createCartoonSynth (shared with
// GameSymphonyArchive) so both components share one synth engine and
// one cue vocabulary without duplicating ~180 lines of GM setup.

const SOUNDBOARD_PADS = [
  { key: CUES.LEAD_CHANGE, icon: '🫠', label: 'lead change', fn: 'playBoing', color: '#fbbf24' },
  { key: CUES.COMEBACK, icon: '🎢', label: 'comeback', fn: 'playXyloRun', color: '#38bdf8' },
  { key: CUES.BLOWOUT, icon: '📉', label: 'blowout', fn: 'playWahTrombone', color: '#94a3b8' },
  { key: 'slateLead', icon: '🔔', label: 'new hottest', fn: 'playDing', color: '#facc15' },
  { key: CUES.EXTRA_FRAMES, icon: '⏰', label: 'extra frames', fn: 'playSuspense', color: '#c084fc' },
  { key: CUES.DRAMATIC_FINAL, icon: '🎉', label: 'dramatic final', fn: 'playTaDa', color: '#34d399' },
  { key: CUES.WALK_OFF, icon: '🚶', label: 'walk-off', fn: 'playWalkOff', color: '#f87171' },
  { key: CUES.PHOTO_FINISH, icon: '🔬', label: 'photo finish', fn: 'playPhotoFinish', color: '#fb923c' },
  { key: CUES.MILESTONE_DRAMA, icon: '💎', label: 'milestone', fn: 'playMilestone', color: '#22d3ee' },
]

function gameKey(g) { return g.away + '@' + g.home }

function gameStatus(g) {
  if (g.home_score === null) return 'pre'
  if (g.finalized_at) return 'final'
  return 'live'
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export function DramaSoundscape() {
  const [enabled, setEnabled] = createSignal(false)
  const [muted, setMuted] = createSignal(false)
  const [volume, setVolume] = createSignal(0.6)
  const [pack, setPack] = createSignal(loadSavedSoundPack())
  const [loading, setLoading] = createSignal(false)
  const [loadError, setLoadError] = createSignal(null)
  const [log, setLog] = createSignal([]) // [{id, label, icon, color, score, t}]
  const [synth, setSynth] = createSignal(null)
  const [activity, setActivity] = createStore({})
  const [padPulse, setPadPulse] = createStore({})

  let prevByKey = {}
  let prevHottest = null

  function pushLog(label, icon, color = '#38bdf8', score = '') {
    setLog(l => [{ id: Math.random().toString(36).slice(2), label, icon, color, score, t: Date.now() }, ...l].slice(0, 14))
  }

  function pulsePad(key) {
    setPadPulse(key, true)
    setTimeout(() => setPadPulse(key, false), 650)
  }

  function markActive(g, icon, color) {
    const k = gameKey(g)
    const score = g.away_score != null && g.home_score != null ? `${g.away_score}–${g.home_score}` : ''
    setActivity(k, { matchup: `${g.away} @ ${g.home}`, icon, color, score, active: true })
    setTimeout(() => setActivity(k, 'active', false), 1600)
  }

  async function enableSound() {
    setLoading(true)
    setLoadError(null)
    try {
      const api = await createCartoonSynth({ volume: volume(), pack: pack() })
      setSynth(api)
      setEnabled(true)
      setMuted(false)
    } catch (e) {
      setLoadError(String(e?.message ?? e))
    } finally {
      setLoading(false)
    }
  }

  function handlePackChange(nextPack) {
    setPack(nextPack)
    saveSoundPack(nextPack)
    synth()?.setPack?.(nextPack)
  }

  function fireSound(fnName, padKey) {
    if (padKey) pulsePad(padKey)
    if (!enabled() || muted()) return
    const api = synth()
    if (api && typeof api[fnName] === 'function') {
      api[fnName]()
    }
  }

  function handleVolumeChange(v) {
    setVolume(v)
    if (v > 0 && muted()) setMuted(false)
    synth()?.setVolume(muted() ? 0 : v)
  }

  function toggleMute() {
    const next = !muted()
    setMuted(next)
    synth()?.setVolume(next ? 0 : volume())
  }

  onCleanup(() => {
    synth()?.dispose?.()
  })

  const games = createMemo(() => [...(deskStore.games?.regular ?? []), ...(deskStore.games?.postseason ?? [])])
  const liveGames = createMemo(() => games().filter(g => gameStatus(g) === 'live'))

  createEffect(() => {
    const list = games()
    if (!list.length) return

    const withPeak = list.filter(g => typeof g.drama_peak === 'number')
    if (withPeak.length) {
      const hottest = [...withPeak].sort((a, b) => b.drama_peak - a.drama_peak)[0]
      const hk = gameKey(hottest)
      if (prevHottest !== null && prevHottest !== hk) {
        const score = hottest.away_score != null && hottest.home_score != null ? `${hottest.away_score}–${hottest.home_score}` : ''
        pushLog(`${hottest.away} @ ${hottest.home} takes the slate lead`, '🔔', '#facc15', score)
        markActive(hottest, '🔔', '#facc15')
        fireSound('playDing', 'slateLead')
      }
      prevHottest = hk
    }

    for (const g of list) {
      const k = gameKey(g)
      const prev = prevByKey[k]
      const status = gameStatus(g)
      const curr = { home_score: g.home_score, away_score: g.away_score, status, went_to_ot: g.went_to_ot, drama_peak: g.drama_peak }

      for (const cue of detectCueTransitions(prev, curr)) {
        const meta = CUE_META[cue]
        const pad = SOUNDBOARD_PADS.find(p => p.key === cue)
        const color = pad?.color ?? '#38bdf8'
        const score = g.away_score != null && g.home_score != null ? `${g.away_score}–${g.home_score}` : ''
        pushLog(`${g.away} @ ${g.home} — ${meta.label}`, meta.icon, color, score)
        markActive(g, meta.icon, color)
        const gesture = CUE_TO_GESTURE[cue]
        if (gesture) fireSound(gesture, cue)
      }

      prevByKey[k] = curr
    }
  })

  return (
    <div class={styles.root}>
      <header class={styles.header}>
        <div class={styles.titleGroup}>
          <span class={styles.label}>Drama Soundscape</span>
          <span class={styles.note}>Live cartoon SFX · shares synth engine with Game Symphony Archive</span>
        </div>
        <Show when={enabled()}>
          <span class={`${styles.statusBadge} ${muted() ? styles.statusMuted : styles.statusOn}`}>
            {muted() ? 'MUTED' : 'LIVE AUDIO'}
          </span>
        </Show>
      </header>

      <Show when={!enabled()}>
        <button type="button" class={styles.enableBtn} onClick={enableSound} disabled={loading()}>
          {loading() ? 'Loading synth engine…' : '🔊 Enable live sound'}
        </button>
        <Show when={loadError()}>
          <p class={styles.error}>Couldn't load audio engine: {loadError()}</p>
        </Show>
      </Show>

      <Show when={enabled()}>
        <div class={styles.controls}>
          <button type="button" class={styles.muteBtn} onClick={toggleMute}>
            {muted() ? '🔇 Unmute' : '🔉 Mute'}
          </button>
          <div class={styles.packGroup} role="group" aria-label="Sound pack">
            <For each={SOUND_PACKS}>
              {p => (
                <button
                  type="button"
                  class={`${styles.packBtn} ${pack() === p ? styles.packActive : ''}`}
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
            <span class={styles.volText}>Vol</span>
            <input
              type="range"
              class={styles.volSlider}
              min="0"
              max="1"
              step="0.05"
              value={volume()}
              aria-label="Soundscape volume"
              onInput={e => handleVolumeChange(Number(e.currentTarget.value))}
            />
            <span class={styles.volPct}>{Math.round((muted() ? 0 : volume()) * 100)}%</span>
          </label>
        </div>
      </Show>

      {/* Interactive 9-pad soundboard (doubles as the visual cue legend before sound is enabled) */}
      <div class={styles.padGrid} role="group" aria-label="Soundboard cues">
        <For each={SOUNDBOARD_PADS}>
          {pad => (
            <button
              type="button"
              class={`${styles.pad} ${padPulse[pad.key] ? styles.padActive : ''}`}
              style={{ '--pad-color': pad.color }}
              disabled={!enabled()}
              title={enabled() ? `Preview ${pad.label}` : `Enable sound to preview ${pad.label}`}
              onClick={() => fireSound(pad.fn, pad.key)}
            >
              <span class={styles.padIcon}>{pad.icon}</span>
              <span class={styles.padLabel}>{pad.label}</span>
            </button>
          )}
        </For>
      </div>

      {/* Live multi-game mixer */}
      <Show when={liveGames().length}>
        <div class={styles.mixer}>
          <div class={styles.sectionHead}>
            <span class={styles.sectionLabel}>Live mixer</span>
            <span class={styles.liveCount}>{liveGames().length} live</span>
          </div>
          <div class={styles.mixerRow}>
            <For each={liveGames()}>
              {g => {
                const k = gameKey(g)
                const score = g.away_score != null && g.home_score != null ? `${g.away_score}–${g.home_score}` : ''
                return (
                  <span
                    class={`${styles.mixerChip} ${activity[k]?.active ? styles.mixerActive : ''}`}
                    style={{ '--pad-color': activity[k]?.color ?? 'var(--field-ok)' }}
                  >
                    <span>{activity[k]?.icon ?? '●'}</span>
                    <span>{g.away} @ {g.home}</span>
                    <Show when={score}>
                      <span class={styles.mixerScore}>{score}</span>
                    </Show>
                  </span>
                )
              }}
            </For>
          </div>
        </div>
      </Show>

      {/* Timestamped transition log */}
      <div class={styles.logWrap}>
        <div class={styles.sectionHead}>
          <span class={styles.sectionLabel}>Transition feed</span>
          <Show when={log().length}>
            <button type="button" class={styles.clearBtn} onClick={() => setLog([])}>Clear</button>
          </Show>
        </div>
        <Show when={log().length} fallback={<p class={styles.empty}>Watching live slate for real transitions…</p>}>
          <ul class={styles.logList}>
            <For each={log()}>
              {entry => (
                <li class={styles.logItem} style={{ '--pad-color': entry.color }}>
                  <span class={styles.logIcon}>{entry.icon}</span>
                  <span class={styles.logText}>{entry.label}</span>
                  <Show when={entry.score}>
                    <span class={styles.logScore}>{entry.score}</span>
                  </Show>
                  <span class={styles.logTime}>{formatTime(entry.t)}</span>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </div>
    </div>
  )
}
