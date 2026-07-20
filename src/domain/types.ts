export type Category = 'essentials' | 'sessions' | 'windows' | 'panes' | 'copy' | 'commands'
export type Difficulty = 'beginner' | 'advanced'
export type LayoutKind = 'single' | 'vertical' | 'horizontal' | 'three-panes' | 'focus-left' | 'focus-right' | 'windows' | 'session-chooser' | 'detached' | 'copy'

export interface ScenarioVisual {
  activeWindow?: 0 | 1 | 2
  windowCount?: 1 | 2 | 3
  windowState?: 'renaming' | 'direct-jump'
  activePane?: 1 | 2 | 3
  paneState?: 'zoomed' | 'closed' | 'cycled'
  copyState?: 'history' | 'search'
}

export interface KeyStroke {
  key: string
  ctrl?: boolean
  alt?: boolean
  shift?: boolean
}

export type ScenarioInput =
  | { kind: 'keys'; keys: string[] }
  | {
    kind: 'command'
    scope: 'shell' | 'tmux'
    openWith?: string[]
    text: string
    submitWith: 'Enter'
  }

export interface Scenario {
  prompt: string
  success: string
  before: LayoutKind
  after: LayoutKind
  input?: ScenarioInput
  keys?: string[]
  beforeVisual?: ScenarioVisual
  afterVisual?: ScenarioVisual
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
  globalStreak: number
}

export type ConfidenceBand = 'mastered' | 'learning' | 'needs-work'
