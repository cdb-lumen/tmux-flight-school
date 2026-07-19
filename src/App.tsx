import { useState } from 'react'

export function App() {
  const [mode, setMode] = useState<'learn' | 'play'>('learn')
  return (
    <main>
      <header>
        <p>TMUX FLIGHT SCHOOL / FIELD MANUAL 01</p>
        <nav aria-label="Primary">
          <button aria-pressed={mode === 'learn'} onClick={() => setMode('learn')}>Learn</button>
          <button aria-pressed={mode === 'play'} onClick={() => setMode('play')}>Play</button>
        </nav>
      </header>
      <section>
        <h1>tmux, understood.</h1>
        <p>See the layout. Press the keys. Build the reflex.</p>
      </section>
    </main>
  )
}
