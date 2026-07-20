import { Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { BlueprintDiagram } from '../../components/BlueprintDiagram'
import { KeySequence, ScenarioInputInstruction } from '../../components/KeySequence'
import { categories, shortcuts } from '../../data/shortcuts'
import type { Category, Difficulty, Shortcut } from '../../domain/types'

function normalizeSearchText(text: string) {
  return text.toLowerCase().trim().replace(/\s+/g, ' ')
}

function MemoryCue({ shortcut }: { shortcut: Shortcut }) {
  const key = shortcut.keys.at(-1) ?? ''
  const keyLabel = key.length <= 8 ? key.toUpperCase() : 'CLI'
  const word = shortcut.mnemonic.match(/^([a-z]) for ([a-z]+)\.$/i)

  return (
    <span className="memory-cue" aria-label={`Memory cue: ${shortcut.mnemonic}`}>
      <span className="memory-cue__tag" aria-hidden="true">Memo</span>
      <span className="memory-cue__key" aria-hidden="true">{keyLabel}</span>
      <span className="memory-cue__line" aria-hidden="true" />
      {word ? (
        <span className="memory-cue__word" aria-hidden="true"><strong>{word[1].toUpperCase()}</strong>{word[2].slice(1).toUpperCase()}</span>
      ) : (
        <span className="memory-cue__text" aria-hidden="true">{shortcut.mnemonic}</span>
      )}
    </span>
  )
}

export function LearnView() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | Category>('all')
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all')
  const [selected, setSelected] = useState<Shortcut | null>(null)

  const filtered = useMemo(() => shortcuts.filter((item) => {
    const input = item.scenario.input
    const scenarioInput = input.kind === 'keys'
      ? input.keys.join(' ')
      : `${input.openWith?.join(' ') ?? ''} ${input.text} ${input.submitWith}`
    const haystack = normalizeSearchText(`${item.title} ${item.description} ${item.keys.join(' ')} ${item.mnemonic} ${item.command ?? ''} ${scenarioInput}`)
    return (category === 'all' || item.category === category)
      && (difficulty === 'all' || item.difficulty === difficulty)
      && haystack.includes(normalizeSearchText(query))
  }), [category, difficulty, query])

  const reset = () => { setQuery(''); setCategory('all'); setDifficulty('all') }

  return (
    <section className="learn-view" aria-labelledby="reference-title">
      <div className="section-intro">
        <div><span className="section-code">REFERENCE / 36 BINDINGS</span><h2 id="reference-title">The whole control surface.</h2></div>
        <p>Search by outcome, not syntax. Each binding includes the move, the mental model, and what changes on screen.</p>
      </div>

      <div className="filter-deck">
        <label className="search-field">
          <Search aria-hidden="true" size={18} />
          <span className="sr-only">Search shortcuts</span>
          <input type="search" aria-label="Search shortcuts" placeholder="Search ‘split’, ‘session’, ‘zoom’…" value={query} onChange={(event) => setQuery(event.target.value)} />
          {query && <button className="icon-button" aria-label="Clear search" onClick={() => setQuery('')}><X size={16} /></button>}
        </label>
        <div className="difficulty-switch" aria-label="Difficulty filter">
          {(['all', 'beginner', 'advanced'] as const).map((value) => <button key={value} aria-pressed={difficulty === value} onClick={() => setDifficulty(value)}>{value}</button>)}
        </div>
      </div>

      <div className="category-rail" aria-label="Shortcut categories">
        {categories.map((item) => <button key={item.id} aria-label={item.label} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>{item.label}<span>{item.id === 'all' ? shortcuts.length : shortcuts.filter((shortcut) => shortcut.category === item.id).length}</span></button>)}
      </div>

      <div className="result-line"><span>{String(filtered.length).padStart(2, '0')} bindings plotted</span><span>prefix default: <kbd>C-b</kbd></span></div>

      {filtered.length ? (
        <div className="shortcut-grid">
          {filtered.map((shortcut, index) => (
            <button className="shortcut-card" aria-label={shortcut.title} key={shortcut.id} onClick={() => setSelected(shortcut)}>
              <div className="card-index">{String(index + 1).padStart(2, '0')} <span>{shortcut.category}</span></div>
              <BlueprintDiagram layout={shortcut.scenario.after} visual={shortcut.scenario.afterVisual} />
              <div className="card-copy"><h3>{shortcut.title}</h3><p>{shortcut.description}</p></div>
              <KeySequence keys={shortcut.keys} compact />
              <MemoryCue shortcut={shortcut} />
              <span className="card-link">Inspect move <span aria-hidden="true">↗</span></span>
            </button>
          ))}
        </div>
      ) : (
        <div className="empty-state"><span>NO MATCH / 404</span><h3>No binding matches that route.</h3><p>Try an action like “split” or return to the full control surface.</p><button className="button button--primary" onClick={reset}>Clear search and filters</button></div>
      )}

      {selected && (
        <div className="detail-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}>
          <section className="detail-sheet" role="region" aria-label="Visual explanation">
            <button className="detail-close" onClick={() => setSelected(null)} aria-label="Close visual explanation"><X /></button>
            <div className="detail-meta"><span>{selected.category}</span><span>{selected.difficulty}</span></div>
            <h2>{selected.title}</h2>
            <p className="detail-lede">{selected.description}</p>
            <div className="detail-visuals">
              <div><span>Before</span><BlueprintDiagram layout={selected.scenario.before} size="large" visual={selected.scenario.beforeVisual} /></div>
              <div className="diagram-arrow" aria-hidden="true">→</div>
              <div><span>After</span><BlueprintDiagram layout={selected.scenario.after} size="large" active visual={selected.scenario.afterVisual} /></div>
            </div>
            <div className="detail-foot"><div><span>Input sequence</span><ScenarioInputInstruction input={selected.scenario.input} /></div><div><span>Memory hook</span><p>{selected.mnemonic}</p></div></div>
          </section>
        </div>
      )}
    </section>
  )
}
