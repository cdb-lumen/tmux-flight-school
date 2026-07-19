import { Download, RotateCcw } from 'lucide-react'
import { confidenceBand } from '../../domain/progress'
import type { ProgressRepository } from '../../data/progressRepository'

export function PracticePulse({ repository, revision, onReset }: { repository: ProgressRepository; revision: number; onReset: () => void }) {
  const progress = repository.load()
  const records = Object.values(progress.records)
  const counts = { mastered: 0, learning: 0, 'needs-work': 0 }
  records.forEach((record) => counts[confidenceBand(record)]++)
  const download = () => {
    const blob = new Blob([repository.export()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a'); link.href = url; link.download = 'tmux-flight-school-progress.json'; link.click(); URL.revokeObjectURL(url)
  }
  void revision
  return (
    <aside className="practice-pulse" aria-label="Practice pulse">
      <div><span className="section-code">LOCAL FLIGHT LOG</span><h3>Practice pulse</h3></div>
      <dl><div aria-label="Global streak"><dt>Global streak</dt><dd>{progress.globalStreak}</dd></div><div><dt>Mastered</dt><dd>{counts.mastered}</dd></div><div><dt>Learning</dt><dd>{counts.learning}</dd></div><div><dt>Needs work</dt><dd>{counts['needs-work']}</dd></div></dl>
      <div className="pulse-actions"><button onClick={download} disabled={!records.length}><Download size={16} /> Export</button><button onClick={onReset} disabled={!records.length}><RotateCcw size={16} /> Reset</button></div>
    </aside>
  )
}
