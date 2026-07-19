import { render, screen } from '@testing-library/react'
import { BlueprintDiagram } from './BlueprintDiagram'

it('renders the selected tmux window as part of the workspace state', () => {
  render(<BlueprintDiagram layout="windows" visual={{ activeWindow: 2 }} />)

  expect(screen.getByRole('img')).toHaveAccessibleName('multiple tmux windows, window 2 selected')
  expect(screen.getByText('work:2')).toBeInTheDocument()
  expect(screen.getByText('2:logs')).toHaveClass('selected')
  expect(screen.getByText('2:logs*')).toBeInTheDocument()
})

it('renders session chooser, window creation and rename, zoom, and pane-close states', () => {
  const { rerender } = render(<BlueprintDiagram layout="session-chooser" />)
  expect(screen.getByRole('img')).toHaveAccessibleName('interactive session chooser open')
  expect(screen.getByText('3 sessions')).toBeInTheDocument()

  rerender(<BlueprintDiagram layout="windows" visual={{ activeWindow: 1, windowCount: 2 }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('2 tmux windows, window 1 selected')
  expect(screen.queryByText('2:logs')).not.toBeInTheDocument()

  rerender(<BlueprintDiagram layout="windows" visual={{ activeWindow: 1, windowCount: 2, windowState: 'renaming' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('2 tmux windows, window 1 selected, rename prompt open')
  expect(screen.getByText(/rename-window:/)).toBeInTheDocument()

  rerender(<BlueprintDiagram layout="windows" visual={{ activeWindow: 2, windowState: 'direct-jump' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('multiple tmux windows, window 2 selected, direct index jump from window 0')
  expect(screen.getByText('DIRECT INDEX')).toBeInTheDocument()
  expect(screen.getByText('0 → 2')).toBeInTheDocument()

  rerender(<BlueprintDiagram layout="three-panes" visual={{ activePane: 1 }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('three panes, pane 1 focused')
  expect(screen.getByText('pane 3')).toBeInTheDocument()

  rerender(<BlueprintDiagram layout="three-panes" visual={{ activePane: 2, paneState: 'cycled' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('three panes, focus cycled from pane 1 to pane 2')
  expect(screen.getByText('→ NEXT →')).toBeInTheDocument()

  rerender(<BlueprintDiagram layout="single" visual={{ activePane: 2, paneState: 'zoomed' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('pane 2 zoomed to fill the window')
  expect(screen.getByText('ZOOMED')).toBeInTheDocument()

  rerender(<BlueprintDiagram layout="single" visual={{ activePane: 1, paneState: 'closed' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('pane 2 closed, pane 1 fills the window')
  expect(screen.getByText('PANE 2 CLOSED')).toBeInTheDocument()
})

it('renders terminal scrollback and its active search prompt', () => {
  const { rerender } = render(<BlueprintDiagram layout="copy" visual={{ copyState: 'history' }} />)

  expect(screen.getByRole('img')).toHaveAccessibleName('copy mode active, terminal history visible')
  expect(screen.getByText('build complete')).toBeInTheDocument()

  rerender(<BlueprintDiagram layout="copy" visual={{ copyState: 'search' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('copy mode active, terminal history search prompt open')
  expect(screen.getByText(/Search backward:/)).toBeInTheDocument()
})
