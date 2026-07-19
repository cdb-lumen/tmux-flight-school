import type { LayoutKind, ScenarioVisual } from '../domain/types'

const label: Record<LayoutKind, string> = {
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

function accessibleLabel(layout: LayoutKind, visual: ScenarioVisual) {
  if (layout === 'session-chooser') return label['session-chooser']
  if (layout === 'three-panes') return visual.paneState === 'cycled'
    ? `three panes, focus cycled from pane 1 to pane ${visual.activePane ?? 2}`
    : `three panes, pane ${visual.activePane ?? 1} focused`
  if (visual.paneState === 'zoomed') return `pane ${visual.activePane ?? 2} zoomed to fill the window`
  if (visual.paneState === 'closed') return 'pane 2 closed, pane 1 fills the window'
  if (layout === 'windows') {
    const count = visual.windowCount ? `${visual.windowCount} tmux windows` : label.windows
    const state = visual.windowState === 'renaming'
      ? ', rename prompt open'
      : visual.windowState === 'direct-jump'
        ? ', direct index jump from window 0'
        : ''
    return `${count}, window ${visual.activeWindow ?? 1} selected${state}`
  }
  if (layout === 'copy') return visual.copyState === 'search'
    ? 'copy mode active, terminal history search prompt open'
    : 'copy mode active, terminal history visible'
  return label[layout]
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

function HistoryWorkspace({ searching }: { searching: boolean }) {
  return (
    <div className="pane pane--focused pane--history">
      <div className="history-lines">
        <span>$ npm test</span>
        <span>16 tests passed</span>
        <span>$ npm run build</span>
        <strong>build complete</strong>
        <span>$ git status --short</span>
        <mark>working tree clean</mark>
      </div>
      {searching && <div className="copy-search"><span>Search backward:</span><b>build_</b></div>}
      <small>copy mode / [0/148]</small>
    </div>
  )
}

interface BlueprintDiagramProps {
  layout: LayoutKind
  size?: 'small' | 'large'
  active?: boolean
  visual?: ScenarioVisual
}

export function BlueprintDiagram({ layout, size = 'small', active = false, visual = {} }: BlueprintDiagramProps) {
  const base = layout === 'focus-left' || layout === 'focus-right' ? 'vertical' : layout
  const activeWindow = visual.activeWindow ?? 1
  const title = base === 'windows' ? `work:${activeWindow}` : base === 'session-chooser' ? 'choose-tree' : 'work:0'
  return (
    <div className={`blueprint blueprint--${size} ${active ? 'blueprint--active' : ''}`} role="img" aria-label={accessibleLabel(layout, visual)} data-layout={layout}>
      <div className="terminal-bar"><span /><span /><span /><b>{title}</b></div>
      <div className={`pane-grid pane-grid--${base}`}>
        {base === 'detached' ? (
          <div className="detached-mark"><span>SESSION RUNNING</span><strong>client detached</strong></div>
        ) : base === 'session-chooser' ? (
          <SessionChooser />
        ) : base === 'windows' ? (
          <WindowWorkspace visual={visual} />
        ) : base === 'copy' ? (
          <HistoryWorkspace searching={visual.copyState === 'search'} />
        ) : (
          Array.from({ length: base === 'three-panes' ? 3 : base === 'vertical' || base === 'horizontal' ? 2 : 1 }, (_, index) => {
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
                <span>$</span>
                <small>pane {paneNumber}{focused ? ' / active' : ''}</small>
                {visual.paneState === 'zoomed' && <div className="pane-state pane-state--zoom"><strong>ZOOMED</strong><span>pane {paneNumber} fills window</span></div>}
                {visual.paneState === 'closed' && <div className="pane-state pane-state--closed"><strong>PANE 2 CLOSED</strong><span>pane 1 expanded</span></div>}
                {visual.paneState === 'cycled' && focused && <div className="pane-cycle"><span>1</span><b>→ NEXT →</b><span>{paneNumber}</span></div>}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
