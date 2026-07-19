import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../App'

describe('Play view', () => {
  beforeEach(() => localStorage.clear())

  it('captures a real tmux split sequence and records the result', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Play' }))

    expect(screen.getByRole('heading', { name: /split the active pane/i })).toBeInTheDocument()
    const target = screen.getByRole('button', { name: /start keyboard capture/i })
    await user.click(target)
    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    expect(screen.getByText(/prefix armed/i)).toBeInTheDocument()
    fireEvent.keyDown(target, { key: '%', shiftKey: true })

    expect(screen.getByText('Two side-by-side panes. New pane focused.')).toBeInTheDocument()
    expect(screen.getByLabelText(/simulated tmux workspace/i)).toHaveAttribute('data-panes', '2')
    const saved = JSON.parse(localStorage.getItem('tmux-flight-school.progress') ?? '{}')
    expect(saved.records['split-vertical'].successes).toBe(1)
  })

  it('reveals a hint and lets the learner retry a wrong sequence', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Play' }))
    await user.click(screen.getByRole('button', { name: /show me/i }))
    expect(screen.getByLabelText('Keys: C-b then %')).toBeInTheDocument()

    const target = screen.getByRole('button', { name: /start keyboard capture/i })
    await user.click(target)
    fireEvent.keyDown(target, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(target, { key: 'x' })
    expect(screen.getByText(/not this move/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(screen.queryByText(/not this move/i)).not.toBeInTheDocument()
  })
})
