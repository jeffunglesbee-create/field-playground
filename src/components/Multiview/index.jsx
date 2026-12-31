import { For, Show, createSignal, createEffect, createSelector, createMemo } from 'solid-js'
import { deskStore } from '../../data/relay'
import styles from './Multiview.module.css'

const STORAGE_KEY = 'field-playground:multiviewSelection'
const LAYOUTS = [
  { key: 'grid', label: '2×2 Grid' },
  { key: 'strip', label: 'Strip' },
  { key: 'focus', label: 'Focus' },
]

function allGames() {
  return [...(deskStore.games?.regular ?? []), ...(deskStore.games?.postseason ?? [])]
}

function gameStatus(g) {
  if (g.home_score === null || g.home_score === undefined) return 'pre'
  if (g.finalized_at) return g.went_to_ot ? 'final_ot' : 'final'
  return 'live'
}

function statusLabel(status) {
  if (status === 'live') return 'LIVE'
  if (status === 'final_ot') return 'FINAL/OT'
  if (status === 'final') return 'FINAL'
  return 'PRE'
}

function loadSavedSelection() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(parsed) ? parsed : [])
  } catch {
    return new Set()
  }
}

function saveSelection(set) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]))
  } catch { /* storage unavailable */ }
}

function dramaColor(peak) {
  if (peak >= 80) return '#f87171'
  if (peak >= 60) return '#fbbf24'
  return '#38bdf8'
}

function BenchRow(props) {
  return (
    <button
      type="button"
      class={styles.benchRow}
      data-selected={props.selected}
      aria-pressed={props.selected}
      onClick={props.onToggle}
    >
      <span class={`${styles.dot} ${styles[gameStatus(props.game)]}`} />
      <span class={styles.matchup}>{props.game.away} @ {props.game.home}</span>
      <span class={styles.fireCount} title="row effect fire count">f{props.fireCount}</span>
    </button>
  )
}

function NaiveRow(props) {
  const [fireCount, setFireCount] = createSignal(0)
  const selected = () => props.set().has(props.game.id)
  createEffect(() => { selected(); setFireCount(c => c + 1); props.bump() })
  return <BenchRow game={props.game} selected={selected()} fireCount={fireCount()} onToggle={() => props.onToggle(props.game.id)} />
}

function SelectorBenchRow(props) {
  const [fireCount, setFireCount] = createSignal(0)
  createEffect(() => { props.isSelected(props.game.id); setFireCount(c => c + 1); props.bump() })
  return <BenchRow game={props.game} selected={props.isSelected(props.game.id)} fireCount={fireCount()} onToggle={() => props.onToggle(props.game.id)} />
}

function GameTile(props) {
  const g = () => props.game
  const status = () => gameStatus(g())
  const hasScore = () => g().home_score !== null && g().home_score !== undefined
  const hasDrama = () => typeof g().drama_peak === 'number'

  return (
    <article class={`${styles.tile} ${props.isFocused ? styles.tileFocused : ''} ${styles[`tile_${status()}`] ?? ''}`}>
      <div class={styles.tileTop}>
        <div class={styles.tileBadges}>
          <Show when={g().sport}>
            <span class={styles.sportBadge}>{g().sport}</span>
          </Show>
          <span class={`${styles.statusBadge} ${styles[`st_${status()}`] ?? ''}`}>
            {statusLabel(status())}
          </span>
        </div>
        <div class={styles.tileActions}>
          <Show when={!props.isFocused && props.onFocus}>
            <button
              type="button"
              class={styles.iconBtn}
              title="Focus this game"
              aria-label={`Focus ${g().away} at ${g().home}`}
              onClick={props.onFocus}
            >
              ⤢
            </button>
          </Show>
          <button
            type="button"
            class={styles.iconBtn}
            title="Remove from multiview"
            aria-label={`Remove ${g().away} at ${g().home}`}
            onClick={props.onRemove}
          >
            ✕
          </button>
        </div>
      </div>

      <div class={styles.tileScores}>
        <div class={styles.teamLine}>
          <span class={styles.teamName}>{g().away}</span>
          <span class={styles.scoreVal}>{hasScore() ? g().away_score : '—'}</span>
        </div>
        <div class={styles.teamLine}>
          <span class={styles.teamName}>{g().home}</span>
          <span class={styles.scoreVal}>{hasScore() ? g().home_score : '—'}</span>
        </div>
      </div>

      <Show when={hasDrama()}>
        <div class={styles.dramaBarWrap}>
          <div class={styles.dramaMeta}>
            <span>drama peak</span>
            <span style={{ color: dramaColor(g().drama_peak) }}>{g().drama_peak}</span>
          </div>
          <div class={styles.dramaTrack}>
            <div
              class={styles.dramaFill}
              style={{
                width: `${Math.max(4, Math.min(100, g().drama_peak))}%`,
                background: dramaColor(g().drama_peak),
              }}
            />
          </div>
        </div>
      </Show>
    </article>
  )
}

