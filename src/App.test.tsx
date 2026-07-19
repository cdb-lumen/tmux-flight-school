import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'

describe('application shell', () => {
  beforeEach(() => localStorage.clear())

  it('starts in the tmux reference workspace', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /tmux, understood/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /learn/i })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('16 guided drills')).toBeInTheDocument()
  })

  it('gives an active drill the whole shell and restores normal chrome on exit', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Play' }))
    await user.click(screen.getByRole('button', { name: 'Enter drill mode' }))

    expect(screen.getByTestId('app-shell')).toHaveAttribute('data-drill-active', 'true')
    expect(screen.queryByRole('heading', { name: /tmux, understood/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
    expect(screen.queryByRole('complementary', { name: 'Practice pulse' })).not.toBeInTheDocument()
    expect(screen.getByRole('banner', { name: 'Drill controls' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Exit drill' }))
    expect(screen.getByTestId('app-shell')).toHaveAttribute('data-drill-active', 'false')
    expect(screen.getByRole('button', { name: 'Enter drill mode' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Practice pulse' })).toBeInTheDocument()
  })
})
