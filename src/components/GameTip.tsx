import { type PropsWithChildren, useId, useState } from 'react'

interface GameTipProps extends PropsWithChildren {
  label: string
  onDismiss?: () => void
}

export function GameTip({ label, onDismiss, children }: GameTipProps) {
  const [open, setOpen] = useState(false)
  const id = useId()

  return (
    <span className="game-tip" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        className="game-tip__trigger"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          setOpen(false)
          onDismiss?.()
        }}
      >
        {label}
      </button>
      {open && <span id={id} role="tooltip" className="game-tip__panel">{children}</span>}
    </span>
  )
}
