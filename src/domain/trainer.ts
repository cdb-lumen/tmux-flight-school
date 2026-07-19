import type { LayoutKind } from './types'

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

export function applyLayout(current: LayoutKind, target: LayoutKind): SimulatorLayout {
  const stableKind = target === 'focus-left' || target === 'focus-right'
    ? (current === 'focus-left' || current === 'focus-right' ? 'vertical' : current)
    : target
  const kind = stableKind as SimulatorLayout['kind']
  const panes = kind === 'vertical' || kind === 'horizontal' ? 2 : 1
  const focusedPane = target === 'focus-right' || target === 'vertical' || target === 'horizontal' ? 2 : 1
  return { kind, panes, focusedPane }
}
