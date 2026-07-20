import { render, screen } from '@testing-library/react'
import { BlueprintDiagram } from './BlueprintDiagram'

const observableStates = [
  {
    name: 'shell prompt',
    layout: 'shell',
    visual: { shellState: 'prompt' },
    label: 'shell prompt ready',
    marker: '$ tmux',
  },
  {
    name: 'shell session created',
    layout: 'shell',
    visual: { shellState: 'session-created', sessionName: 'work' },
    label: 'shell session work created',
    marker: '$ tmux new -s work',
  },
  {
    name: 'shell session list',
    layout: 'shell',
    visual: { shellState: 'session-list', sessionName: 'work' },
    label: 'shell session list showing work with 2 windows',
    marker: 'work: 2 windows',
  },
  {
    name: 'shell detached session available',
    layout: 'shell',
    visual: { shellState: 'session-available', sessionName: 'work' },
    label: 'detached shell session work available',
    marker: 'work: 2 windows (detached)',
  },
  {
    name: 'prefix armed',
    layout: 'single',
    visual: { commandState: 'prefix-armed' },
    label: 'one active pane, tmux prefix armed',
    marker: 'PREFIX ARMED',
  },
  {
    name: 'key bindings overlay',
    layout: 'single',
    visual: { overlayState: 'keys' },
    label: 'one active pane, tmux key bindings overlay open',
    marker: 'KEY BINDINGS',
  },
  {
    name: 'tmux command prompt open',
    layout: 'single',
    visual: { commandState: 'prompt-open' },
    label: 'one active pane, tmux command prompt open',
    marker: ':',
  },
  {
    name: 'config reloaded',
    layout: 'single',
    visual: { commandState: 'config-reloaded' },
    label: 'one active pane, tmux configuration reloaded',
    marker: 'CONFIG RELOADED',
  },
  {
    name: 'tmux message history',
    layout: 'single',
    visual: { commandState: 'messages' },
    label: 'one active pane, tmux message history visible',
    marker: 'TMUX MESSAGES',
  },
  {
    name: 'session attached',
    layout: 'windows',
    visual: { windowCount: 2, activeWindow: 1, sessionName: 'work', sessionState: 'attached' },
    label: '2 tmux windows, window 1 selected, session work attached',
    marker: 'SESSION work / ATTACHED',
  },
  {
    name: 'session created and attached',
    layout: 'windows',
    visual: { windowCount: 1, activeWindow: 0, sessionName: 'work', sessionState: 'created' },
    label: '1 tmux window, window 0 selected, session work created and attached',
    marker: 'SESSION work / CREATED + ATTACHED',
  },
  {
    name: 'session renamed work to project',
    layout: 'windows',
    visual: { windowCount: 2, activeWindow: 1, sessionName: 'project', sessionState: 'renamed' },
    label: '2 tmux windows, window 1 selected, session renamed from work to project',
    marker: 'work → project',
  },
  {
    name: 'last window 2 to 0',
    layout: 'windows',
    visual: { windowCount: 3, activeWindow: 0, windowState: 'last' },
    label: '3 tmux windows, window 0 selected, last window changed from 2 to 0',
    marker: 'LAST 2 → 0',
  },
  {
    name: 'window chooser',
    layout: 'windows',
    visual: { windowCount: 3, activeWindow: 1, windowState: 'chooser' },
    label: '3 tmux windows, window 1 selected, window chooser open',
    marker: 'WINDOW TREE',
  },
  {
    name: 'window find prompt and result',
    layout: 'windows',
    visual: { windowCount: 3, activeWindow: 2, windowState: 'find' },
    label: '3 tmux windows, window 2 selected, window find prompt showing logs result',
    marker: 'FIND WINDOW',
  },
  {
    name: 'window closed',
    layout: 'windows',
    visual: { windowCount: 2, activeWindow: 1, windowState: 'closed' },
    label: '2 tmux windows, window 1 selected, window 2 closed',
    marker: 'WINDOW CLOSED',
  },
  {
    name: 'pane promoted to new window',
    layout: 'windows',
    visual: { windowCount: 2, activeWindow: 1, windowState: 'promoted-pane' },
    label: '2 tmux windows, window 1 selected, pane promoted to new window',
    marker: 'PANE → WINDOW',
  },
  {
    name: 'last pane',
    layout: 'three-panes',
    visual: { activePane: 1, paneState: 'last' },
    label: 'three panes, last pane changed from 2 to 3',
    marker: 'LAST PANE',
  },
  {
    name: 'numbered panes',
    layout: 'three-panes',
    visual: { activePane: 1, paneState: 'numbered' },
    label: 'three panes, pane numbers visible, pane 1 focused',
    marker: 'SELECT PANE',
  },
  {
    name: 'pane layout cycled',
    layout: 'three-panes',
    visual: { activePane: 1, paneState: 'layout-cycled' },
    label: 'three panes, tiled layout with panes 1 and 2 above pane 3',
    marker: 'LAYOUT: TILED',
  },
  {
    name: 'pane resized 50/50 to 65/35',
    layout: 'vertical',
    visual: { activePane: 1, paneState: 'resized', paneRatio: '65-35' },
    label: 'two panes resized from 50/50 to 65/35, pane 1 focused',
    marker: 'RESIZE → 65/35',
  },
  {
    name: 'copy selection highlighted',
    layout: 'copy',
    visual: { copyState: 'selection' },
    label: 'copy mode active, terminal selection highlighted',
    marker: 'SELECTED',
  },
  {
    name: 'buffer pasted',
    layout: 'single',
    visual: { copyState: 'pasted' },
    label: 'one active pane, tmux buffer pasted into terminal',
    marker: 'PASTED BUFFER',
  },
  {
    name: 'selection copied to buffer',
    layout: 'single',
    visual: { copyState: 'copied' },
    label: 'one active pane, selection copied to tmux buffer',
    marker: 'COPIED TO BUFFER',
  },
] as const

