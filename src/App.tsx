import { BookOpen, Braces, Play, TerminalSquare, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { createProgressRepository } from './data/progressRepository'
import { shortcuts } from './data/shortcuts'
import { LearnView } from './features/learn/LearnView'
import { PlayView } from './features/play/PlayView'
import { PracticePulse } from './features/progress/PracticePulse'

export function App() {
  const [mode, setMode] = useState<'learn' | 'play'>('learn')
  const [drillActive, setDrillActive] = useState(false)
  const [revision, setRevision] = useState(0)
  const repository = useMemo(() => createProgressRepository(localStorage), [])

  const switchMode = (nextMode: 'learn' | 'play') => {
    setDrillActive(false)
    setMode(nextMode)
  }

  const resetProgress = () => {
    if (window.confirm('Reset all local practice history?')) { repository.reset(); setRevision((value) => value + 1) }
  }

  return (
    <div className="app-shell" data-testid="app-shell" data-drill-active={drillActive} data-mode={mode}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      {drillActive ? (
        <header className="game-header" aria-label="Drill controls">
          <div className="game-brand"><span><TerminalSquare size={19} /></span><strong>TMUX FLIGHT SCHOOL</strong></div>
          <div className="game-header-status"><i /> DRILL MODE <span>KEYBOARD CAPTURE SCOPED</span></div>
          <button className="game-exit" onClick={() => setDrillActive(false)}><X size={17} /> Exit drill</button>
        </header>
      ) : (
        <header className="site-header">
          <a className="wordmark" href="#top" aria-label="Tmux Flight School home"><span><TerminalSquare size={20} /></span><strong>TMUX<br />FLIGHT SCHOOL</strong></a>
          <nav className="mode-switch" aria-label="Primary">
            <button aria-pressed={mode === 'learn'} onClick={() => switchMode('learn')}><BookOpen size={17} /> Learn</button>
            <button aria-pressed={mode === 'play'} onClick={() => switchMode('play')}><Play size={17} /> Play</button>
          </nav>
          <div className="header-note"><span>WEB SIMULATOR</span><b>NO INSTALL</b></div>
        </header>
      )}

      <main id="main-content">
        {!drillActive && mode === 'learn' && (
          <section className="hero" id="top">
            <div className="hero-copy">
              <span className="eyebrow"><Braces size={16} /> FIELD MANUAL / REV. 01</span>
              <h1 aria-label="tmux, understood.">tmux,<br /><em>understood.</em></h1>
              <p>Stop memorizing cryptic keys. See the move, press the real sequence, and build terminal muscle memory.</p>
              <button className="button button--primary hero-cta" onClick={() => switchMode('play')}><Play size={18} fill="currentColor" /> Start a live drill</button>
            </div>
            <div className="hero-schematic" aria-hidden="true">
              <div className="schematic-note schematic-note--a"><b>01</b><span>prefix</span><strong>Ctrl + b</strong></div>
              <div className="schematic-terminal">
                <div className="schematic-top"><span /><span /><span /><b>work:editor</b></div>
                <div className="schematic-panes"><div><code>$ vim app.ts</code><span>pane 1</span></div><div><code>$ npm test</code><span>pane 2 / active</span></div></div>
                <div className="schematic-status"><strong>[work]</strong><span>0:server</span><span>1:editor*</span><time>09:41</time></div>
              </div>
              <div className="schematic-note schematic-note--b"><b>02</b><span>command</span><strong>%</strong></div>
              <svg viewBox="0 0 700 420" preserveAspectRatio="none"><path d="M95 95 C190 95 150 145 250 145"/><path d="M610 315 C520 315 540 220 465 220"/></svg>
            </div>
            <div className="hero-index"><span>{shortcuts.length} commands plotted</span><span>{shortcuts.filter((shortcut) => shortcut.scenario).length} guided drills</span><span>progress stays local</span></div>
          </section>
        )}

        {mode === 'learn' ? (
          <LearnView />
        ) : (
          <PlayView
            repository={repository}
            onProgress={() => setRevision((value) => value + 1)}
            active={drillActive}
            onActiveChange={setDrillActive}
            onReturnToLearn={() => switchMode('learn')}
          />
        )}
        {!drillActive && <PracticePulse repository={repository} revision={revision} onReset={resetProgress} />}
      </main>

      {!drillActive && <footer><span>TMUX FLIGHT SCHOOL / BROWSER TRAINING GROUND</span><span>Built for deliberate practice — no shell attached.</span></footer>}
    </div>
  )
}
