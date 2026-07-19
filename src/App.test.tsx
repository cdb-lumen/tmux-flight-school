import { render, screen } from '@testing-library/react'
import { App } from './App'

describe('application shell', () => {
  it('starts in the tmux reference workspace', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /tmux, understood/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /learn/i })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('16 guided drills')).toBeInTheDocument()
  })
})