export function Multiview() {
  const games = createMemo(allGames)
  const [selectedSet, setSelectedSet] = createSignal(loadSavedSelection())
  const [layout, setLayout] = createSignal('grid')
  const [focusedId, setFocusedId] = createSignal(null)
  const [showPicker, setShowPicker] = createSignal(true)

  // createSelector powers the watch-board selection so only toggled rows flip.
  const isSelected = createSelector(selectedSet, (id, set) => set.has(id))

  function updateSelection(next) {
    setSelectedSet(next)
    saveSelection(next)
  }

  function toggleGame(id) {
    const next = new Set(selectedSet())
    if (next.has(id)) {
      next.delete(id)
      if (focusedId() === id) setFocusedId(null)
    } else {
      next.add(id)
    }
    updateSelection(next)
  }

  function selectTopDrama() {
    const sorted = [...games()]
      .sort((a, b) => (typeof b.drama_peak === 'number' ? b.drama_peak : -1) - (typeof a.drama_peak === 'number' ? a.drama_peak : -1))
      .slice(0, 4)
      .map(g => g.id)
    updateSelection(new Set(sorted))
  }

  function selectAllLive() {
    const liveIds = games().filter(g => gameStatus(g) === 'live').map(g => g.id)
    updateSelection(new Set(liveIds))
  }

  function clearSelection() {
    setFocusedId(null)
    updateSelection(new Set())
  }

  const watchGames = createMemo(() => games().filter(g => selectedSet().has(g.id)))
  const liveCount = createMemo(() => games().filter(g => gameStatus(g) === 'live').length)
  const focusedGame = createMemo(() => {
    const list = watchGames()
    if (!list.length) return null
    return list.find(g => g.id === focusedId()) ?? list[0]
  })

  // Isolated benchmark state for the collapsible reactivity drawer.
  const [naiveSet, setNaiveSet] = createSignal(new Set())
  const [naiveTotal, setNaiveTotal] = createSignal(0)
  const [selectorBenchTotal, setSelectorBenchTotal] = createSignal(0)
  const toggleNaive = id => setNaiveSet(prev => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })

  return (
    <div class={styles.root}>
      <header class={styles.header}>
        <div class={styles.titleGroup}>
          <span class={styles.label}>Multiview</span>
          <span class={styles.sublabel}>
            {watchGames().length} watching · {liveCount()} live · persisted locally
          </span>
        </div>
        <div class={styles.layoutGroup} role="group" aria-label="Multiview layout">
          <For each={LAYOUTS}>
            {opt => (
              <button
                type="button"
                class={`${styles.layoutBtn} ${layout() === opt.key ? styles.layoutActive : ''}`}
                aria-pressed={layout() === opt.key}
                onClick={() => setLayout(opt.key)}
              >
                {opt.label}
              </button>
            )}
          </For>
        </div>
      </header>

      <div class={styles.toolbar}>
        <button type="button" class={styles.presetBtn} onClick={selectTopDrama} disabled={!games().length}>
          Top 4 Drama
        </button>
        <button type="button" class={styles.presetBtn} onClick={selectAllLive} disabled={!liveCount()}>
          All Live ({liveCount()})
        </button>
        <button type="button" class={styles.presetBtn} onClick={clearSelection} disabled={!watchGames().length}>
          Clear
        </button>
        <button
          type="button"
          class={styles.togglePickerBtn}
          onClick={() => setShowPicker(v => !v)}
        >
          {showPicker() ? 'Hide picker' : `Pick games (${games().length})`}
        </button>
      </div>

      {/* Watch Board */}
      <Show
        when={watchGames().length}
        fallback={
          <div class={styles.emptyBox}>
            <p class={styles.empty}>No games pinned yet. Pick from the slate below or hit <strong>Top 4 Drama</strong>.</p>
          </div>
        }
      >
        <Show when={layout() === 'grid'}>
          <div class={styles.tileGrid}>
            <For each={watchGames()}>
              {g => (
                <GameTile
                  game={g}
                  onFocus={() => { setFocusedId(g.id); setLayout('focus') }}
                  onRemove={() => toggleGame(g.id)}
                />
              )}
            </For>
          </div>
        </Show>

        <Show when={layout() === 'strip'}>
          <div class={styles.strip}>
            <For each={watchGames()}>
              {g => {
                const st = () => gameStatus(g)
                const hasScore = () => g.home_score !== null && g.home_score !== undefined
                return (
                  <div class={styles.stripRow}>
                    <span class={`${styles.dot} ${styles[st()]}`} />
                    <Show when={g.sport}>
                      <span class={styles.sportBadge}>{g.sport}</span>
                    </Show>
                    <span class={styles.stripMatchup}>{g.away} @ {g.home}</span>
                    <Show when={typeof g.drama_peak === 'number'}>
                      <span class={styles.stripDrama} style={{ color: dramaColor(g.drama_peak) }}>
                        d{g.drama_peak}
                      </span>
                    </Show>
                    <span class={styles.stripScore}>
                      {hasScore() ? `${g.away_score}–${g.home_score}` : '—'}
                    </span>
                    <button
                      type="button"
                      class={styles.iconBtn}
                      aria-label={`Remove ${g.away} at ${g.home}`}
                      onClick={() => toggleGame(g.id)}
                    >
                      ✕
                    </button>
                  </div>
                )
              }}
            </For>
          </div>
        </Show>

        <Show when={layout() === 'focus' && focusedGame()}>
          {fg => (
            <div class={styles.focusWrap}>
              <GameTile
                game={fg()}
                isFocused
                onRemove={() => toggleGame(fg().id)}
              />
              <Show when={watchGames().length > 1}>
                <div class={styles.focusTabs}>
                  <For each={watchGames()}>
                    {g => (
                      <button
                        type="button"
                        class={`${styles.focusChip} ${fg().id === g.id ? styles.focusChipActive : ''}`}
                        onClick={() => setFocusedId(g.id)}
                      >
                        {g.away} @ {g.home}
                      </button>
                    )}
                  </For>
                </div>
              </Show>
            </div>
          )}
        </Show>
      </Show>

      {/* Single clean picker powered by createSelector */}
      <Show when={showPicker()}>
        <div class={styles.picker}>
          <div class={styles.sectionLabel}>Slate picker ({games().length})</div>
          <div class={styles.pickerList}>
            <For each={games()}>
              {g => {
                const selected = () => isSelected(g.id)
                const st = () => gameStatus(g)
                return (
                  <button
                    type="button"
                    class={`${styles.pickChip} ${selected() ? styles.pickChipSelected : ''}`}
                    aria-pressed={selected()}
                    onClick={() => toggleGame(g.id)}
                  >
                    <span class={`${styles.dot} ${styles[st()]}`} />
                    <span class={styles.pickName}>{g.away} @ {g.home}</span>
                    <Show when={g.home_score != null}>
                      <span class={styles.pickScore}>{g.away_score}–{g.home_score}</span>
                    </Show>
                  </button>
                )
              }}
            </For>
          </div>
        </div>
      </Show>

      {/* Original reactivity benchmark preserved inside a collapsible drawer */}
      <details class={styles.benchDrawer}>
        <summary class={styles.benchSummary}>
          Reactivity benchmark — naive ({naiveTotal()}) vs createSelector ({selectorBenchTotal()})
        </summary>
        <p class={styles.benchNote}>
          Toggle rows in either column to compare effect fire counts (`f#`). Naive subscribes every row to the full Set;
          <code>createSelector</code> only re-fires rows whose membership flipped.
        </p>
        <div class={styles.benchCols}>
          <div class={styles.benchCol}>
            <div class={styles.sectionLabel}>naive — fires: {naiveTotal()}</div>
            <div class={styles.benchList}>
              <For each={games()}>
                {g => <NaiveRow game={g} set={naiveSet} onToggle={toggleNaive} bump={() => setNaiveTotal(t => t + 1)} />}
              </For>
            </div>
          </div>
          <div class={styles.benchCol}>
            <div class={styles.sectionLabel}>selector — fires: {selectorBenchTotal()}</div>
            <div class={styles.benchList}>
              <For each={games()}>
                {g => <SelectorBenchRow game={g} isSelected={isSelected} onToggle={toggleGame} bump={() => setSelectorBenchTotal(t => t + 1)} />}
              </For>
            </div>
          </div>
        </div>
      </details>
    </div>
  )
}
