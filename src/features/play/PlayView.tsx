import { Keyboard, Lightbulb, Monitor, Play, RotateCcw, Shuffle, Target } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { BlueprintDiagram } from '../../components/BlueprintDiagram'
import { GameTip } from '../../components/GameTip'
import { KeySequence } from '../../components/KeySequence'
import type { ProgressRepository } from '../../data/progressRepository'
import { shortcuts } from '../../data/shortcuts'
import { emptyRecord, recordAttempt, selectNextShortcut } from '../../domain/progress'
import { advanceSequence, normalizeKey } from '../../domain/trainer'
import type { LayoutKind, Shortcut } from '../../domain/types'

const playable = shortcuts.filter((shortcut) => shortcut.scenario)
const firstDrill = playable.find((shortcut) => shortcut.id === 'split-vertical')!
const practiceKeys = (shortcut: Shortcut) => shortcut.scenario?.keys ?? shortcut.keys

type DrillStatus = 'idle' | 'armed' | 'wrong' | 'correct'

interface PlayViewProps {
  repository: ProgressRepository
  onProgress: () => void
  active: boolean
  onActiveChange: (active: boolean) => void
  onReturnToLearn: () => void
}

export function PlayView({ repository, onProgress, active, onActiveChange, onReturnToLearn }: PlayViewProps) {
  const [drill, setDrill] = useState<Shortcut>(firstDrill)
  const [entered, setEntered] = useState<string[]>([])
  const [status, setStatus] = useState<DrillStatus>('idle')
  const [capturing, setCapturing] = useState(false)
  const [focused, setFocused] = useState(false)
  const [hinted, setHinted] = useState(false)
  const [layout, setLayout] = useState<LayoutKind>(firstDrill.scenario!.before)
  const captureRef = useRef<HTMLButtonElement>(null)
  const startedAt = useRef(Date.now())

  const focusCapture = () => captureRef.current?.focus()

  useEffect(() => {
    if (!active) {
      setCapturing(false)
      setFocused(false)
      return
    }
    setCapturing(true)
    focusCapture()
  }, [active, drill.id])

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(max-width: 899px)')
    const releaseAtNarrowWidth = (matches: boolean) => {
      if (matches && active) onActiveChange(false)
    }
    releaseAtNarrowWidth(query.matches)
    const onChange = (event: MediaQueryListEvent) => releaseAtNarrowWidth(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [active, onActiveChange])

  const resetDrill = (next = drill, keepCapture = active, clearHint = true) => {
    setDrill(next)
    setEntered([])
    setStatus('idle')
    setCapturing(keepCapture)
    if (clearHint) setHinted(false)
    setLayout(next.scenario!.before)
    startedAt.current = Date.now()
    if (keepCapture) focusCapture()
  }

  const save = (correct: boolean) => {
    const existing = repository.load().records[drill.id] ?? emptyRecord(drill.id)
    const record = recordAttempt(existing, { correct, hinted, responseMs: Date.now() - startedAt.current })
    repository.saveAttempt(record, correct && !hinted)
    onProgress()
  }

  const useHint = () => {
    if (hinted) return
    setHinted(true)
    repository.breakStreak(drill.id)
    onProgress()
  }

  const advanceToNext = () => {
    const ids = playable.map((item) => item.id).filter((id) => id !== drill.id)
    const id = selectNextShortcut(ids, repository.load().records)
    resetDrill(playable.find((item) => item.id === id) ?? firstDrill, true)
  }

  const startDrill = () => {
    resetDrill(drill, true)
    onActiveChange(true)
  }

  const handleKey = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!capturing) return
    const token = normalizeKey(event)
    if (!token) return

    if (token === 'Escape') {
      event.preventDefault()
      setEntered([])
      setCapturing(false)
      return
    }

    if (status === 'correct') {
      if (token === 'Enter') {
        event.preventDefault()
        advanceToNext()
      }
      return
    }

    event.preventDefault()
    const result = advanceSequence(entered, token, practiceKeys(drill))
    setEntered(result.entered)

    if (result.status === 'wrong') {
      setStatus('wrong')
      setEntered([])
      save(false)
      focusCapture()
      return
    }
    if (result.status === 'correct') {
      setStatus('correct')
      setLayout(drill.scenario!.after)
      save(true)
      focusCapture()
      return
    }
    if (result.status === 'cancelled') {
      setStatus('idle')
      setEntered([])
      setCapturing(false)
      return
    }
    setStatus('armed')
  }

  const progress = repository.load()
  const currentRecord = progress.records[drill.id]
  const visual = status === 'correct' ? drill.scenario!.afterVisual : drill.scenario!.beforeVisual
  const statusCopy = !capturing
    ? 'Capture paused — click the console to resume.'
    : !focused
      ? 'Capture ready — focus the console to continue.'
    : status === 'armed'
      ? 'Prefix armed — send the command key.'
      : status === 'wrong'
        ? 'Miss recorded — keep going. Start again with C-b.'
        : status === 'correct'
          ? drill.scenario!.success
          : 'Listening for the tmux prefix.'

  return (
    <section className={`play-view ${active ? 'play-view--active' : 'play-view--briefing'}`} aria-labelledby="play-title">
      <div className="keyboard-gate" role="region" aria-label="Physical keyboard required">
        <Monitor size={36} />
        <span className="section-code">DESKTOP TRAINING GROUND</span>
        <h2>Physical keyboard required</h2>
        <p>Practice uses real tmux key combinations. Open Flight School on a keyboard-equipped desktop or laptop.</p>
        <button className="button button--secondary" onClick={onReturnToLearn}>Return to Learn</button>
      </div>

      <div className="play-desktop">
        {!active ? (
          <div className="drill-briefing">
            <div className="briefing-copy">
              <span className="section-code">SIMULATOR / MISSION READY</span>
              <h2 id="play-title">Build the reflex.</h2>
              <p>One focused keyboard loop. Miss, recover, and move to the next drill without reaching for the mouse.</p>
              <div className="briefing-actions">
                <button className="button button--primary" onClick={startDrill}><Play size={17} fill="currentColor" /> Enter drill mode</button>
                <button className="button button--secondary" onClick={() => setHinted((value) => !value)}><Lightbulb size={17} /> Show me</button>
              </div>
              {hinted && <div className="briefing-hint"><span>Opening sequence</span><KeySequence keys={practiceKeys(drill)} /></div>}
            </div>
            <div className="briefing-mission">
              <div className="mission-count"><Target size={18} /><span>DRILL {String(playable.indexOf(drill) + 1).padStart(2, '0')} / {playable.length}</span></div>
              <span className="mission-label">First mission</span>
              <h3>{drill.scenario!.prompt}</h3>
              <p>{drill.description}</p>
              <BlueprintDiagram layout={drill.scenario!.before} size="large" visual={drill.scenario!.beforeVisual} />
            </div>
          </div>
        ) : (
          <div className={`game-board game-board--${status}`}>
            <aside className="game-mission" aria-label="Current mission">
              <div className="mission-count"><Target size={18} /><span>DRILL {String(playable.indexOf(drill) + 1).padStart(2, '0')} / {playable.length}</span></div>
              <span className="mission-label">Your move</span>
              <h2 id="play-title">{drill.scenario!.prompt}</h2>
              <p>{drill.description}</p>
              <div className="game-tip-row">
                <GameTip key={drill.id} label="Key tip" interactionHint="Hover / focus" onDismiss={focusCapture} onOpen={useHint}>Keys: {practiceKeys(drill).join(' then ')}. {drill.mnemonic}</GameTip>
              </div>
              <div className="game-telemetry" aria-label="Drill telemetry">
                <span aria-label="Global streak"><b>{progress.globalStreak}</b> global streak</span>
                <span><b>{currentRecord?.attempts ?? 0}</b> attempts</span>
              </div>
            </aside>

            <div className="game-stage">
              <div className="stage-label"><span>VISUAL WORKSPACE</span><span>{!capturing ? 'INPUT PAUSED' : focused ? 'INPUT LOCKED' : 'INPUT READY'}</span></div>
              <div className="game-workspace" aria-label="Simulated tmux workspace" data-panes={layout === 'three-panes' ? '3' : layout === 'vertical' || layout === 'horizontal' || layout === 'focus-left' || layout === 'focus-right' ? '2' : '1'}>
                <BlueprintDiagram layout={layout} size="large" active={status === 'correct'} visual={visual} />
              </div>

              <div className="game-controls">
                <div className="capture-status" aria-live="polite">
                  <span className={`status-light status-light--${!capturing ? 'paused' : focused ? status : 'ready'}`} />
                  {statusCopy}
                </div>
                <button
                  ref={captureRef}
                  className={`capture-target ${capturing ? 'capture-target--active' : ''}`}
                  aria-label={capturing ? 'Keyboard capture active' : 'Resume keyboard capture'}
                  data-capturing={capturing}
                  data-focused={focused}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  onClick={() => { setCapturing(true); setFocused(true); startedAt.current = Date.now(); focusCapture() }}
                  onKeyDown={handleKey}
                >
                  <Keyboard size={20} />
                  <span>{!capturing ? 'Click to resume capture' : focused ? 'Listening for tmux keys…' : 'Focus to continue'}</span>
                  <kbd>esc</kbd>
                </button>
                <div className="input-tape"><span>INPUT TAPE</span><div>{entered.length ? entered.map((key, index) => <kbd key={`${key}-${index}`}>{key}</kbd>) : <i>waiting for signal</i>}</div></div>
              </div>

              <div className="game-actions">
                {status === 'correct' ? (
                  <button className="button button--primary" onClick={advanceToNext}><Shuffle size={17} /> Next drill <kbd>Enter</kbd></button>
                ) : (
                  <button className="text-button" onClick={() => resetDrill(drill, true, false)}><RotateCcw size={15} /> Reset mission</button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
