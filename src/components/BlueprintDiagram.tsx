import type { LayoutKind, ScenarioVisual } from '../domain/types'

const label: Record<LayoutKind, string> = {
  shell: 'shell prompt ready',
  single: 'one active pane',
  vertical: 'two panes split left and right',
  horizontal: 'two panes split top and bottom',
  'three-panes': 'three panes',
  'focus-left': 'left pane focused',
  'focus-right': 'right pane focused',
  windows: 'multiple tmux windows',
  'session-chooser': 'interactive session chooser open',
  detached: 'detached session',
  copy: 'copy mode active',
}

const windows = [
  { index: 0, name: 'shell' },
  { index: 1, name: 'editor' },
  { index: 2, name: 'logs' },
] as const

function resolveVisual(layout: LayoutKind, visual: ScenarioVisual): ScenarioVisual {
  if (layout === 'shell') {
    return { shellState: visual.shellState, sessionName: visual.sessionName }
  }

  if (layout === 'windows') {
    if (visual.sessionState) {
      const outcomes: Record<NonNullable<ScenarioVisual['sessionState']>, Pick<ScenarioVisual, 'windowCount' | 'activeWindow' | 'sessionName'>> = {
        created: { windowCount: 1, activeWindow: 0, sessionName: 'work' },
        attached: { windowCount: 2, activeWindow: 1, sessionName: 'work' },
        renamed: { windowCount: 2, activeWindow: 1, sessionName: 'project' },
      }
      return { ...outcomes[visual.sessionState], sessionState: visual.sessionState }
    }

    if (visual.windowState) {
      const outcomes: Record<NonNullable<ScenarioVisual['windowState']>, Pick<ScenarioVisual, 'windowCount' | 'activeWindow'>> = {
        'direct-jump': { windowCount: 3, activeWindow: 2 },
        last: { windowCount: 3, activeWindow: 0 },
        closed: { windowCount: 2, activeWindow: 1 },
        'promoted-pane': { windowCount: 2, activeWindow: 1 },
        chooser: { windowCount: 3, activeWindow: 1 },
        find: { windowCount: 3, activeWindow: 2 },
        renaming: { windowCount: 3, activeWindow: 1 },
      }
      return { ...outcomes[visual.windowState], windowState: visual.windowState }
    }

    const windowCount = visual.windowCount ?? windows.length
    const activeWindow = Math.min(Math.max(visual.activeWindow ?? 1, 0), windowCount - 1) as NonNullable<ScenarioVisual['activeWindow']>
    return { activeWindow, windowCount: visual.windowCount, sessionName: visual.sessionName }
  }

  if (layout === 'copy') return { copyState: visual.copyState }

  if (layout === 'session-chooser' || layout === 'detached') return {}

  const shared = {
    commandState: visual.commandState,
    overlayState: visual.overlayState,
    copyState: layout === 'single' && (visual.copyState === 'pasted' || visual.copyState === 'copied')
      ? visual.copyState
      : undefined,
  }
  const clampPane = (maximum: 1 | 2 | 3, fallback: 1 | 2) => Math.min(
    Math.max(visual.activePane ?? fallback, 1),
    maximum,
  ) as NonNullable<ScenarioVisual['activePane']>

  if (layout === 'focus-left') return { ...shared, activePane: 1 }
  if (layout === 'focus-right') return { ...shared, activePane: 2 }

  if (layout === 'single') {
    if (visual.paneState === 'zoomed') {
      return { ...shared, paneState: 'zoomed', activePane: clampPane(3, 2) }
    }
    if (visual.paneState === 'closed') {
      return { ...shared, paneState: 'closed', activePane: 1 }
    }
    return { ...shared, activePane: 1 }
  }

  if (layout === 'vertical') {
    const paneState = visual.paneState === 'resized' ? 'resized' : undefined
    return {
      ...shared,
      activePane: clampPane(2, paneState ? 1 : 2),
      paneState,
      paneRatio: paneState ? '65-35' : undefined,
    }
  }

  if (layout === 'horizontal') return { ...shared, activePane: clampPane(2, 2) }

  const paneState = visual.paneState === 'cycled'
    || visual.paneState === 'last'
    || visual.paneState === 'numbered'
    || visual.paneState === 'layout-cycled'
    ? visual.paneState
    : undefined
  const activePane = paneState === 'cycled'
    ? 2
    : paneState === 'last'
      ? 3
      : paneState === 'numbered' || paneState === 'layout-cycled'
        ? 1
        : clampPane(3, 1)
  return { ...shared, activePane, paneState }
}

