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
