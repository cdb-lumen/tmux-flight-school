import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'

describe('Play view game loop', () => {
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

  it('keeps capture through a miss, immediate retry, success, and Enter-to-next', async () => {
    const { target } = await enterDrill()
    expect(target).toHaveFocus()
    expect(target).toHaveAttribute('data-capturing', 'true')

    fireEvent.keyDown(target, { key: 'Tab' })
    expect(screen.queryByText(/miss recorded/i)).not.toBeInTheDocument()
    expect(localStorage.getItem('tmux-flight-school.progress')).toBeNull()
    fireEvent.blur(target)
    expect(screen.getByText(/capture ready/i)).toBeInTheDocument()
    fireEvent.focus(target)
    expect(screen.getByText('Listening for the tmux prefix.')).toBeInTheDocument()

    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: 'x' })
    expect(screen.getByText(/miss recorded/i)).toBeInTheDocument()
    expect(target).toHaveFocus()
    expect(target).toHaveAttribute('data-capturing', 'true')

    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    expect(screen.getByText(/prefix armed/i)).toBeInTheDocument()
    fireEvent.keyDown(target, { key: '%', shiftKey: true })
    expect(screen.getByText('Two side-by-side panes. New pane focused.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /next drill/i })).toBeInTheDocument()

    fireEvent.keyDown(target, { key: 'Escape' })
    expect(screen.getByText(/capture paused/i)).toBeInTheDocument()
    fireEvent.click(target)
    expect(target).toHaveAttribute('data-capturing', 'true')

    const splitRecord = JSON.parse(localStorage.getItem('tmux-flight-school.progress') ?? '{}').records['split-vertical']
    expect(splitRecord).toMatchObject({ attempts: 2, successes: 1, misses: 1 })

    fireEvent.keyDown(target, { key: 'Enter' })
    expect(screen.getByRole('heading', { name: /leave this session running/i })).toBeInTheDocument()
    expect(target).toHaveFocus()
    expect(target).toHaveAttribute('data-capturing', 'true')
    expect(screen.getByText('Listening for the tmux prefix.')).toBeInTheDocument()
  })

  it('shows the selected window changing after a direct window jump', async () => {
    const { target } = await enterDrill()
    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: '%', shiftKey: true })

    vi.mocked(Math.random).mockReturnValue(0.43333333333333335)
    fireEvent.keyDown(target, { key: 'Enter' })
    expect(screen.getByRole('heading', { name: 'Jump directly to window 2.' })).toBeInTheDocument()
    expect(screen.getByRole('img')).toHaveAccessibleName('multiple tmux windows, window 0 selected')

    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: '2' })

    expect(screen.getByText('Window 2 selected.')).toBeInTheDocument()
    expect(screen.getByRole('img')).toHaveAccessibleName('multiple tmux windows, window 2 selected, direct index jump from window 0')
    expect(screen.getByText('work:2')).toBeInTheDocument()
  })

  it('shows scrollback when copy mode opens and a prompt when history search starts', async () => {
    const { target } = await enterDrill()
    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: '%', shiftKey: true })

    vi.mocked(Math.random).mockReturnValue(0.9)
    fireEvent.keyDown(target, { key: 'Enter' })
    expect(screen.getByRole('heading', { name: /inspect terminal history/i })).toBeInTheDocument()

    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: '[' })
    expect(screen.getByText('Copy mode active. Scrollback is now navigable.')).toBeInTheDocument()
    expect(screen.getByRole('img')).toHaveAccessibleName('copy mode active, terminal history visible')
    expect(screen.getByText('build complete')).toBeInTheDocument()

    vi.mocked(Math.random).mockReturnValue(0.999)
    fireEvent.keyDown(target, { key: 'Enter' })
    expect(screen.getByRole('heading', { name: /start a backward search/i })).toBeInTheDocument()
    fireEvent.keyDown(target, { key: '/' })

    expect(screen.getByText('Search prompt opened.')).toBeInTheDocument()
    expect(screen.getByRole('img')).toHaveAccessibleName('copy mode active, terminal history search prompt open')
    expect(screen.getByText(/Search backward:/)).toBeInTheDocument()
  })

  it('closes an open key tip when advancing to a new drill', async () => {
    const { user, target } = await enterDrill()
    const keyTip = screen.getByRole('button', { name: 'Key tip' })
    await user.hover(keyTip)
    expect(screen.getByRole('tooltip')).toHaveTextContent(/C-b.*%/i)

    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: '%', shiftKey: true })
    expect(screen.getByLabelText('Global streak')).toHaveTextContent('0 global streak')
    fireEvent.keyDown(target, { key: 'Enter' })

    expect(screen.getByRole('heading', { name: /leave this session running/i })).toBeInTheDocument()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: 'd' })
    expect(screen.getByLabelText('Global streak')).toHaveTextContent('1 global streak')
  })

  it('supports pause/resume, a streak-breaking key tip, and explicit exit', async () => {
    const { user, target } = await enterDrill()

    expect(screen.queryByRole('button', { name: 'Mission tip' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Global streak')).toHaveTextContent('0 global streak')

    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: '%', shiftKey: true })
    expect(screen.getByLabelText('Global streak')).toHaveTextContent('1 global streak')
    await user.click(screen.getByRole('button', { name: /next drill/i }))

    fireEvent.keyDown(target, { key: 'Escape' })
    expect(screen.getByText(/capture paused/i)).toBeInTheDocument()
    expect(target).toHaveAttribute('data-capturing', 'false')
    await user.click(target)
    expect(target).toHaveAttribute('data-capturing', 'true')

    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    expect(screen.getByText(/prefix armed/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reset mission' }))
    expect(target).toHaveFocus()
    expect(screen.getByText('Listening for the tmux prefix.')).toBeInTheDocument()
    expect(screen.getByLabelText('Global streak')).toHaveTextContent('1 global streak')

    const keyTip = screen.getByRole('button', { name: 'Key tip' })
    fireEvent.focus(keyTip)
    expect(screen.getByRole('tooltip')).toHaveTextContent(/C-b.*d/i)
    expect(screen.getByLabelText('Global streak')).toHaveTextContent('0 global streak')
    fireEvent.keyDown(keyTip, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    expect(target).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Reset mission' }))
    expect(screen.getByLabelText('Global streak')).toHaveTextContent('0 global streak')

    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: 'd' })
    expect(screen.getByText('Detached. The session keeps running.')).toBeInTheDocument()
    expect(screen.getByLabelText('Global streak')).toHaveTextContent('0 global streak')
    expect(screen.getByRole('heading', { name: /leave this session running/i })).toBeInTheDocument()
    expect(target).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Exit drill' }))
    expect(screen.getByRole('button', { name: 'Enter drill mode' })).toBeInTheDocument()
    expect(screen.getByLabelText('Global streak')).toHaveTextContent(/global streak0/i)
    await user.click(screen.getByRole('button', { name: 'Enter drill mode' }))
    expect(screen.getByRole('heading', { name: /leave this session running/i })).toBeInTheDocument()
    expect(screen.getByText('Listening for the tmux prefix.')).toBeInTheDocument()
    const reenteredTarget = screen.getByRole('button', { name: 'Keyboard capture active' })
    expect(reenteredTarget).toHaveFocus()
  })
})
