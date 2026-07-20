import { Keyboard, Lightbulb, Monitor, Play, RotateCcw, Shuffle, Target } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { BlueprintDiagram } from '../../components/BlueprintDiagram'
import { GameTip } from '../../components/GameTip'
import { KeySequence } from '../../components/KeySequence'
import type { ProgressRepository } from '../../data/progressRepository'
import { shortcuts } from '../../data/shortcuts'
import { emptyRecord, recordAttempt, selectNextShortcut } from '../../domain/progress'
import { advanceScenarioInput, emptyTrainerInput, normalizeKey } from '../../domain/trainer'
import type { TrainerInputState } from '../../domain/trainer'
import type { LayoutKind, ScenarioInput, Shortcut } from '../../domain/types'

const playable = shortcuts.filter((shortcut) => shortcut.scenario)
const firstDrill = playable.find((shortcut) => shortcut.id === 'split-vertical')!

type FeedbackStatus = 'idle' | 'wrong' | 'correct'

interface PlayViewProps {
  repository: ProgressRepository
  onProgress: () => void
  active: boolean
  onActiveChange: (active: boolean) => void
  onReturnToLearn: () => void
}

function normalizedCommand(text: string) {
  return text.trim().replace(/\s+/g, ' ')
}

function InputInstruction({ input }: { input: ScenarioInput }) {
  if (input.kind === 'keys') return <KeySequence keys={input.keys} />
  return (
    <span className="scenario-input-instruction">
      {input.openWith?.length ? <KeySequence keys={input.openWith} /> : null}
      <span>type <code>{input.text}</code></span>
      <span>then press <kbd>{input.submitWith}</kbd></span>
    </span>
  )
}

