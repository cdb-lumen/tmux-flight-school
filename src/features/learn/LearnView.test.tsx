import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LearnView } from './LearnView'

async function searchAndOpen(user: ReturnType<typeof userEvent.setup>, query: string, title: string) {
  const search = screen.getByRole('searchbox', { name: /search shortcuts/i })
  await user.clear(search)
  await user.type(search, query)
  const card = screen.getByRole('button', { name: title })
  await user.click(card)
  return screen.getByRole('region', { name: /visual explanation/i })
}

describe('Learn view', () => {
  it('shows all 36 catalog bindings with their scenario endpoints', () => {
    render(<LearnView />)

    expect(screen.getByText('36 bindings plotted')).toBeInTheDocument()
    const catalogCards = screen.getAllByRole('button').filter((button) => within(button).queryByRole('heading', { level: 3 }))
    expect(catalogCards).toHaveLength(36)
    expect(within(screen.getByRole('button', { name: 'Create a named session' })).getByRole('img', {
      name: '1 tmux window, window 0 selected, session work created and attached',
    })).toBeInTheDocument()
    expect(within(screen.getByRole('button', { name: 'Copy selection' })).getByRole('img', {
      name: 'one active pane, selection copied to tmux buffer',
    })).toBeInTheDocument()
  })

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

  it('searches and teaches the exact shell command once', async () => {
    const user = userEvent.setup()
    render(<LearnView />)

    const detail = await searchAndOpen(user, 'tmux new -s work', 'Create a named session')
    expect(within(detail).getByRole('img', { name: 'shell prompt ready' })).toBeInTheDocument()
    expect(within(detail).getByRole('img', {
      name: '1 tmux window, window 0 selected, session work created and attached',
    })).toBeInTheDocument()
    expect(within(detail).getByRole('group', {
      name: 'Shell command: type tmux new -s work then press Enter',
    })).toBeInTheDocument()
    expect(within(detail).getAllByText('tmux new -s work')).toHaveLength(1)
  })

  it('normalizes repeated whitespace when searching exact commands', async () => {
    const user = userEvent.setup()
    render(<LearnView />)

    await user.type(screen.getByRole('searchbox', { name: /search shortcuts/i }), 'tmux   new -s work')
    expect(screen.getByRole('button', { name: 'Create a named session' })).toBeInTheDocument()
  })

  it('searches and teaches the exact tmux prompt command', async () => {
    const user = userEvent.setup()
    render(<LearnView />)

    const detail = await searchAndOpen(user, 'source-file ~/.tmux.conf', 'Reload configuration')
    expect(within(detail).getByRole('img', { name: 'one active pane' })).toBeInTheDocument()
    expect(within(detail).getByRole('img', { name: 'one active pane, tmux configuration reloaded' })).toBeInTheDocument()
    const instruction = within(detail).getByRole('group', {
      name: 'tmux prompt: C-b then : then type source-file ~/.tmux.conf then press Enter',
    })
    expect(instruction).toHaveTextContent(/tmux prompt.*C-b.*then.*:.*type source-file ~\/.tmux\.conf.*then press Enter/i)
    expect(within(instruction).queryByLabelText('Keys: C-b then :')).not.toBeInTheDocument()
    expect(within(instruction).getByText('source-file ~/.tmux.conf', { selector: 'code' })).toBeInTheDocument()
    expect(within(instruction).getByText('Enter', { selector: 'kbd' })).toBeInTheDocument()
    expect(within(detail).getAllByText('source-file ~/.tmux.conf')).toHaveLength(1)
  })

  it('searches scenario command text even when the card summary is shorthand', async () => {
    const user = userEvent.setup()
    render(<LearnView />)

    await user.type(screen.getByRole('searchbox', { name: /search shortcuts/i }), 'resize-pane -x 65%')
    expect(screen.getByRole('button', { name: 'Resize pane' })).toBeInTheDocument()
  })

  it('uses the complete confirmed scenario sequence in Close window detail', async () => {
    const user = userEvent.setup()
    render(<LearnView />)

    const detail = await searchAndOpen(user, 'Close window', 'Close window')
    const instruction = within(detail).getByRole('group', { name: 'Keys: C-b then & then y' })
    expect(within(detail).getAllByLabelText('Keys: C-b then & then y')).toHaveLength(1)
    expect(within(instruction).getAllByText(/^(C-b|&|y)$/, { selector: 'kbd' })).toHaveLength(3)
  })

  it('keeps standalone key sequences accessible on catalog cards', () => {
    render(<LearnView />)

    const card = screen.getByRole('button', { name: 'Split left / right' })
    expect(within(card).getByLabelText('Keys: C-b then %')).toBeInTheDocument()
  })

  it('shows Copy selection truthfully before and after with Enter as its input', async () => {
    const user = userEvent.setup()
    render(<LearnView />)

    const detail = await searchAndOpen(user, 'Copy selection', 'Copy selection')
    expect(within(detail).getByRole('img', { name: 'copy mode active, terminal selection highlighted' })).toBeInTheDocument()
    expect(within(detail).getByRole('img', { name: 'one active pane, selection copied to tmux buffer' })).toBeInTheDocument()
    expect(within(detail).getByRole('group', { name: 'Keys: Enter' })).toBeInTheDocument()
  })
})