it.each(observableStates)('renders $name', ({ layout, visual, label, marker }) => {
  render(<BlueprintDiagram layout={layout} visual={visual} />)

  expect(screen.getByRole('img')).toHaveAccessibleName(label)
  expect(screen.getByText(marker)).toBeInTheDocument()
})

it('opens an empty tmux command prompt without fabricating command text', () => {
  render(<BlueprintDiagram layout="single" visual={{ commandState: 'prompt-open' }} />)

  expect(screen.getByRole('img')).toHaveAccessibleName('one active pane, tmux command prompt open')
  expect(screen.getByText(':')).toBeInTheDocument()
  expect(screen.queryByText(/new-window/i)).not.toBeInTheDocument()
})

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
  expect(screen.getByRole('img')).toHaveAccessibleName('3 tmux windows, window 1 selected, rename prompt open')
  expect(screen.getByText(/rename-window:/)).toBeInTheDocument()

  rerender(<BlueprintDiagram layout="windows" visual={{ activeWindow: 2, windowState: 'direct-jump' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('3 tmux windows, window 2 selected, direct index jump from window 0')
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

it('renders a completed backward search with the prompt closed', () => {
  render(<BlueprintDiagram layout="copy" visual={{ copyState: 'search-result' }} />)

  expect(screen.getByRole('img')).toHaveAccessibleName('copy mode active, backward search matched build in terminal history')
  expect(screen.getByText('build complete')).toHaveClass('history-match')
  expect(screen.getByText('working tree clean').closest('mark')).toBeNull()
  expect(screen.queryByText(/Search backward:/)).not.toBeInTheDocument()
})

it('renders pasted text at a normal terminal prompt outside copy mode', () => {
  render(<BlueprintDiagram layout="single" visual={{ copyState: 'pasted' }} />)

  expect(screen.getByRole('img')).toHaveAccessibleName('one active pane, tmux buffer pasted into terminal')
  expect(screen.getByText('$ deploy complete')).toBeInTheDocument()
  expect(screen.getByText('PASTED BUFFER')).toBeInTheDocument()
  expect(screen.queryByText('copy mode / [0/148]')).not.toBeInTheDocument()
})

it('renders copy completion in a normal terminal outside copy mode', () => {
  render(<BlueprintDiagram layout="single" visual={{ copyState: 'copied' }} />)

  expect(screen.getByRole('img')).toHaveAccessibleName('one active pane, selection copied to tmux buffer')
  expect(screen.getByText('COPIED TO BUFFER')).toBeInTheDocument()
  expect(screen.queryByText('copy mode / [0/148]')).not.toBeInTheDocument()
})

it('ignores pane state when rendering a window workspace', () => {
  render(<BlueprintDiagram layout="windows" visual={{ windowCount: 2, activeWindow: 1, paneState: 'zoomed' }} />)

  expect(screen.getByRole('img')).toHaveAccessibleName('2 tmux windows, window 1 selected')
  expect(screen.getByText('1:editor*')).toBeInTheDocument()
  expect(screen.queryByText('ZOOMED')).not.toBeInTheDocument()
})

it('includes a visible command state in a three-pane accessible label', () => {
  render(<BlueprintDiagram layout="three-panes" visual={{ activePane: 1, commandState: 'messages' }} />)

  expect(screen.getByRole('img')).toHaveAccessibleName('three panes, pane 1 focused, tmux message history visible')
  expect(screen.getByText('TMUX MESSAGES')).toBeInTheDocument()
})

it('gives a session operation precedence over a window operation', () => {
  render(<BlueprintDiagram
    layout="windows"
    visual={{ windowCount: 2, activeWindow: 1, windowState: 'closed', sessionState: 'attached', sessionName: 'work' }}
  />)

  expect(screen.getByRole('img')).toHaveAccessibleName('2 tmux windows, window 1 selected, session work attached')
  expect(screen.getByText('SESSION work / ATTACHED')).toBeInTheDocument()
  expect(screen.queryByText('WINDOW CLOSED')).not.toBeInTheDocument()
})

it('clamps the selected window to the visible workspace', () => {
  render(<BlueprintDiagram layout="windows" visual={{ windowCount: 1, activeWindow: 2 }} />)

  expect(screen.getByRole('img')).toHaveAccessibleName('1 tmux window, window 0 selected')
  expect(screen.getByText('work:0')).toBeInTheDocument()
  expect(screen.getByText('0:shell')).toHaveClass('selected')
  expect(screen.getByText('0:shell*')).toBeInTheDocument()
  expect(screen.queryByText('work:2')).not.toBeInTheDocument()
})

it('normalizes a completed pane resize to 65/35 throughout the diagram', () => {
  const { container } = render(
    <BlueprintDiagram layout="vertical" visual={{ activePane: 1, paneState: 'resized', paneRatio: '50-50' }} />,
  )

  expect(screen.getByRole('img')).toHaveAccessibleName('two panes resized from 50/50 to 65/35, pane 1 focused')
  expect(screen.getByText('RESIZE → 65/35')).toBeInTheDocument()
  expect(container.querySelector('.pane-grid')).toHaveClass('pane-grid--resized')
})

const paneOperationMarkers = /ZOOMED|PANE 2 CLOSED|LAST PANE|SELECT PANE|LAYOUT: TILED|RESIZE → 65\/35/

it.each([
  ['focus-left', 3, 1, 'left pane focused'],
  ['focus-right', 1, 2, 'right pane focused'],
] as const)('forces %s to its semantic focused pane and drops pane operations', (layout, inputPane, expectedPane, label) => {
  const { container } = render(
    <BlueprintDiagram layout={layout} visual={{ activePane: inputPane, paneState: 'zoomed' }} />,
  )

  expect(screen.getByRole('img')).toHaveAccessibleName(label)
  expect(container.querySelector('.pane--focused small')).toHaveTextContent(`pane ${expectedPane} / active`)
  expect(screen.queryByText(paneOperationMarkers)).not.toBeInTheDocument()
})

it('normalizes single-pane topology while preserving a zoomed pane source index', () => {
  const { container, rerender } = render(<BlueprintDiagram layout="single" visual={{ activePane: 3 }} />)

  expect(screen.getByRole('img')).toHaveAccessibleName('one active pane')
  expect(container.querySelector('.pane--focused small')).toHaveTextContent('pane 1 / active')

  rerender(<BlueprintDiagram layout="single" visual={{ paneState: 'zoomed' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('pane 2 zoomed to fill the window')
  expect(container.querySelector('.pane--focused small')).toHaveTextContent('pane 2 / active')
  expect(screen.getByText('ZOOMED')).toBeInTheDocument()

  rerender(<BlueprintDiagram layout="single" visual={{ activePane: 3, paneState: 'zoomed' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('pane 3 zoomed to fill the window')
  expect(container.querySelector('.pane--focused small')).toHaveTextContent('pane 3 / active')

  rerender(<BlueprintDiagram layout="single" visual={{ activePane: 3, paneState: 'closed' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('pane 2 closed, pane 1 fills the window')
  expect(container.querySelector('.pane--focused small')).toHaveTextContent('pane 1 / active')
  expect(screen.getByText('PANE 2 CLOSED')).toBeInTheDocument()

  rerender(<BlueprintDiagram layout="single" visual={{ activePane: 3, paneState: 'numbered' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('one active pane')
  expect(container.querySelector('.pane--focused small')).toHaveTextContent('pane 1 / active')
  expect(screen.queryByText(paneOperationMarkers)).not.toBeInTheDocument()
})

it('clamps two-pane layouts and only permits resize outcomes on vertical splits', () => {
  const { container, rerender } = render(
    <BlueprintDiagram layout="vertical" visual={{ activePane: 3, paneState: 'resized', paneRatio: '50-50' }} />,
  )

  expect(screen.getByRole('img')).toHaveAccessibleName('two panes resized from 50/50 to 65/35, pane 2 focused')
  expect(container.querySelector('.pane--focused small')).toHaveTextContent('pane 2 / active')
  expect(screen.getByText('RESIZE → 65/35')).toBeInTheDocument()
  expect(container.querySelector('.pane-grid')).toHaveClass('pane-grid--resized')

  rerender(<BlueprintDiagram layout="vertical" visual={{ activePane: 3, paneState: 'zoomed' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('two panes split left and right')
  expect(container.querySelector('.pane--focused small')).toHaveTextContent('pane 2 / active')
  expect(screen.queryByText(paneOperationMarkers)).not.toBeInTheDocument()

  rerender(<BlueprintDiagram layout="horizontal" visual={{ activePane: 3, paneState: 'resized' }} />)
  expect(screen.getByRole('img')).toHaveAccessibleName('two panes split top and bottom')
  expect(container.querySelector('.pane--focused small')).toHaveTextContent('pane 2 / active')
  expect(screen.queryByText(paneOperationMarkers)).not.toBeInTheDocument()
  expect(container.querySelector('.pane-grid')).not.toHaveClass('pane-grid--resized')
})

it.each([
  ['cycled', 3, 2, 'three panes, focus cycled from pane 1 to pane 2', '→ NEXT →'],
  ['last', 1, 3, 'three panes, last pane changed from 2 to 3', 'LAST PANE'],
  ['numbered', 3, 1, 'three panes, pane numbers visible, pane 1 focused', 'SELECT PANE'],
  ['layout-cycled', 3, 1, 'three panes, tiled layout with panes 1 and 2 above pane 3', 'LAYOUT: TILED'],
] as const)('canonicalizes the three-pane %s outcome', (paneState, inputPane, expectedPane, label, marker) => {
  const { container } = render(<BlueprintDiagram layout="three-panes" visual={{ paneState, activePane: inputPane }} />)

  expect(screen.getByRole('img')).toHaveAccessibleName(label)
  expect(container.querySelector('.pane--focused small')).toHaveTextContent(`pane ${expectedPane} / active`)
  expect(screen.getByText(marker)).toBeInTheDocument()
})

it('clamps a plain three-pane selection and drops an incompatible resize outcome', () => {
  const { container } = render(
    <BlueprintDiagram layout="three-panes" visual={{ activePane: 3, paneState: 'resized' }} />,
  )

  expect(screen.getByRole('img')).toHaveAccessibleName('three panes, pane 3 focused')
  expect(container.querySelector('.pane--focused small')).toHaveTextContent('pane 3 / active')
  expect(screen.queryByText(paneOperationMarkers)).not.toBeInTheDocument()
})

it.each([
  ['direct-jump', '3 tmux windows, window 2 selected, direct index jump from window 0', 'DIRECT INDEX', 'work:2'],
  ['last', '3 tmux windows, window 0 selected, last window changed from 2 to 0', 'LAST 2 → 0', 'work:0'],
  ['closed', '2 tmux windows, window 1 selected, window 2 closed', 'WINDOW CLOSED', 'work:1'],
  ['promoted-pane', '2 tmux windows, window 1 selected, pane promoted to new window', 'PANE → WINDOW', 'work:1'],
  ['chooser', '3 tmux windows, window 1 selected, window chooser open', 'WINDOW TREE', 'work:1'],
  ['find', '3 tmux windows, window 2 selected, window find prompt showing logs result', 'FIND WINDOW', 'work:2'],
  ['renaming', '3 tmux windows, window 1 selected, rename prompt open', /rename-window:/, 'work:1'],
] as const)('canonicalizes conflicting %s window metadata', (windowState, label, marker, title) => {
  render(
    <BlueprintDiagram
      layout="windows"
      visual={{ windowState, windowCount: 1, activeWindow: 0, sessionName: 'project' }}
    />,
  )

  expect(screen.getByRole('img')).toHaveAccessibleName(label)
  expect(screen.getByText(title)).toBeInTheDocument()
  expect(screen.getByText(marker)).toBeInTheDocument()
  const activeWindow = Number(title.slice(-1))
  expect(screen.getByText(`${activeWindow}:${['shell', 'editor', 'logs'][activeWindow]}`)).toHaveClass('selected')
  if (windowState === 'closed' || windowState === 'promoted-pane') expect(screen.queryByText('2:logs')).not.toBeInTheDocument()
  else expect(screen.getByText('2:logs')).toBeInTheDocument()
})

it.each([
  ['created', '1 tmux window, window 0 selected, session work created and attached', 'SESSION work / CREATED + ATTACHED', 'work:0'],
  ['attached', '2 tmux windows, window 1 selected, session work attached', 'SESSION work / ATTACHED', 'work:1'],
  ['renamed', '2 tmux windows, window 1 selected, session renamed from work to project', 'work → project', 'project:1'],
] as const)('gives the canonical %s session outcome precedence over conflicting metadata', (sessionState, label, marker, title) => {
  render(
    <BlueprintDiagram
      layout="windows"
      visual={{ sessionState, windowState: 'closed', windowCount: 3, activeWindow: 2, sessionName: sessionState === 'renamed' ? 'work' : 'project' }}
    />,
  )

  expect(screen.getByRole('img')).toHaveAccessibleName(label)
  expect(screen.getByText(title)).toBeInTheDocument()
  expect(screen.getByText(marker)).toBeInTheDocument()
  expect(screen.queryByText('WINDOW CLOSED')).not.toBeInTheDocument()
  if (sessionState === 'created') {
    expect(screen.getByText('0:shell')).toHaveClass('selected')
    expect(screen.queryByText('1:editor')).not.toBeInTheDocument()
  } else expect(screen.getByText('1:editor')).toHaveClass('selected')
})
