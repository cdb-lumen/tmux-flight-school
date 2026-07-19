import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LearnView } from './LearnView'

describe('Learn view', () => {
  it('searches, filters, opens visual detail, and recovers from no results', async () => {
    const user = userEvent.setup()
    render(<LearnView />)

    const search = screen.getByRole('searchbox', { name: /search shortcuts/i })
    await user.type(search, 'zoom')
    expect(screen.getByRole('heading', { name: 'Zoom pane' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Detach from session' })).not.toBeInTheDocument()

    const zoomCard = screen.getByRole('button', { name: 'Zoom pane' })
    expect(within(zoomCard).getByRole('img', { name: 'pane 2 zoomed to fill the window' })).toBeInTheDocument()
    await user.click(zoomCard)
    const detail = screen.getByRole('region', { name: /visual explanation/i })
    expect(detail).toHaveTextContent('Temporarily expand')
    expect(within(detail).getByRole('img', { name: 'two panes split left and right' })).toBeInTheDocument()
    expect(within(detail).getByRole('img', { name: 'pane 2 zoomed to fill the window' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /close visual explanation/i }))

    await user.clear(search)
    await user.click(screen.getByRole('button', { name: 'Sessions' }))
    expect(screen.getByRole('heading', { name: 'Detach from session' })).toBeInTheDocument()
    const detachCard = screen.getByRole('button', { name: 'Detach from session' })
    expect(within(detachCard).getByLabelText('Memory cue: D for detach.')).toHaveTextContent('DETACH')
    expect(screen.queryByRole('heading', { name: 'Zoom pane' })).not.toBeInTheDocument()

    await user.type(search, 'definitely-not-a-command')
    expect(screen.getByText(/no binding matches/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /clear search and filters/i }))
    expect(screen.getByRole('heading', { name: 'Split left / right' })).toBeInTheDocument()
  })
})
