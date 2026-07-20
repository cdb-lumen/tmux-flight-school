import type { LayoutKind, ScenarioInput } from './types'

interface KeyboardLike {
  key: string
  ctrlKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
}

export type SequenceStatus = 'idle' | 'armed' | 'correct' | 'wrong' | 'cancelled'

export interface SequenceResult {
  status: SequenceStatus
  entered: string[]
}

export type TrainerInputStatus = SequenceStatus | 'typing'

export interface TrainerInputState {
  status: TrainerInputStatus
  entered: string[]
  text: string
}

export interface SimulatorLayout {
  kind: 'single' | 'vertical' | 'horizontal' | 'windows' | 'detached' | 'copy'
  panes: number
  focusedPane: number
}

const keyNames: Record<string, string> = {
  ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down', ' ': 'Space',
}

export function normalizeKey(event: KeyboardLike): string | null {
  if (['Control', 'Shift', 'Alt', 'Meta', 'Tab'].includes(event.key)) return null
  if (event.key === 'Escape') return 'Escape'
  const key = keyNames[event.key] ?? (event.key.length === 1 ? event.key : event.key)
  if (event.ctrlKey) return `C-${key.toLowerCase()}`
  if (event.altKey) return `M-${key}`
  return key
}

export function advanceSequence(entered: string[], token: string, expected: string[]): SequenceResult {
  if (token === 'Escape') return { status: 'cancelled', entered: [] }
  const next = [...entered, token]
  const matching = expected.slice(0, next.length).every((item, index) => item === next[index])
  if (!matching) return { status: 'wrong', entered: next }
  if (next.length === expected.length) return { status: 'correct', entered: next }
  return { status: 'armed', entered: next }
}

export function emptyTrainerInput(): TrainerInputState {
  return { status: 'idle', entered: [], text: '' }
}

function normalizedCommand(text: string): string {
  return text.trim().replace(/\s+/g, ' ')
}

export function advanceScenarioInput(
  state: TrainerInputState,
  token: string,
  input: ScenarioInput,
): TrainerInputState {
  if (state.status === 'correct' || state.status === 'wrong' || state.status === 'cancelled') return state
  if (token === 'Escape') return { status: 'cancelled', entered: [], text: '' }

  if (input.kind === 'keys') {
    const result = advanceSequence(state.entered, token, input.keys)
    return { ...result, text: '' }
  }

  const opening = input.openWith ?? []
  if (state.entered.length < opening.length) {
    const result = advanceSequence(state.entered, token, opening)
    return {
      status: result.status === 'correct' ? 'typing' : result.status,
      entered: result.entered,
      text: state.text,
    }
  }

  if (token === 'Backspace') {
    return { status: 'typing', entered: state.entered, text: state.text.slice(0, -1) }
  }

  if (token === input.submitWith) {
    const status = normalizedCommand(state.text) === normalizedCommand(input.text) ? 'correct' : 'wrong'
    return { status, entered: [...state.entered, token], text: state.text }
  }

  const character = token === 'Space' ? ' ' : token.length === 1 ? token : null
  if (character === null) return { status: 'wrong', entered: state.entered, text: state.text }

  return { status: 'typing', entered: state.entered, text: state.text + character }
}

export function applyLayout(current: LayoutKind, target: LayoutKind): SimulatorLayout {
  const stableKind = target === 'focus-left' || target === 'focus-right'
    ? (current === 'focus-left' || current === 'focus-right' ? 'vertical' : current)
    : target
  const kind = stableKind as SimulatorLayout['kind']
  const panes = kind === 'vertical' || kind === 'horizontal' ? 2 : 1
  const focusedPane = target === 'focus-right' || target === 'vertical' || target === 'horizontal' ? 2 : 1
  return { kind, panes, focusedPane }
}
