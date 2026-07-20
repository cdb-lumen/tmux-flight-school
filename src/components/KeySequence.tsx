import type { ScenarioInput } from '../domain/types'

interface KeySequenceProps {
  keys: string[]
  compact?: boolean
  decorative?: boolean
}

export function KeySequence({ keys, compact = false, decorative = false }: KeySequenceProps) {
  return (
    <span
      className={`key-sequence ${compact ? 'key-sequence--compact' : ''}`}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : `Keys: ${keys.join(' then ')}`}
    >
      {keys.map((key, index) => (
        <span className="key-step" key={`${key}-${index}`}>
          {index > 0 && <span className="then" aria-hidden="true">then</span>}
          <kbd>{key}</kbd>
        </span>
      ))}
    </span>
  )
}

export function ScenarioInputInstruction({ input }: { input: ScenarioInput }) {
  if (input.kind === 'keys') {
    return (
      <span className="scenario-input-instruction" role="group" aria-label={`Keys: ${input.keys.join(' then ')}`}>
        <KeySequence keys={input.keys} decorative />
      </span>
    )
  }

  const scope = input.scope === 'shell' ? 'Shell command' : 'tmux prompt'
  const opening = input.openWith?.length ? `${input.openWith.join(' then ')} then ` : ''

  return (
    <span
      className="scenario-input-instruction"
      role="group"
      aria-label={`${scope}: ${opening}type ${input.text} then press ${input.submitWith}`}
    >
      <span className="scenario-input-scope" aria-hidden="true">{scope}</span>
      {input.openWith?.length ? <KeySequence keys={input.openWith} decorative /> : null}
      <span aria-hidden="true">type <code>{input.text}</code></span>
      <span aria-hidden="true">then press <kbd>{input.submitWith}</kbd></span>
    </span>
  )
}
