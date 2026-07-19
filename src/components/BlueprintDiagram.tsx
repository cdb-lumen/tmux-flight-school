import type { LayoutKind } from '../domain/types'

const label: Record<LayoutKind, string> = {
  single: 'one active pane', vertical: 'two panes split left and right', horizontal: 'two panes split top and bottom',
  'focus-left': 'left pane focused', 'focus-right': 'right pane focused', windows: 'multiple tmux windows', detached: 'detached session', copy: 'copy mode active',
}

export function BlueprintDiagram({ layout, size = 'small', active = false }: { layout: LayoutKind; size?: 'small' | 'large'; active?: boolean }) {
  const base = layout === 'focus-left' || layout === 'focus-right' ? 'vertical' : layout
  return (
    <div className={`blueprint blueprint--${size} ${active ? 'blueprint--active' : ''}`} role="img" aria-label={label[layout]} data-layout={layout}>
      <div className="terminal-bar"><span /><span /><span /><b>work:0</b></div>
      <div className={`pane-grid pane-grid--${base}`}>
        {base === 'detached' ? (
          <div className="detached-mark"><span>SESSION RUNNING</span><strong>client detached</strong></div>
        ) : base === 'windows' ? (
          <><div className="pane pane--focused"><span>$</span><small>1:editor*</small></div><div className="window-tabs"><i>0:shell</i><i className="selected">1:editor</i><i>2:logs</i></div></>
        ) : (
          Array.from({ length: base === 'vertical' || base === 'horizontal' ? 2 : 1 }, (_, index) => {
            const paneNumber = index + 1
            const focused = layout === 'focus-left' ? paneNumber === 1 : layout === 'focus-right' ? paneNumber === 2 : paneNumber === (base === 'single' ? 1 : 2)
            return <div className={`pane ${focused ? 'pane--focused' : ''}`} key={paneNumber}><span>$</span><small>pane {paneNumber}{focused ? ' / active' : ''}</small>{base === 'copy' && <em>[0/148]</em>}</div>
          })
        )}
      </div>
    </div>
  )
}
