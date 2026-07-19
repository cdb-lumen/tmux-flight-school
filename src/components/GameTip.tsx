import { type PropsWithChildren, useId, useRef, useState } from 'react'

interface GameTipProps extends PropsWithChildren {
  label: string
  interactionHint?: string
  onDismiss?: () => void
  onOpen?: () => void
}

export function GameTip({ label, interactionHint, onDismiss, onOpen, children }: GameTipProps) {
  const [open, setOpen] = useState(false)
  const openRef = useRef(false)
  const id = useId()
  const show = () => {
    if (openRef.current) return
    openRef.current = true
    setOpen(true)
    onOpen?.()
  }
  const hide = () => {
    openRef.current = false
    setOpen(false)
  }

  return (
    <span className="game-tip" onMouseEnter={show} onMouseLeave={hide}>
      <button
        type="button"
        className="game-tip__trigger"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onFocus={show}
        onBlur={hide}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          hide()
          onDismiss?.()
        }}
      >
        <span className="game-tip__label">{label}</span>
        {interactionHint && <span className="game-tip__hint" aria-hidden="true">{interactionHint}</span>}
      </button>
      {open && <span id={id} role="tooltip" className="game-tip__panel">{children}</span>}
    </span>
  )
}
