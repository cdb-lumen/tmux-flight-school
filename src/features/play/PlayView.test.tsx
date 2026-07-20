import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'
import { shortcuts } from '../../data/shortcuts'
import { selectNextShortcut } from '../../domain/progress'
import type { PracticeRecord } from '../../domain/types'

const STORAGE_KEY = 'tmux-flight-school.progress'

function progressRecord(id: string) {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{"records":{}}').records[id]
}

function typeCommand(target: HTMLElement, text: string) {
  for (const character of text) fireEvent.keyDown(target, { key: character })
}

function chooseNextDrill(target: HTMLElement, desiredId: string, currentId = 'split-vertical') {
  const candidates = shortcuts.filter((shortcut) => shortcut.id !== currentId)
  const desired = candidates.find((shortcut) => shortcut.id === desiredId)
  if (!desired) throw new Error(`Unknown next drill ${desiredId}`)
  const records = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{"records":{}}').records as Record<string, PracticeRecord>
  const ids = candidates.map((shortcut) => shortcut.id)
  const probe = Array.from({ length: 10_000 }, (_, index) => (index + 0.5) / 10_000)
    .find((value) => selectNextShortcut(ids, records, () => value) === desiredId)
  if (probe === undefined) throw new Error(`Unable to select next drill ${desiredId}`)
  vi.mocked(Math.random).mockReturnValue(probe)
  fireEvent.keyDown(target, { key: 'Enter' })
  expect(screen.getByRole('heading', { name: desired.scenario.prompt })).toBeInTheDocument()
}

function completeSplit(target: HTMLElement) {
  fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
  fireEvent.keyDown(target, { key: '%', shiftKey: true })
}

