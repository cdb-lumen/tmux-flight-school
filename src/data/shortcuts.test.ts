import { shortcuts } from './shortcuts'
import { normalizeKey } from '../domain/trainer'
import type { ScenarioInput, ScenarioVisual } from '../domain/types'

function eventForToken(token: string) {
  if (token === 'C-b') return { key: 'b', ctrlKey: true }
  if (token === 'Left' || token === 'Right') return { key: `Arrow${token}` }
  if (token === 'Space') return { key: ' ' }
  if (token === 'Enter') return { key: 'Enter' }
  if (token.length === 1) return { key: token, shiftKey: ['%', '"', '?', ':', '~', '&', '!', '$'].includes(token) }
  throw new Error(`No browser key mapping for playable token: ${token}`)
}

const metadata = [
  'prefix:essentials:beginner', 'help:essentials:beginner', 'command-prompt:commands:beginner',
  'reload-config:commands:advanced', 'show-messages:commands:advanced',
  'new-session:sessions:beginner', 'list-sessions:sessions:beginner', 'detach:sessions:beginner',
  'attach:sessions:beginner', 'choose-session:sessions:advanced', 'rename-session:sessions:advanced',
  'new-window:windows:beginner', 'next-window:windows:beginner', 'previous-window:windows:beginner',
  'last-window:windows:beginner', 'choose-window:windows:advanced', 'rename-window:windows:beginner',
  'window-number:windows:beginner', 'find-window:windows:advanced', 'kill-window:windows:advanced',
  'split-vertical:panes:beginner', 'split-horizontal:panes:beginner', 'focus-left:panes:beginner',
  'focus-right:panes:beginner', 'cycle-pane:panes:beginner', 'last-pane:panes:beginner',
  'show-pane-numbers:panes:beginner', 'zoom-pane:panes:beginner', 'close-pane:panes:beginner',
  'break-pane:panes:advanced', 'layouts:panes:advanced', 'resize-pane:panes:advanced',
  'copy-mode:copy:beginner', 'paste-buffer:copy:beginner', 'search-copy:copy:advanced',
  'copy-selection:copy:advanced',
]

const commandInputs: Record<string, ScenarioInput> = {
  'new-session': { kind: 'command', scope: 'shell', text: 'tmux new -s work', submitWith: 'Enter' },
  'list-sessions': { kind: 'command', scope: 'shell', text: 'tmux list-sessions', submitWith: 'Enter' },
  attach: { kind: 'command', scope: 'shell', text: 'tmux attach-session -t work', submitWith: 'Enter' },
  'rename-session': { kind: 'command', scope: 'tmux', openWith: ['C-b', ':'], text: 'rename-session -t work project', submitWith: 'Enter' },
  'find-window': { kind: 'command', scope: 'tmux', openWith: ['C-b', 'f'], text: 'logs', submitWith: 'Enter' },
  'resize-pane': { kind: 'command', scope: 'tmux', openWith: ['C-b', ':'], text: 'resize-pane -R 10', submitWith: 'Enter' },
  'reload-config': { kind: 'command', scope: 'tmux', openWith: ['C-b', ':'], text: 'source-file ~/.tmux.conf', submitWith: 'Enter' },
  'search-copy': { kind: 'command', scope: 'tmux', openWith: ['/'], text: 'build', submitWith: 'Enter' },
}

type ScenarioContract = {
  before: string
  after: string
  beforeVisual?: ScenarioVisual
  afterVisual?: ScenarioVisual
}