function accessibleLabel(layout: LayoutKind, visual: ScenarioVisual) {
  if (layout === 'shell') {
    const sessionName = visual.sessionName ?? 'work'
    if (visual.shellState === 'session-created') return `shell session ${sessionName} created`
    if (visual.shellState === 'session-list') return `shell session list showing ${sessionName} with 2 windows`
    if (visual.shellState === 'session-available') return `detached shell session ${sessionName} available`
    return label.shell
  }
  if (layout === 'session-chooser') return label['session-chooser']
  if (layout === 'windows') {
    const count = visual.windowCount
      ? `${visual.windowCount} tmux ${visual.windowCount === 1 ? 'window' : 'windows'}`
      : label.windows
    let state = ''
    if (visual.windowState === 'renaming') state = ', rename prompt open'
    if (visual.windowState === 'direct-jump') state = ', direct index jump from window 0'
    if (visual.windowState === 'last') state = ', last window changed from 2 to 0'
    if (visual.windowState === 'chooser') state = ', window chooser open'
    if (visual.windowState === 'find') state = ', window find prompt showing logs result'
    if (visual.windowState === 'closed') state = ', window 2 closed'
    if (visual.windowState === 'promoted-pane') state = ', pane promoted to new window'
    if (visual.sessionState === 'attached') state = `, session ${visual.sessionName ?? 'work'} attached`
    if (visual.sessionState === 'created') state = `, session ${visual.sessionName ?? 'work'} created and attached`
    if (visual.sessionState === 'renamed') state = ', session renamed from work to project'
    return `${count}, window ${visual.activeWindow ?? 1} selected${state}`
  }
  if (layout === 'copy') {
    if (visual.copyState === 'search') return 'copy mode active, terminal history search prompt open'
    if (visual.copyState === 'search-result') return 'copy mode active, backward search matched build in terminal history'
    if (visual.copyState === 'selection') return 'copy mode active, terminal selection highlighted'
    return 'copy mode active, terminal history visible'
  }

  let state = label[layout]
  if (visual.paneState === 'zoomed') state = `pane ${visual.activePane ?? 2} zoomed to fill the window`
  else if (visual.paneState === 'closed') state = 'pane 2 closed, pane 1 fills the window'
  else if (visual.paneState === 'last') state += `, last pane changed from 2 to ${visual.activePane ?? 3}`
  else if (visual.paneState === 'numbered') state = `three panes, pane numbers visible, pane ${visual.activePane ?? 1} focused`
  else if (visual.paneState === 'layout-cycled') state = 'three panes, tiled layout with panes 1 and 2 above pane 3'
  else if (visual.paneState === 'resized') state = `two panes resized from 50/50 to 65/35, pane ${visual.activePane ?? 1} focused`
  else if (layout === 'three-panes') state = visual.paneState === 'cycled'
    ? `three panes, focus cycled from pane 1 to pane ${visual.activePane ?? 2}`
    : `three panes, pane ${visual.activePane ?? 1} focused`

  if (visual.copyState === 'pasted') state += ', tmux buffer pasted into terminal'
  if (visual.copyState === 'copied') state += ', selection copied to tmux buffer'

  if (visual.commandState === 'prefix-armed') state += ', tmux prefix armed'
  if (visual.commandState === 'prompt-open') state += ', tmux command prompt open'
  if (visual.commandState === 'config-reloaded') state += ', tmux configuration reloaded'
  if (visual.commandState === 'messages') state += ', tmux message history visible'
  if (visual.overlayState === 'keys') state += ', tmux key bindings overlay open'
  return state
}

function OperationMarker({ children, tone = 'accent' }: { children: React.ReactNode; tone?: 'accent' | 'notice' }) {
  return <div className={`operation-marker operation-marker--${tone}`}>{children}</div>
}

function ShellTranscript({ visual }: { visual: ScenarioVisual }) {
  const state = visual.shellState ?? 'prompt'
  const sessionName = visual.sessionName ?? 'work'
  return (
    <div className="shell-transcript">
      <span>flight@cockpit:~$</span>
      {state === 'prompt' && <strong>$ tmux</strong>}
      {state === 'session-created' && (
        <>
          <strong>$ tmux new -s {sessionName}</strong>
          <small>[{sessionName}] 0:shell*</small>
        </>
      )}
      {state === 'session-list' && (
        <>
          <strong>$ tmux list-sessions</strong>
          <small>{sessionName}: 2 windows</small>
        </>
      )}
      {state === 'session-available' && (
        <>
          <strong>$ tmux detach-client</strong>
          <small>{sessionName}: 2 windows (detached)</small>
        </>
      )}
      <i>ready</i>
    </div>
  )
}

