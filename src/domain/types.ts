export type Category = 'essentials' | 'sessions' | 'windows' | 'panes' | 'copy' | 'commands'
export type Difficulty = 'beginner' | 'advanced'
export type LayoutKind = 'single' | 'vertical' | 'horizontal' | 'focus-left' | 'focus-right' | 'windows' | 'detached' | 'copy'

export interface KeyStroke {
  key: string
  ctrl?: boolean
  alt?: boolean
  shift?: boolean
}

export interface Scenario {
  prompt: string
  success: string
  before: LayoutKind
  after: LayoutKind
  keys?: string[]
}

export interface Shortcut {
  id: string
  category: Category
  difficulty: Difficulty
  title: string
  description: string
  keys: string[]
  mnemonic: string
  scenario?: Scenario
  command?: string
}

export interface PracticeRecord {
  shortcutId: string
  attempts: number
  successes: number
  misses: number
  hints: number
  totalResponseMs: number
  lastPracticedAt: number
  streak: number
}

export interface ProgressDocument {
  version: 1
  records: Record<string, PracticeRecord>
}

export type ConfidenceBand = 'mastered' | 'learning' | 'needs-work'
