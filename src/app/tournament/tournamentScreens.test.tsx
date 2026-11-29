import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App'

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('tournament start and hub', () => {
  beforeEach(() => localStorage.clear())

  it('redirects the hub to the new tournament screen when none is saved', () => {
    renderApp('/tournament')
    expect(screen.getByRole('heading', { name: 'New tournament' })).toBeInTheDocument()
  })

  it('starts a tournament, shows the next fixture and restores it after a refresh', () => {
    const first = renderApp('/tournament/new')
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(4)
    fireEvent.click(screen.getByRole('button', { name: 'Start tournament' }))
    expect(screen.getByText(/Next match · Group A, Matchday 1/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Play next match' })).toBeInTheDocument()
    first.unmount()

    renderApp('/tournament')
    expect(screen.getByText(/Next match · Group A, Matchday 1/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Groups' }))
    expect(screen.getAllByRole('table')).toHaveLength(4)
    fireEvent.click(screen.getByRole('tab', { name: 'Bracket' }))
    expect(screen.getAllByText('To be decided')).toHaveLength(7)
  })

  it('auto-simulates a match and moves on to the next fixture', async () => {
    renderApp('/tournament/new')
    fireEvent.change(screen.getByLabelText('Half length'), { target: { value: '30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start tournament' }))
    fireEvent.click(screen.getByRole('button', { name: 'Auto-simulate this match' }))
    await waitFor(() => expect(screen.getAllByText(/^\d+ – \d+/)).toHaveLength(1))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('keeps the latest simulated round on top and moves older results down', async () => {
    renderApp('/tournament/new')
    fireEvent.change(screen.getByLabelText('Half length'), { target: { value: '30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start tournament' }))
    const headings = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    const options = { timeout: 20000 }
    fireEvent.click(screen.getByRole('button', { name: 'Auto-simulate round' }))
    await waitFor(() => expect(screen.getAllByText(/^\d+ – \d+/)).toHaveLength(8), options)
    expect(headings().slice(0, 3)).toEqual(['Matchday 1', 'Matchday 2', 'Matchday 3'])
    fireEvent.click(screen.getByRole('button', { name: 'Auto-simulate round' }))
    await waitFor(
      () => expect(headings().slice(0, 3)).toEqual(['Matchday 2', 'Matchday 3', 'Matchday 1']),
      options,
    )
  }, 40000)

  it('opens the same match report from the hub for a played match', async () => {
    renderApp('/tournament/new')
    fireEvent.change(screen.getByLabelText('Half length'), { target: { value: '30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start tournament' }))
    fireEvent.click(screen.getByRole('button', { name: 'Auto-simulate this match' }))
    fireEvent.click(await screen.findByRole('link', { name: /^Match report/ }))
    expect(screen.getByLabelText('Final score')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Possession timeline' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Back to tournament' }))
    expect(screen.getByText(/Next match · Group A, Matchday 1/)).toBeInTheDocument()
  }, 20000)

  it('opens the next fixture on the match page and saves nothing when it is left early', () => {
    const first = renderApp('/tournament/new')
    fireEvent.click(screen.getByRole('button', { name: 'Start tournament' }))
    fireEvent.click(screen.getByRole('button', { name: 'Play next match' }))
    expect(screen.getByRole('heading', { name: 'Group A, Matchday 1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Skip to full time' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Half length')).not.toBeInTheDocument()
    first.unmount()

    renderApp('/tournament')
    expect(screen.getByText(/Next match · Group A, Matchday 1/)).toBeInTheDocument()
    expect(screen.queryAllByText(/^\d+ – \d+/)).toHaveLength(0)
  })

  it('offers Quick match and Tournament on the start screen', () => {
    renderApp('/')
    const main = within(screen.getByRole('main'))
    expect(main.getByRole('link', { name: 'Quick match' })).toBeInTheDocument()
    expect(main.getByRole('link', { name: 'Tournament' })).toBeInTheDocument()
    expect(main.getByRole('link', { name: 'History' })).toHaveAttribute(
      'href',
      '/tournament/history',
    )
    const nav = within(screen.getByRole('navigation', { name: 'Main' }))
    expect(nav.getAllByRole('link').map((l) => l.textContent)).toEqual([
      'Dotball',
      'Home',
      'Quick Match',
      'Tournament',
      'History',
    ])
  })

  it('sends the champion screen to the hub flow while no tournament has finished', () => {
    renderApp('/tournament/champion')
    expect(screen.getByRole('heading', { name: 'New tournament' })).toBeInTheDocument()
  })

  it('shows the champion screen with a grand confetti once the final is played', async () => {
    const first = renderApp('/tournament/new')
    fireEvent.change(screen.getByLabelText('Half length'), { target: { value: '30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start tournament' }))
    for (let round = 0; round < 6; round++) {
      fireEvent.click(await screen.findByRole('button', { name: 'Auto-simulate round' }))
      await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument(), {
        timeout: 20000,
      })
    }
    first.unmount()

    renderApp('/tournament/champion')
    expect(screen.getByText(/are the champions!/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Knockout results' })).toBeInTheDocument()
    expect(screen.getByTestId('confetti')).toHaveAttribute('data-level', 'champion')
  }, 60000)

  it('lists a finished tournament in history, opens its match report and clears history', async () => {
    const first = renderApp('/tournament/new')
    fireEvent.change(screen.getByLabelText('Half length'), { target: { value: '30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start tournament' }))
    for (let round = 0; round < 6; round++) {
      fireEvent.click(await screen.findByRole('button', { name: 'Auto-simulate round' }))
      await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument(), {
        timeout: 20000,
      })
    }
    first.unmount()

    const second = renderApp('/tournament/history')
    expect(screen.getByText(/^Champion:/)).toBeInTheDocument()
    expect(screen.getByText(/^Final:/)).toBeInTheDocument()
    expect(screen.getByLabelText('Storage usage')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'View tournament' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Bracket' }))
    fireEvent.click(screen.getAllByRole('link', { name: /^Match report/ })[0])
    expect(screen.getByRole('link', { name: 'Back to tournament' })).toBeInTheDocument()
    second.unmount()

    renderApp('/tournament/history')
    window.confirm = () => true
    fireEvent.click(screen.getByRole('button', { name: 'Clear history' }))
    expect(screen.getByText('No completed tournaments yet.')).toBeInTheDocument()
  }, 60000)
})