function CommandStatus({ state }: { state: NonNullable<ScenarioVisual['commandState']> }) {
  if (state === 'prompt-open') {
    return <div className="command-status command-status--prompt"><span>:</span><strong aria-label="empty command input">&nbsp;</strong></div>
  }
  if (state === 'messages') {
    return (
      <div className="command-status command-status--messages">
        <strong>TMUX MESSAGES</strong>
        <span>window 1 renamed</span>
        <span>config file sourced</span>
      </div>
    )
  }
  return (
    <div className="command-status">
      <strong>{state === 'prefix-armed' ? 'PREFIX ARMED' : 'CONFIG RELOADED'}</strong>
      <span>{state === 'prefix-armed' ? 'C-b · awaiting key' : '~/.tmux.conf sourced'}</span>
    </div>
  )
}

function WorkspaceOverlay({ kind }: { kind: 'keys' | 'chooser' | 'find' }) {
  if (kind === 'keys') {
    return (
      <div className="workspace-overlay">
        <strong>KEY BINDINGS</strong>
        <span>c · new window</span>
        <span>% · split right</span>
        <span>[ · copy mode</span>
      </div>
    )
  }
  if (kind === 'find') {
    return (
      <div className="workspace-overlay workspace-overlay--find">
        <strong>FIND WINDOW</strong>
        <span>find-window: logs_</span>
        <b>2:logs · match</b>
      </div>
    )
  }
  return (
    <div className="workspace-overlay workspace-overlay--tree">
      <strong>WINDOW TREE</strong>
      <span>work</span>
      <b>├─ 1:editor*</b>
      <span>└─ 2:logs</span>
    </div>
  )
}

function WindowWorkspace({ visual }: { visual: ScenarioVisual }) {
  const visibleWindows = windows.slice(0, visual.windowCount ?? windows.length)
  const selected = visibleWindows.find((window) => window.index === (visual.activeWindow ?? 1)) ?? visibleWindows[0]
  return (
    <>
      <div className="pane pane--focused"><span>$</span><small>{selected.index}:{selected.name}*</small></div>
      <div className="window-tabs">
        {visibleWindows.map((window) => <i className={window.index === selected.index ? 'selected' : undefined} key={window.index}>{window.index}:{window.name}</i>)}
      </div>
      {visual.windowState === 'renaming' && <div className="window-rename"><span>rename-window:</span><b>editor_</b></div>}
      {visual.windowState === 'direct-jump' && <div className="window-jump"><span>DIRECT INDEX</span><b>0 → 2</b></div>}
      {visual.windowState === 'last' && <OperationMarker>LAST 2 → 0</OperationMarker>}
      {visual.windowState === 'closed' && <OperationMarker tone="notice">WINDOW CLOSED</OperationMarker>}
      {visual.windowState === 'promoted-pane' && <OperationMarker>PANE → WINDOW</OperationMarker>}
      {visual.windowState === 'chooser' && <WorkspaceOverlay kind="chooser" />}
      {visual.windowState === 'find' && <WorkspaceOverlay kind="find" />}
      {visual.sessionState === 'attached' && <OperationMarker>SESSION {visual.sessionName ?? 'work'} / ATTACHED</OperationMarker>}
      {visual.sessionState === 'created' && <OperationMarker>SESSION {visual.sessionName ?? 'work'} / CREATED + ATTACHED</OperationMarker>}
      {visual.sessionState === 'renamed' && <OperationMarker><span>SESSION RENAMED</span><strong>work → project</strong></OperationMarker>}
    </>
  )
}

function SessionChooser() {
  return (
    <div className="session-chooser">
      <div className="session-chooser__head"><span>SELECT SESSION</span><b>3 sessions</b></div>
      <div className="session-row session-row--selected"><strong>work</strong><span>2 windows / attached</span></div>
      <div className="session-row"><strong>api</strong><span>1 window</span></div>
      <div className="session-row"><strong>ops</strong><span>3 windows</span></div>
      <div className="session-chooser__foot">↑↓ navigate · Enter switch</div>
    </div>
  )
}

function HistoryWorkspace({ copyState }: { copyState: ScenarioVisual['copyState'] }) {
  return (
    <div className="pane pane--focused pane--history">
      <div className="history-lines">
        <span>$ npm test</span>
        <span>16 tests passed</span>
        <span>$ npm run build</span>
        <strong className={copyState === 'search-result' ? 'history-match' : undefined}>build complete</strong>
        <span>$ git status --short</span>
        {copyState === 'selection'
          ? <mark className="terminal-selection">working tree clean</mark>
          : <span>working tree clean</span>}
      </div>
      {copyState === 'search' && <div className="copy-search"><span>Search backward:</span><b>build_</b></div>}
      {copyState === 'selection' && <OperationMarker>SELECTED</OperationMarker>}
      <small>copy mode / [0/148]</small>
    </div>
  )
}

function TerminalBufferResult({ state }: { state: 'pasted' | 'copied' }) {
  return (
    <div className="terminal-buffer-result">
      <span className="terminal-buffer-result__line">{state === 'pasted' ? '$ deploy complete' : '$'}</span>
      <OperationMarker>{state === 'pasted' ? 'PASTED BUFFER' : 'COPIED TO BUFFER'}</OperationMarker>
    </div>
  )
}

interface BlueprintDiagramProps {
  layout: LayoutKind
  size?: 'small' | 'large'
  active?: boolean
  visual?: ScenarioVisual
}

export function BlueprintDiagram({ layout, size = 'small', active = false, visual: inputVisual = {} }: BlueprintDiagramProps) {
  const visual = resolveVisual(layout, inputVisual)
  const base = layout === 'focus-left' || layout === 'focus-right' ? 'vertical' : layout
  const activeWindow = visual.activeWindow ?? 1
  const sessionName = visual.sessionName ?? 'work'
  const title = base === 'windows' ? `${sessionName}:${activeWindow}` : base === 'session-chooser' ? 'choose-tree' : base === 'shell' ? 'shell' : 'work:0'
  const paneGridClass = [
    'pane-grid',
    `pane-grid--${base}`,
    visual.paneState === 'resized' && visual.paneRatio === '65-35' ? 'pane-grid--resized' : '',
    visual.paneState === 'layout-cycled' ? 'pane-grid--layout-cycled' : '',
  ].filter(Boolean).join(' ')

  return (
    <div className={`blueprint blueprint--${size} ${active ? 'blueprint--active' : ''}`} role="img" aria-label={accessibleLabel(layout, visual)} data-layout={layout}>
      <div className="terminal-bar"><span /><span /><span /><b>{title}</b></div>
      <div className={paneGridClass}>
        {base === 'shell' ? (
          <ShellTranscript visual={visual} />
        ) : base === 'detached' ? (
          <div className="detached-mark"><span>SESSION RUNNING</span><strong>client detached</strong></div>
        ) : base === 'session-chooser' ? (
          <SessionChooser />
        ) : base === 'windows' ? (
          <WindowWorkspace visual={visual} />
        ) : base === 'copy' ? (
          <HistoryWorkspace copyState={visual.copyState} />
        ) : (
          <>
            {Array.from({ length: base === 'three-panes' ? 3 : base === 'vertical' || base === 'horizontal' ? 2 : 1 }, (_, index) => {
              const paneNumber = base === 'single' ? (visual.activePane ?? 1) : index + 1
              const focused = visual.activePane
                ? paneNumber === visual.activePane
                : layout === 'focus-left'
                  ? paneNumber === 1
                  : layout === 'focus-right'
                    ? paneNumber === 2
                    : paneNumber === (base === 'single' ? 1 : 2)
              return (
                <div className={`pane ${focused ? 'pane--focused' : ''}`} key={paneNumber}>
                  {base === 'single' && (visual.copyState === 'pasted' || visual.copyState === 'copied')
                    ? <TerminalBufferResult state={visual.copyState} />
                    : <span>$</span>}
                  <small>pane {paneNumber}{focused ? ' / active' : ''}</small>
                  {visual.paneState === 'numbered' && <b className="pane-number">{paneNumber}</b>}
                  {visual.paneState === 'zoomed' && <div className="pane-state pane-state--zoom"><strong>ZOOMED</strong><span>pane {paneNumber} fills window</span></div>}
                  {visual.paneState === 'closed' && <div className="pane-state pane-state--closed"><strong>PANE 2 CLOSED</strong><span>pane 1 expanded</span></div>}
                  {visual.paneState === 'cycled' && focused && <div className="pane-cycle"><span>1</span><b>→ NEXT →</b><span>{paneNumber}</span></div>}
                </div>
              )
            })}
            {visual.paneState === 'last' && <OperationMarker>LAST PANE</OperationMarker>}
            {visual.paneState === 'numbered' && <OperationMarker>SELECT PANE</OperationMarker>}
            {visual.paneState === 'layout-cycled' && <OperationMarker>LAYOUT: TILED</OperationMarker>}
            {visual.paneState === 'resized' && <OperationMarker>RESIZE → 65/35</OperationMarker>}
            {visual.commandState && <CommandStatus state={visual.commandState} />}
            {visual.overlayState === 'keys' && <WorkspaceOverlay kind="keys" />}
          </>
        )}
      </div>
    </div>
  )
}