const scenarioContracts: Record<string, ScenarioContract> = {
  prefix: { before: 'single', after: 'single', afterVisual: { commandState: 'prefix-armed' } },
  help: { before: 'single', after: 'single', afterVisual: { overlayState: 'keys' } },
  'command-prompt': { before: 'single', after: 'single', afterVisual: { commandState: 'prompt-open' } },
  'reload-config': { before: 'single', after: 'single', beforeVisual: { commandState: 'prompt-open' }, afterVisual: { commandState: 'config-reloaded' } },
  'show-messages': { before: 'single', after: 'single', afterVisual: { commandState: 'messages' } },
  'new-session': { before: 'shell', after: 'windows', beforeVisual: { shellState: 'prompt' }, afterVisual: { sessionState: 'created', sessionName: 'work' } },
  'list-sessions': { before: 'shell', after: 'shell', beforeVisual: { shellState: 'prompt' }, afterVisual: { shellState: 'session-list', sessionName: 'work' } },
  detach: { before: 'windows', after: 'shell', beforeVisual: { windowCount: 2, activeWindow: 1, sessionName: 'work' }, afterVisual: { shellState: 'session-available', sessionName: 'work' } },
  attach: { before: 'shell', after: 'windows', beforeVisual: { shellState: 'session-available', sessionName: 'work' }, afterVisual: { sessionState: 'attached', sessionName: 'work' } },
  'choose-session': { before: 'windows', after: 'session-chooser', beforeVisual: { windowCount: 2, activeWindow: 1, sessionName: 'work' } },
  'rename-session': { before: 'windows', after: 'windows', beforeVisual: { windowCount: 2, activeWindow: 1, sessionName: 'work' }, afterVisual: { sessionState: 'renamed', sessionName: 'project' } },
  'new-window': { before: 'windows', after: 'windows', beforeVisual: { windowCount: 2, activeWindow: 1 }, afterVisual: { windowCount: 3, activeWindow: 2 } },
  'next-window': { before: 'windows', after: 'windows', beforeVisual: { windowCount: 3, activeWindow: 1 }, afterVisual: { windowCount: 3, activeWindow: 2 } },
  'previous-window': { before: 'windows', after: 'windows', beforeVisual: { windowCount: 3, activeWindow: 2 }, afterVisual: { windowCount: 3, activeWindow: 1 } },
  'last-window': { before: 'windows', after: 'windows', beforeVisual: { windowCount: 3, activeWindow: 2 }, afterVisual: { windowState: 'last' } },
  'choose-window': { before: 'windows', after: 'windows', beforeVisual: { windowCount: 3, activeWindow: 1 }, afterVisual: { windowState: 'chooser' } },
  'rename-window': { before: 'windows', after: 'windows', beforeVisual: { windowCount: 3, activeWindow: 1 }, afterVisual: { windowState: 'renaming' } },
  'window-number': { before: 'windows', after: 'windows', beforeVisual: { windowCount: 3, activeWindow: 0 }, afterVisual: { windowState: 'direct-jump' } },
  'find-window': { before: 'windows', after: 'windows', beforeVisual: { windowCount: 3, activeWindow: 1 }, afterVisual: { windowState: 'find' } },
  'kill-window': { before: 'windows', after: 'windows', beforeVisual: { windowCount: 3, activeWindow: 2 }, afterVisual: { windowState: 'closed' } },
  'split-vertical': { before: 'single', after: 'vertical', beforeVisual: { activePane: 1 }, afterVisual: { activePane: 2 } },
  'split-horizontal': { before: 'single', after: 'horizontal', beforeVisual: { activePane: 1 }, afterVisual: { activePane: 2 } },
  'focus-left': { before: 'focus-right', after: 'focus-left' },
  'focus-right': { before: 'focus-left', after: 'focus-right' },
  'cycle-pane': { before: 'three-panes', after: 'three-panes', beforeVisual: { activePane: 1 }, afterVisual: { paneState: 'cycled' } },
  'last-pane': { before: 'three-panes', after: 'three-panes', beforeVisual: { activePane: 2 }, afterVisual: { paneState: 'last' } },
  'show-pane-numbers': { before: 'three-panes', after: 'three-panes', beforeVisual: { activePane: 1 }, afterVisual: { paneState: 'numbered', activePane: 1 } },
  'zoom-pane': { before: 'vertical', after: 'single', beforeVisual: { activePane: 2 }, afterVisual: { activePane: 2, paneState: 'zoomed' } },
  'close-pane': { before: 'vertical', after: 'single', beforeVisual: { activePane: 2 }, afterVisual: { activePane: 1, paneState: 'closed' } },
  'break-pane': { before: 'vertical', after: 'windows', beforeVisual: { activePane: 2 }, afterVisual: { windowState: 'promoted-pane' } },
  layouts: { before: 'three-panes', after: 'three-panes', beforeVisual: { activePane: 1 }, afterVisual: { paneState: 'layout-cycled' } },
  'resize-pane': { before: 'vertical', after: 'vertical', beforeVisual: { activePane: 1, paneRatio: '50-50' }, afterVisual: { activePane: 1, paneState: 'resized', paneRatio: '65-35' } },
  'copy-mode': { before: 'single', after: 'copy', afterVisual: { copyState: 'history' } },
  'paste-buffer': { before: 'single', after: 'single', afterVisual: { copyState: 'pasted' } },
  'search-copy': { before: 'copy', after: 'copy', beforeVisual: { copyState: 'history' }, afterVisual: { copyState: 'search' } },
  'copy-selection': { before: 'copy', after: 'single', beforeVisual: { copyState: 'selection' }, afterVisual: { copyState: 'copied' } },
}

