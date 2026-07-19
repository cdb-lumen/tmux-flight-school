import { render, screen } from '@testing-library/react'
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

    await user.click(screen.getByRole('button', { name: 'Zoom pane' }))
    expect(screen.getByRole('region', { name: /visual explanation/i })).toHaveTextContent('Temporarily expand')
    await user.click(screen.getByRole('button', { name: /close visual explanation/i }))

    await user.clear(search)
    await user.click(screen.getByRole('button', { name: 'Sessions' }))
    expect(screen.getByRole('heading', { name: 'Detach from session' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Zoom pane' })).not.toBeInTheDocument()

    await user.type(search, 'definitely-not-a-command')
    expect(screen.getByText(/no binding matches/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /clear search and filters/i }))
    expect(screen.getByRole('heading', { name: 'Split left / right' })).toBeInTheDocument()
  })
})
