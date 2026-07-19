import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GameTip } from './GameTip'

describe('GameTip', () => {
  it('reveals contextual help on hover/focus and dismisses it with Escape', async () => {
    const user = userEvent.setup()
    const onDismiss = vi.fn()
    render(<GameTip label="Key tip" onDismiss={onDismiss}>Press C-b then %.</GameTip>)
    const trigger = screen.getByRole('button', { name: 'Key tip' })

    expect(trigger).toHaveTextContent('Key tip')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    await user.hover(trigger)
    expect(screen.getByRole('tooltip')).toHaveTextContent('Press C-b then %.')
    await user.unhover(trigger)
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

    fireEvent.focus(trigger)
    expect(screen.getByRole('tooltip')).toBeVisible()
    fireEvent.keyDown(trigger, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    expect(onDismiss).toHaveBeenCalledOnce()
  })
})