describe('Play view mixed-input game loop', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(Math, 'random').mockReturnValue(0)
  })
  afterEach(() => vi.restoreAllMocks())

  async function enterDrill() {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Play' }))
    await user.click(screen.getByRole('button', { name: 'Enter drill mode' }))
    return { user, target: screen.getByRole('button', { name: 'Keyboard capture active' }) }
  }

  async function enterSelectedDrill(id: string) {
    const result = await enterDrill()
    completeSplit(result.target)
    chooseNextDrill(result.target, id)
    return result
  }

  it('keeps the initial key drill focused through miss, retry, success, pause, and advance', async () => {
    const { target } = await enterDrill()
    expect(screen.getByRole('heading', { name: 'Split the active pane into left and right halves.' })).toBeInTheDocument()
    expect(screen.getByText(/DRILL \d{2} \/ 36/)).toBeInTheDocument()
    expect(target).toHaveFocus()
    expect(target).toHaveAttribute('data-capturing', 'true')

    fireEvent.keyDown(target, { key: 'Tab' })
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()

    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: 'x' })
    fireEvent.keyDown(target, { key: 'x', repeat: true })
    expect(screen.getByRole('status')).toHaveTextContent(/miss recorded.*retry/i)
    expect(progressRecord('split-vertical')).toMatchObject({ attempts: 1, successes: 0, misses: 1 })
    expect(target).toHaveFocus()
    expect(within(screen.getByLabelText('Input tape')).getByText(/waiting for signal/i)).toBeInTheDocument()

    completeSplit(target)
    expect(screen.getByRole('status')).toHaveTextContent('Two side-by-side panes are visible; pane 2 is focused.')
    expect(screen.getByRole('img')).toHaveAccessibleName('two panes split left and right')
    expect(screen.getByRole('button', { name: /next drill/i })).toBeInTheDocument()
    expect(progressRecord('split-vertical')).toMatchObject({ attempts: 2, successes: 1, misses: 1 })

    fireEvent.keyDown(target, { key: 'Escape' })
    expect(screen.getByRole('status')).toHaveTextContent(/capture paused/i)
    expect(target).toHaveAttribute('data-capturing', 'false')
    fireEvent.click(target)
    expect(target).toHaveFocus()
    expect(target).toHaveAttribute('data-capturing', 'true')

    chooseNextDrill(target, 'detach')
    expect(screen.getByRole('heading', { name: /leave the work session running/i })).toBeInTheDocument()
    expect(target).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent(/start with the tmux prefix/i)
  })

  it('edits and submits an exact shell command without executing it', async () => {
    const fetchSpy = vi.spyOn(window, 'fetch')
    const { target } = await enterSelectedDrill('new-session')
    const tape = screen.getByLabelText('Input tape')

    typeCommand(target, 'tmux new -s worx')
    fireEvent.keyDown(target, { key: 'Backspace' })
    typeCommand(target, 'k')

    expect(within(tape).getByText('tmux new -s work')).toBeInTheDocument()
    expect(progressRecord('new-session')).toBeUndefined()
    expect(screen.getByRole('status')).toHaveTextContent(/command ready.*press Enter/i)
    expect(fetchSpy).not.toHaveBeenCalled()

    fireEvent.keyDown(target, { key: 'Enter' })
    expect(progressRecord('new-session')).toMatchObject({ attempts: 1, successes: 1, misses: 0 })
    expect(screen.getByRole('img')).toHaveAccessibleName('1 tmux window, window 0 selected, session work created and attached')
    expect(screen.getByText('SESSION work / CREATED + ATTACHED')).toBeInTheDocument()
    expect(within(tape).getByText('Enter')).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()

    fireEvent.keyDown(target, { key: 'Enter', repeat: true })
    expect(screen.getByRole('heading', { name: 'Create a new session named work from the shell.' })).toBeInTheDocument()
    expect(progressRecord('new-session')).toMatchObject({ attempts: 1, successes: 1, misses: 0 })
    expect(target).toHaveFocus()

    chooseNextDrill(target, 'detach', 'new-session')
    expect(progressRecord('new-session')).toMatchObject({ attempts: 1, successes: 1, misses: 0 })
    expect(target).toHaveFocus()
  })

  it('records one miss for a wrong command submit, clears it, and accepts an immediate retry', async () => {
    const { target } = await enterSelectedDrill('new-session')
    const tape = screen.getByLabelText('Input tape')

    typeCommand(target, 'tmux new -s wrong')
    fireEvent.keyDown(target, { key: 'Enter' })
    fireEvent.keyDown(target, { key: 'Enter', repeat: true })

    expect(progressRecord('new-session')).toMatchObject({ attempts: 1, successes: 0, misses: 1 })
    expect(screen.getByRole('heading', { name: 'Create a new session named work from the shell.' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/miss recorded.*retry/i)
    expect(within(tape).getByText(/waiting for signal/i)).toBeInTheDocument()
    expect(target).toHaveFocus()
    expect(target).toHaveAttribute('data-capturing', 'true')

    typeCommand(target, 'tmux new -s work')
    fireEvent.keyDown(target, { key: 'Enter' })
    expect(progressRecord('new-session')).toMatchObject({ attempts: 2, successes: 1, misses: 1 })
  })

  it('teaches and runs the exact tmux prompt command through opening, typing, and submit states', async () => {
    const { user, target } = await enterSelectedDrill('reload-config')
    const keyTip = screen.getByRole('button', { name: 'Key tip' })
    await user.hover(keyTip)
    expect(screen.getByRole('tooltip')).toHaveTextContent(/C-b.*then.*:.*type source-file ~\/.tmux\.conf.*Enter/i)
    await user.unhover(keyTip)

    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    expect(screen.getByRole('status')).toHaveTextContent(/command opening sequence.*1 of 2/i)
    fireEvent.keyDown(target, { key: ':' })
    expect(screen.getByRole('status')).toHaveTextContent(/type the command/i)
    typeCommand(target, 'source-file ~/.tmux.conf')
    expect(progressRecord('reload-config')).toBeUndefined()
    expect(screen.getByRole('status')).toHaveTextContent(/command ready.*press Enter/i)

    fireEvent.keyDown(target, { key: 'Enter' })
    expect(progressRecord('reload-config')).toMatchObject({ attempts: 1, successes: 1, misses: 0 })
    expect(screen.getByRole('img')).toHaveAccessibleName('one active pane, tmux configuration reloaded')
    expect(screen.getByText('CONFIG RELOADED')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Exit drill' }))
    const briefingHint = screen.getByLabelText('Drill input instruction')
    expect(briefingHint).toHaveTextContent(/C-b.*then.*:.*type source-file ~\/.tmux\.conf.*Enter/i)
  })

  it('clears typed input on Escape and resumes without restoring it', async () => {
    const { target } = await enterSelectedDrill('new-session')
    const tape = screen.getByLabelText('Input tape')
    typeCommand(target, 'tmux new')
    expect(within(tape).getByText('tmux new')).toBeInTheDocument()

    fireEvent.keyDown(target, { key: 'Escape' })
    expect(target).toHaveAttribute('data-capturing', 'false')
    expect(within(tape).getByText(/waiting for signal/i)).toBeInTheDocument()
    fireEvent.click(target)
    expect(target).toHaveFocus()
    expect(within(tape).queryByText('tmux new')).not.toBeInTheDocument()
  })

  it('preserves direct-window visuals and closes an open key tip across advance', async () => {
    const { user, target } = await enterSelectedDrill('window-number')
    expect(screen.getByRole('img')).toHaveAccessibleName('3 tmux windows, window 0 selected')
    const keyTip = screen.getByRole('button', { name: 'Key tip' })
    await user.hover(keyTip)
    expect(screen.getByRole('tooltip')).toHaveTextContent(/C-b.*2/i)

    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: '2' })
    expect(screen.getByRole('img')).toHaveAccessibleName('3 tmux windows, window 2 selected, direct index jump from window 0')
    expect(screen.getByText('work:2')).toBeInTheDocument()

    chooseNextDrill(target, 'detach', 'window-number')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('keeps Enter visible on the input tape after copying an active selection', async () => {
    const { target } = await enterSelectedDrill('copy-selection')
    const tape = screen.getByLabelText('Input tape')

    expect(screen.getByRole('img')).toHaveAccessibleName('copy mode active, terminal selection highlighted')
    fireEvent.keyDown(target, { key: 'Enter' })

    expect(screen.getByRole('status')).toHaveTextContent(/selection was copied.*copy mode exited/i)
    expect(screen.getByRole('img')).toHaveAccessibleName('one active pane, selection copied to tmux buffer')
    expect(within(tape).getByText('Enter')).toBeInTheDocument()
  })

  it('supports vi copy-mode search as opening keys plus typed text and Enter', async () => {
    const { target } = await enterSelectedDrill('search-copy')
    expect(screen.getByRole('img')).toHaveAccessibleName('copy mode active, terminal history visible')
    expect(screen.getByText('build complete')).toBeInTheDocument()

    fireEvent.keyDown(target, { key: '?' })
    expect(screen.getByRole('status')).toHaveTextContent(/type the command/i)
    typeCommand(target, 'build')
    expect(screen.getByRole('status')).toHaveTextContent(/command ready.*press Enter/i)
    fireEvent.keyDown(target, { key: 'Enter' })

    expect(screen.getByRole('img')).toHaveAccessibleName('copy mode active, backward search matched build in terminal history')
    expect(screen.getByText('build complete')).toHaveClass('history-match')
    expect(screen.queryByText(/Search backward:/)).not.toBeInTheDocument()
    expect(progressRecord('search-copy')).toMatchObject({ attempts: 1, successes: 1, misses: 0 })
  })
})