export function PlayView({ repository, onProgress, active, onActiveChange, onReturnToLearn }: PlayViewProps) {
  const [drill, setDrill] = useState<Shortcut>(firstDrill)
  const [trainerInput, setTrainerInput] = useState<TrainerInputState>(emptyTrainerInput)
  const [feedback, setFeedback] = useState<FeedbackStatus>('idle')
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
    setTrainerInput(emptyTrainerInput())
    setFeedback('idle')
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
    if (event.repeat) {
      event.preventDefault()
      return
    }

    if (token === 'Escape') {
      event.preventDefault()
      setTrainerInput(emptyTrainerInput())
      if (feedback !== 'correct') setFeedback('idle')
      setCapturing(false)
      return
    }

    if (feedback === 'correct') {
      if (token === 'Enter') {
        event.preventDefault()
        advanceToNext()
      }
      return
    }

    event.preventDefault()
    const result = advanceScenarioInput(trainerInput, token, drill.scenario!.input)

    if (result.status === 'wrong') {
      setFeedback('wrong')
      setTrainerInput(emptyTrainerInput())
      save(false)
      focusCapture()
      return
    }
    if (result.status === 'correct') {
      setTrainerInput(result)
      setFeedback('correct')
      setLayout(drill.scenario!.after)
      save(true)
      focusCapture()
      return
    }
    if (result.status === 'cancelled') {
      setTrainerInput(emptyTrainerInput())
      setFeedback('idle')
      setCapturing(false)
      return
    }

    setFeedback('idle')
    setTrainerInput(result)
  }

  const progress = repository.load()
  const currentRecord = progress.records[drill.id]
  const scenario = drill.scenario!
  const input = scenario.input
  const visual = feedback === 'correct' ? scenario.afterVisual : scenario.beforeVisual
  const commandReady = input.kind === 'command'
    && trainerInput.status === 'typing'
    && normalizedCommand(trainerInput.text) === normalizedCommand(input.text)
  const openingLength = input.kind === 'command' ? input.openWith?.length ?? 0 : 0
  const statusCopy = !capturing
    ? 'Capture paused — click the console to resume.'
    : !focused
      ? 'Capture ready — focus the console to continue.'
      : feedback === 'wrong'
        ? 'Miss recorded — retry now from a clean input.'
        : feedback === 'correct'
          ? scenario.success
          : input.kind === 'command'
            ? trainerInput.entered.length < openingLength
              ? trainerInput.entered.length
                ? `Command opening sequence — ${trainerInput.entered.length} of ${openingLength} keys entered.`
                : 'Start with the tmux command opening sequence.'
              : trainerInput.status === 'typing'
                ? commandReady
                  ? 'Command ready — press Enter to submit.'
                  : 'Command prompt open — type the command exactly.'
                : openingLength
                  ? 'Start with the tmux command opening sequence.'
                  : 'Start typing the exact shell command.'
            : trainerInput.status === 'armed'
              ? `Key sequence started — ${trainerInput.entered.length} of ${input.keys.length} keys entered.`
              : input.keys[0] === 'C-b'
                ? 'Start with the tmux prefix.'
                : 'Start the required key sequence.'
  const boardStatus = feedback !== 'idle' ? feedback : trainerInput.status === 'armed' || trainerInput.status === 'typing' ? trainerInput.status : 'idle'
  const showCommandLine = input.kind === 'command' && (trainerInput.status === 'typing' || trainerInput.text.length > 0 || feedback === 'correct')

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
              {hinted && <div className="briefing-hint" aria-label="Drill input instruction"><span>Input sequence</span><InputInstruction input={input} /></div>}
            </div>
            <div className="briefing-mission">
              <div className="mission-count"><Target size={18} /><span>DRILL {String(playable.indexOf(drill) + 1).padStart(2, '0')} / {playable.length}</span></div>
              <span className="mission-label">Current mission</span>
              <h3>{scenario.prompt}</h3>
              <p>{drill.description}</p>
              <BlueprintDiagram layout={scenario.before} size="large" visual={scenario.beforeVisual} />
            </div>
          </div>
        ) : (
          <div className={`game-board game-board--${boardStatus}`}>
            <aside className="game-mission" aria-label="Current mission">
              <div className="mission-count"><Target size={18} /><span>DRILL {String(playable.indexOf(drill) + 1).padStart(2, '0')} / {playable.length}</span></div>
              <span className="mission-label">Your move</span>
              <h2 id="play-title">{scenario.prompt}</h2>
              <p>{drill.description}</p>
              <div className="game-tip-row">
                <GameTip key={drill.id} label="Key tip" interactionHint="Hover / focus" onDismiss={focusCapture} onOpen={useHint}>
                  <InputInstruction input={input} />
                  <span>{drill.mnemonic}</span>
                </GameTip>
              </div>
              <div className="game-telemetry" aria-label="Drill telemetry">
                <span aria-label="Global streak"><b>{progress.globalStreak}</b> global streak</span>
                <span><b>{currentRecord?.attempts ?? 0}</b> attempts</span>
              </div>
            </aside>

            <div className="game-stage">
              <div className="stage-label"><span>VISUAL WORKSPACE</span><span>{!capturing ? 'INPUT PAUSED' : focused ? 'INPUT LOCKED' : 'INPUT READY'}</span></div>
              <div className="game-workspace" aria-label="Simulated tmux workspace" data-panes={layout === 'three-panes' ? '3' : layout === 'vertical' || layout === 'horizontal' || layout === 'focus-left' || layout === 'focus-right' ? '2' : '1'}>
                <BlueprintDiagram layout={layout} size="large" active={feedback === 'correct'} visual={visual} />
              </div>

              <div className="game-controls">
                <div className="capture-status" role="status" aria-live="polite">
                  <span className={`status-light status-light--${!capturing ? 'paused' : focused ? boardStatus : 'ready'}`} />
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
                  <span>{!capturing ? 'Click to resume capture' : focused ? 'Listening for drill input…' : 'Focus to continue'}</span>
                  <kbd>esc</kbd>
                </button>
                <div className="input-tape" aria-label="Input tape">
                  <span>INPUT TAPE</span>
                  <div>
                    {(input.kind === 'command'
                      ? trainerInput.entered.filter((token) => token !== 'Enter')
                      : trainerInput.entered
                    ).map((key, index) => <kbd key={`${key}-${index}`}>{key}</kbd>)}
                    {showCommandLine && input.kind === 'command' && (
                      <span className="command-input-tape">
                        <span className="command-input-prompt" aria-hidden="true">{input.scope === 'shell' ? '$' : ':'}</span>
                        <span className="command-input-text">{trainerInput.text}</span>
                        {feedback !== 'correct' && <span className="command-input-caret" aria-hidden="true">▋</span>}
                      </span>
                    )}
                    {feedback === 'correct' && input.kind === 'command' && trainerInput.entered.includes('Enter') && <kbd>Enter</kbd>}
                    {!trainerInput.entered.length && !trainerInput.text && !showCommandLine && <i>waiting for signal</i>}
                  </div>
                </div>
              </div>

              <div className="game-actions">
                {feedback === 'correct' ? (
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
