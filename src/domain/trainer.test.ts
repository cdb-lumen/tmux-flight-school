import { advanceSequence, applyLayout, normalizeKey } from './trainer'

describe('trainer key normalization', () => {
  it('normalizes the tmux prefix and shifted symbols', () => {
    expect(normalizeKey({ key: 'b', ctrlKey: true })).toBe('C-b')
    expect(normalizeKey({ key: '%', shiftKey: true })).toBe('%')
    expect(normalizeKey({ key: 'ArrowLeft', altKey: true })).toBe('M-Left')
    expect(normalizeKey({ key: 'Control', ctrlKey: true })).toBeNull()
    expect(normalizeKey({ key: 'Shift', shiftKey: true })).toBeNull()
    expect(normalizeKey({ key: 'Tab' })).toBeNull()
    expect(normalizeKey({ key: 'Tab', shiftKey: true })).toBeNull()
  })
})

describe('trainer sequence state', () => {
  it('arms on prefix, completes the expected command, and cancels with escape', () => {
    expect(advanceSequence([], 'C-b', ['C-b', '%'])).toMatchObject({ status: 'armed', entered: ['C-b'] })
    expect(advanceSequence(['C-b'], '%', ['C-b', '%'])).toMatchObject({ status: 'correct' })
    expect(advanceSequence(['C-b'], 'Escape', ['C-b', '%'])).toMatchObject({ status: 'cancelled', entered: [] })
    expect(advanceSequence([], 'Enter', ['Enter'])).toMatchObject({ status: 'correct', entered: ['Enter'] })
  })

  it('rejects a wrong key without mutating the expected result', () => {
    expect(advanceSequence(['C-b'], 'x', ['C-b', '%'])).toMatchObject({ status: 'wrong', entered: ['C-b', 'x'] })
  })
})

describe('simulator transitions', () => {
  it('turns a single pane into a left/right split and can move focus', () => {
    const split = applyLayout('single', 'vertical')
    expect(split).toEqual({ kind: 'vertical', panes: 2, focusedPane: 2 })
    expect(applyLayout('vertical', 'focus-right')).toEqual({ kind: 'vertical', panes: 2, focusedPane: 2 })
  })
})