describe('tmux shortcut catalog', () => {
  it('preserves the exact 36-item catalog identity, categories, and difficulties', () => {
    expect(shortcuts.map(({ id, category, difficulty }) => `${id}:${category}:${difficulty}`)).toEqual(metadata)
  })

  it('makes all 36 entries complete playable scenarios', () => {
    expect(shortcuts).toHaveLength(36)
    expect(Object.keys(scenarioContracts)).toHaveLength(36)
    shortcuts.forEach((item) => {
      expect(item.scenario, item.id).toBeDefined()
      expect(item.scenario?.prompt.trim(), item.id).not.toBe('')
      expect(item.scenario?.success.trim(), item.id).not.toBe('')
      expect(item.scenario?.before, item.id).toBeTruthy()
      expect(item.scenario?.after, item.id).toBeTruthy()
      expect(item.scenario?.input, item.id).toBeDefined()
      expect(item.scenario, item.id).not.toHaveProperty('keys')
      expect({
        before: item.scenario?.before,
        after: item.scenario?.after,
        beforeVisual: item.scenario?.beforeVisual,
        afterVisual: item.scenario?.afterVisual,
      }, item.id).toEqual({
        ...scenarioContracts[item.id],
        beforeVisual: scenarioContracts[item.id].beforeVisual,
        afterVisual: scenarioContracts[item.id].afterVisual,
      })
    })
  })

  it('has 36 unique, non-generic visual transition signatures', () => {
    const idsBySignature = new Map<string, string[]>()
    for (const item of shortcuts) {
      const scenario = item.scenario!
      const before = JSON.stringify({ layout: scenario.before, visual: scenario.beforeVisual ?? {} })
      const after = JSON.stringify({ layout: scenario.after, visual: scenario.afterVisual ?? {} })
      expect(after, `${item.id} must have an observable outcome`).not.toBe(before)
      const signature = JSON.stringify({ before, after })
      idsBySignature.set(signature, [...(idsBySignature.get(signature) ?? []), item.id])
    }
    const duplicates = [...idsBySignature.values()].filter((ids) => ids.length > 1)
    expect(duplicates, `duplicate scenario signatures: ${JSON.stringify(duplicates)}`).toEqual([])
    expect(idsBySignature.size).toBe(36)
  })

  it('uses faithful normalized key inputs, with an explicit direct-window exception', () => {
    for (const item of shortcuts.filter(({ id }) => !(id in commandInputs))) {
      expect(item.scenario?.input.kind, item.id).toBe('keys')
      const input = item.scenario?.input
      if (!input || input.kind !== 'keys') throw new Error(`${item.id} is not a key drill`)
      const expected = item.id === 'window-number' ? ['C-b', '2'] : item.keys
      expect(input.keys, item.id).toEqual(expected)
      expect(input.keys.map((token) => normalizeKey(eventForToken(token))), item.id).toEqual(expected)
    }
  })

  it('uses the exact approved typed-command contracts', () => {
    expect(Object.keys(commandInputs)).toHaveLength(8)
    for (const [id, expectedInput] of Object.entries(commandInputs)) {
      expect(shortcuts.find((item) => item.id === id)?.scenario?.input, id).toEqual(expectedInput)
    }
  })
})
