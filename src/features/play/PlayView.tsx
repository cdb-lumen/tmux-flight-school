import { Keyboard, Lightbulb, RotateCcw, Shuffle, Target } from 'lucide-react'
import { useRef, useState } from 'react'
import { BlueprintDiagram } from '../../components/BlueprintDiagram'
import { KeySequence } from '../../components/KeySequence'
import type { ProgressRepository } from '../../data/progressRepository'
import { shortcuts } from '../../data/shortcuts'
import { emptyRecord, recordAttempt, selectNextShortcut } from '../../domain/progress'
import { advanceSequence, normalizeKey } from '../../domain/trainer'
import type { LayoutKind, Shortcut } from '../../domain/types'

const playable = shortcuts.filter((shortcut) => shortcut.scenario)
const firstDrill = playable.find((shortcut) => shortcut.id === 'split-vertical')!

export function PlayView({ repository, onProgress }: { repository: ProgressRepository; onProgress: () => void }) {
  const [drill, setDrill] = useState<Shortcut>(firstDrill)
  const [entered, setEntered] = useState<string[]>([])
  const [status, setStatus] = useState<'idle' | 'armed' | 'wrong' | 'correct'>('idle')
  const [capturing, setCapturing] = useState(false)
  const [hinted, setHinted] = useState(false)
  const [layout, setLayout] = useState<LayoutKind>(firstDrill.scenario!.before)
  const startedAt = useRef(Date.now())

  const resetDrill = (next = drill) => {
    setDrill(next); setEntered([]); setStatus('idle'); setCapturing(false); setHinted(false)
    setLayout(next.scenario!.before); startedAt.current = Date.now()
  }

  const save = (correct: boolean) => {
    const existing = repository.load().records[drill.id] ?? emptyRecord(drill.id)
    repository.saveRecord(recordAttempt(existing, { correct, hinted, responseMs: Date.now() - startedAt.current }))
    onProgress()
  }

  const handleKey = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!capturing || status === 'correct') return
    const token = normalizeKey(event)
    if (!token) return
    event.preventDefault()
    const result = advanceSequence(entered, token, drill.keys)
    setEntered(result.entered)
    if (result.status === 'cancelled') { setStatus('idle'); setCapturing(false); return }
    if (result.status === 'wrong') { setStatus('wrong'); setCapturing(false); save(false); return }
    if (result.status === 'correct') {
      setStatus('correct'); setCapturing(false); setLayout(drill.scenario!.after); save(true); return
    }
    setStatus('armed')
  }

  const next = () => {
    const ids = playable.map((item) => item.id).filter((id) => id !== drill.id)
    const id = selectNextShortcut(ids, repository.load().records)
    resetDrill(playable.find((item) => item.id === id) ?? firstDrill)
  }

  return (
    <section className="play-view" aria-labelledby="play-title">
      <div className="play-heading"><div><span className="section-code">SIMULATOR / LIVE INPUT</span><h2 id="play-title">Build the reflex.</h2></div><p>Click the console, then use the same keys you would in tmux. Escape releases keyboard capture.</p></div>
      <div className="trainer-shell">
        <div className="mission-panel">
          <div className="mission-count"><Target size={18} /><span>DRILL {String(playable.indexOf(drill) + 1).padStart(2, '0')} / {playable.length}</span></div>
          <span className="mission-label">Your move</span>
          <h3>{drill.scenario!.prompt}</h3>
          <p>{drill.description}</p>
          <div className="capture-status" aria-live="polite">
            <span className={`status-light status-light--${status}`} />
            {status === 'armed' ? 'Prefix armed — send the command key.' : status === 'wrong' ? 'Not this move. Reset and try the sequence again.' : status === 'correct' ? drill.scenario!.success : capturing ? 'Listening. Start with the tmux prefix.' : 'Keyboard capture is off.'}
          </div>
          {hinted && <div className="hint-strip"><span>Sequence</span><KeySequence keys={drill.keys} /></div>}
          <div className="mission-actions">
            {status === 'wrong' ? <button className="button button--primary" onClick={() => resetDrill()}><RotateCcw size={17} /> Try again</button> : status === 'correct' ? <button className="button button--primary" onClick={next}><Shuffle size={17} /> Next drill</button> : <button className="button button--secondary" onClick={() => setHinted(true)}><Lightbulb size={17} /> Show me</button>}
            {status !== 'wrong' && status !== 'correct' && <button className="text-button" onClick={() => resetDrill()}>Reset drill</button>}
          </div>
        </div>

        <div className="simulator-stage">
          <div className="stage-label"><span>VISUAL WORKSPACE</span><span>{capturing ? 'INPUT LOCKED' : 'SAFE / BROWSER ONLY'}</span></div>
          <div aria-label="Simulated tmux workspace" data-panes={layout === 'vertical' || layout === 'horizontal' || layout === 'focus-left' || layout === 'focus-right' ? '2' : '1'}>
            <BlueprintDiagram layout={layout} size="large" active={status === 'correct'} />
          </div>
          <button className={`capture-target ${capturing ? 'capture-target--active' : ''}`} aria-label="Start keyboard capture" onClick={() => { setCapturing(true); startedAt.current = Date.now() }} onKeyDown={handleKey}>
            <Keyboard size={20} /><span>{capturing ? 'Listening for tmux keys…' : 'Click to capture keyboard'}</span><kbd>esc</kbd>
          </button>
          <div className="input-tape"><span>INPUT TAPE</span><div>{entered.length ? entered.map((key, index) => <kbd key={`${key}-${index}`}>{key}</kbd>) : <i>waiting for signal</i>}</div></div>
        </div>
      </div>
    </section>
  )
}
