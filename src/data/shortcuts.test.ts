import { shortcuts } from './shortcuts'
import { normalizeKey } from '../domain/trainer'

function eventForToken(token: string) {
  if (token === 'C-b') return { key: 'b', ctrlKey: true }
  if (token === 'Left' || token === 'Right') return { key: `Arrow${token}` }
  if (token.length === 1) return { key: token, shiftKey: ['%', '"'].includes(token) }
  throw new Error(`No browser key mapping for playable token: ${token}`)
}

describe('tmux shortcut catalog', () => {
  it('covers every reference category with unique, useful entries', () => {
    expect(new Set(shortcuts.map((item) => item.id)).size).toBe(shortcuts.length)
    expect(new Set(shortcuts.map((item) => item.category))).toEqual(
      new Set(['essentials', 'sessions', 'windows', 'panes', 'copy', 'commands']),
    )
    expect(shortcuts.length).toBeGreaterThanOrEqual(30)
    shortcuts.forEach((item) => {
      expect(item.title.trim()).not.toBe('')
      expect(item.description.trim()).not.toBe('')
      expect(item.keys.length).toBeGreaterThan(0)
      expect(item.mnemonic.trim()).not.toBe('')
    })
  })

  it('gives window selection drills visibly different active-window outcomes', () => {
    for (const id of ['next-window', 'previous-window', 'window-number']) {
      const scenario = shortcuts.find((item) => item.id === id)?.scenario
      expect(scenario?.beforeVisual?.activeWindow).toBeDefined()
      expect(scenario?.afterVisual?.activeWindow).toBeDefined()
      expect(scenario?.beforeVisual?.activeWindow).not.toBe(scenario?.afterVisual?.activeWindow)
    }
  })

  it('gives every playable drill a distinct, action-specific visual outcome', () => {
    const playable = shortcuts.filter((item) => item.scenario)
    const transitions = playable.map((item) => {
      const before = JSON.stringify({ layout: item.scenario!.before, visual: item.scenario!.beforeVisual ?? {} })
      const after = JSON.stringify({ layout: item.scenario!.after, visual: item.scenario!.afterVisual ?? {} })
      expect(after, item.id).not.toBe(before)
      return `${before}=>${after}`
    })
    expect(new Set(transitions).size).toBe(playable.length)

    expect(shortcuts.find((item) => item.id === 'choose-session')?.scenario?.after).toBe('session-chooser')
    expect(shortcuts.find((item) => item.id === 'new-window')?.scenario).toMatchObject({
      before: 'windows',
      after: 'windows',
      beforeVisual: { activeWindow: 1, windowCount: 2 },
      afterVisual: { activeWindow: 2, windowCount: 3 },
    })
    expect(shortcuts.find((item) => item.id === 'rename-window')?.scenario?.afterVisual).toMatchObject({ windowState: 'renaming' })
    expect(shortcuts.find((item) => item.id === 'window-number')?.scenario?.afterVisual).toMatchObject({ activeWindow: 2, windowState: 'direct-jump' })
    expect(shortcuts.find((item) => item.id === 'zoom-pane')?.scenario?.afterVisual).toMatchObject({ paneState: 'zoomed', activePane: 2 })
    expect(shortcuts.find((item) => item.id === 'close-pane')?.scenario?.afterVisual).toMatchObject({ paneState: 'closed', activePane: 1 })
  })

  it('gives every playable shortcut a complete visual scenario', () => {
    const playable = shortcuts.filter((item) => item.scenario)
    expect(playable.length).toBeGreaterThanOrEqual(10)
    playable.forEach((item) => {
      expect(item.scenario?.prompt).toBeTruthy()
      expect(item.scenario?.success).toBeTruthy()
      expect(item.scenario?.before).toBeTruthy()
      expect(item.scenario?.after).toBeTruthy()
      const sequence = item.scenario?.keys ?? item.keys
      expect(sequence.map((token) => normalizeKey(eventForToken(token)))).toEqual(sequence)
    })
  })
})
