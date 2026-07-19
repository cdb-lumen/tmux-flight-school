import type { Shortcut } from '../domain/types'

export function KeySequence({ keys, compact = false }: { keys: string[]; compact?: boolean }) {
  return (
    <span className={`key-sequence ${compact ? 'key-sequence--compact' : ''}`} aria-label={`Keys: ${keys.join(' then ')}`}>
      {keys.map((key, index) => (
        <span className="key-step" key={`${key}-${index}`}>
          {index > 0 && <span className="then" aria-hidden="true">then</span>}
          <kbd>{key}</kbd>
        </span>
      ))}
    </span>
  )
}

export function ShortcutCommand({ shortcut }: { shortcut: Shortcut }) {
  if (!shortcut.command) return null
  return <code className="command-line">{shortcut.command}</code>
}
