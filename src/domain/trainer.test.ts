import {
  advanceScenarioInput,
  advanceSequence,
  applyLayout,
  emptyTrainerInput,
  normalizeKey,
} from './trainer'
import type { ScenarioInput } from './types'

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

describe('trainer scenario input', () => {
  const shellCommand: ScenarioInput = {
    kind: 'command',
    scope: 'shell',
    text: 'tmux new -s demo',
    submitWith: 'Enter',
  }

  it('collects and submits a shell command with normalized whitespace', () => {
    let state = emptyTrainerInput()
    for (const token of ['t', 'm', 'u', 'x', 'Space', 'n', 'e', 'w', 'Space', 'Space', '-', 's', 'Space', 'd', 'e', 'm', 'o']) {
      state = advanceScenarioInput(state, token, shellCommand)
    }

    expect(state).toEqual({ status: 'typing', entered: [], text: 'tmux new  -s demo' })
    expect(advanceScenarioInput(state, 'Enter', shellCommand)).toEqual({
      status: 'correct',
      entered: ['Enter'],
      text: 'tmux new  -s demo',
    })
  })

  it('requires tmux opening tokens before typing without completing the drill', () => {
    const input: ScenarioInput = {
      kind: 'command',
      scope: 'tmux',
      openWith: ['C-b', ':'],
      text: 'split-window',
      submitWith: 'Enter',
    }

    const armed = advanceScenarioInput(emptyTrainerInput(), 'C-b', input)
    expect(armed).toEqual({ status: 'armed', entered: ['C-b'], text: '' })
    expect(advanceScenarioInput(armed, ':', input)).toEqual({
      status: 'typing',
      entered: ['C-b', ':'],
      text: '',
    })
  })

  it('edits command text with Backspace without counting a miss', () => {
    let state = emptyTrainerInput()
    state = advanceScenarioInput(state, 'x', shellCommand)
    state = advanceScenarioInput(state, 'Backspace', shellCommand)
    expect(state).toEqual({ status: 'typing', entered: [], text: '' })
  })

  it('marks a wrong opening token and wrong submitted text as wrong', () => {
    const tmuxCommand: ScenarioInput = {
      kind: 'command',
      scope: 'tmux',
      openWith: ['C-b', ':'],
      text: 'new-window',
      submitWith: 'Enter',
    }
    expect(advanceScenarioInput(emptyTrainerInput(), 'C-a', tmuxCommand)).toMatchObject({ status: 'wrong' })

    let state = emptyTrainerInput()
    for (const token of ['T', 'm', 'u', 'x', 'Space', 'n', 'e', 'w', 'Space', '-', 's', 'Space', 'd', 'e', 'm', 'o']) {
      state = advanceScenarioInput(state, token, shellCommand)
    }
    expect(advanceScenarioInput(state, 'Enter', shellCommand)).toMatchObject({ status: 'wrong' })
    expect(advanceScenarioInput(state, 'ArrowLeft', shellCommand)).toMatchObject({ status: 'wrong' })
  })

  it('cancels and clears command progress with Escape', () => {
    const typing = advanceScenarioInput(emptyTrainerInput(), 't', shellCommand)
    expect(advanceScenarioInput(typing, 'Escape', shellCommand)).toEqual({
      status: 'cancelled',
      entered: [],
      text: '',
    })
  })

  it('delegates key scenarios to current sequence behavior', () => {
    const input: ScenarioInput = { kind: 'keys', keys: ['C-b', '%'] }
    const armed = advanceScenarioInput(emptyTrainerInput(), 'C-b', input)
    expect(armed).toEqual({ status: 'armed', entered: ['C-b'], text: '' })
    expect(advanceScenarioInput(armed, '%', input)).toEqual({
      status: 'correct',
      entered: ['C-b', '%'],
      text: '',
    })
  })

  it('keeps terminal scenario states stable until reset', () => {
    const tmuxCommand: ScenarioInput = {
      kind: 'command',
      scope: 'tmux',
      openWith: ['C-b', ':'],
      text: 'x',
      submitWith: 'Enter',
    }
    const wrong = advanceScenarioInput(emptyTrainerInput(), 'C-a', tmuxCommand)
    let stableWrong = wrong
    for (const token of [':', 'x', 'Enter']) {
      stableWrong = advanceScenarioInput(stableWrong, token, tmuxCommand)
      expect(stableWrong).toBe(wrong)
    }

    const keysInput: ScenarioInput = { kind: 'keys', keys: ['C-b', '%'] }
    const armed = advanceScenarioInput(emptyTrainerInput(), 'C-b', keysInput)
    const correctKeys = advanceScenarioInput(armed, '%', keysInput)
    expect(advanceScenarioInput(correctKeys, 'x', keysInput)).toBe(correctKeys)

    const shellInput: ScenarioInput = {
      kind: 'command',
      scope: 'shell',
      text: 'x',
      submitWith: 'Enter',
    }
    const typing = advanceScenarioInput(emptyTrainerInput(), 'x', shellInput)
    const correctShell = advanceScenarioInput(typing, 'Enter', shellInput)
    expect(advanceScenarioInput(correctShell, 'y', shellInput)).toBe(correctShell)

    const cancelled = advanceScenarioInput(emptyTrainerInput(), 'Escape', shellInput)
    expect(advanceScenarioInput(cancelled, 'x', shellInput)).toBe(cancelled)
  })
})

describe('simulator transitions', () => {
  it('turns a single pane into a left/right split and can move focus', () => {
    const split = applyLayout('single', 'vertical')
    expect(split).toEqual({ kind: 'vertical', panes: 2, focusedPane: 2 })
    expect(applyLayout('vertical', 'focus-right')).toEqual({ kind: 'vertical', panes: 2, focusedPane: 2 })
  })
})
