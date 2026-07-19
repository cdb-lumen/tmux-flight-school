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

  it('supports click-to-next, Escape pause/resume, contextual tips, and explicit exit', async () => {
    const { user, target } = await enterDrill()

    await user.hover(screen.getByRole('button', { name: 'Mission tip' }))
    expect(screen.getByRole('tooltip')).toHaveTextContent('Two side-by-side panes')
    await user.unhover(screen.getByRole('button', { name: 'Mission tip' }))

    const keyTip = screen.getByRole('button', { name: 'Key tip' })
    fireEvent.focus(keyTip)
    expect(screen.getByRole('tooltip')).toHaveTextContent(/C-b.*%/i)
    fireEvent.keyDown(keyTip, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    expect(target).toHaveFocus()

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

    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: '%', shiftKey: true })
    await user.click(screen.getByRole('button', { name: /next drill/i }))
    expect(screen.getByRole('heading', { name: /leave this session running/i })).toBeInTheDocument()
    expect(target).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Exit drill' }))
    expect(screen.getByRole('button', { name: 'Enter drill mode' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Enter drill mode' }))
    expect(screen.getByRole('heading', { name: /leave this session running/i })).toBeInTheDocument()
    expect(screen.getByText('Listening for the tmux prefix.')).toBeInTheDocument()
    const reenteredTarget = screen.getByRole('button', { name: 'Keyboard capture active' })
    expect(reenteredTarget).toHaveFocus()
  })
})
